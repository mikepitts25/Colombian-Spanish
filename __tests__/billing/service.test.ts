import { createBillingClient, LibraryStore, PRODUCT_ID } from '../../src/billing/service';

const product = { identifier: PRODUCT_ID, priceString: '19,99 €' };
function store(overrides: Partial<LibraryStore> = {}): LibraryStore {
  return {
    product: async () => product,
    ownsLibrary: async () => false,
    purchase: async () => 'purchased',
    restore: async () => 'restored',
    addListener: () => ({ remove: jest.fn() }),
    ...overrides,
  };
}
it('loads the localized price and passes the displayed amount back to StoreKit for revalidation', async () => {
  const purchase = jest.fn().mockResolvedValue('purchased');
  const client = createBillingClient(store({ purchase }));
  expect(await client.product()).toEqual(product);
  expect(await client.customer()).toBe(false);
  expect(await client.purchase(product)).toBe(true);
  expect(purchase).toHaveBeenCalledWith('19,99 €');
});
it.each([
  { ...product, identifier: 'other' },
  { ...product, priceString: '  ' },
])('rejects invalid products at lookup and purchase', async (invalid) => {
  const purchase = jest.fn();
  const client = createBillingClient(store({ product: async () => invalid, purchase }));
  expect(await client.product()).toBeNull();
  await expect(client.purchase(invalid)).rejects.toThrow('Invalid library product');
  expect(purchase).not.toHaveBeenCalled();
});
it.each(['cancelled', 'pending'] as const)(
  'reports %s without granting ownership',
  async (result) => {
    const client = createBillingClient(store({ purchase: async () => result }));
    await expect(client.purchase(product)).rejects.toMatchObject({ reason: result });
  },
);
it('does not trust unknown transaction results', async () => {
  const client = createBillingClient(
    store({ purchase: jest.fn().mockResolvedValue('unverified') }),
  );
  await expect(client.purchase(product)).rejects.toThrow('Unverified');
});
it.each(['nothing', 'restored'] as const)(
  'restores without a price lookup and reports %s',
  async (result) => {
    const client = createBillingClient(
      store({ product: async () => null, restore: async () => result }),
    );
    expect(await client.restore()).toBe(result === 'restored');
  },
);
it('handles cancelled restore without clearing ownership', async () => {
  const client = createBillingClient(store({ restore: async () => 'cancelled' }));
  await expect(client.restore()).rejects.toMatchObject({ reason: 'cancelled' });
});
it('applies delayed approval and revocation and unregisters the listener', () => {
  const remove = jest.fn();
  const listener = jest.fn();
  const client = createBillingClient(
    store({
      addListener: (event, notify) => {
        expect(event).toBe('libraryChanged');
        notify({ active: true });
        notify({ active: false });
        return { remove };
      },
    }),
  );
  const unsubscribe = client.subscribe(listener);
  expect(listener.mock.calls).toEqual([[true], [false]]);
  unsubscribe();
  expect(remove).toHaveBeenCalledTimes(1);
});
