import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { requireOptionalNativeModule } from 'expo';

export const PRODUCT_ID = 'com.colibricodellc.colombianspanish.library.v1';
export type LibraryProduct = { identifier: string; priceString: string };

export interface BillingClient {
  customer(): Promise<boolean>;
  product(): Promise<LibraryProduct | null>;
  purchase(product: LibraryProduct): Promise<boolean>;
  restore(): Promise<boolean>;
  subscribe(listener: (fullLibrary: boolean) => void): () => void;
}

export interface LibraryStore {
  ownsLibrary(): Promise<boolean>;
  product(): Promise<LibraryProduct | null>;
  purchase(displayPrice: string): Promise<'purchased' | 'pending' | 'cancelled'>;
  restore(): Promise<'restored' | 'nothing' | 'cancelled'>;
  addListener(
    event: 'libraryChanged',
    listener: (event: { active: boolean }) => void,
  ): { remove(): void };
}

function validProduct(product: LibraryProduct | null): product is LibraryProduct {
  return (
    product?.identifier === PRODUCT_ID &&
    typeof product.priceString === 'string' &&
    !!product.priceString.trim()
  );
}

export class StoreInterruption extends Error {
  constructor(readonly reason: 'pending' | 'cancelled') {
    super(reason);
  }
}

export function createBillingClient(store: LibraryStore): BillingClient {
  return {
    customer: async () => (await store.ownsLibrary()) === true,
    product: async () => {
      const product = await store.product();
      return validProduct(product) ? product : null;
    },
    purchase: async (product) => {
      if (!validProduct(product)) throw Error('Invalid library product');
      const result = await store.purchase(product.priceString);
      if (result === 'pending' || result === 'cancelled') throw new StoreInterruption(result);
      if (result !== 'purchased') throw Error('Unverified purchase');
      return true;
    },
    restore: async () => {
      const result = await store.restore();
      if (result === 'cancelled') throw new StoreInterruption(result);
      if (result !== 'restored' && result !== 'nothing') throw Error('Unknown restore result');
      return result === 'restored';
    },
    subscribe(listener) {
      const subscription = store.addListener('libraryChanged', ({ active }) => {
        if (typeof active === 'boolean') listener(active);
      });
      return () => subscription.remove();
    },
  };
}

export function getBillingClient(): BillingClient | null {
  if (Platform.OS !== 'ios' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient)
    return null;
  const store = requireOptionalNativeModule<LibraryStore>('LibraryStore');
  return store ? createBillingClient(store) : null;
}
