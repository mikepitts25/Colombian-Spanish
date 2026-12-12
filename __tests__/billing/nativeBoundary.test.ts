import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { requireOptionalNativeModule } from 'expo';
import { getBillingClient, PRODUCT_ID } from '../../src/billing/service';
jest.mock('expo', () => ({ requireOptionalNativeModule: jest.fn() }));
const lookup = requireOptionalNativeModule as jest.Mock;
const originalPlatform = Platform.OS;
const originalEnvironment = Constants.executionEnvironment;
afterEach(() => {
  Object.assign(Platform, { OS: originalPlatform });
  Object.assign(Constants, { executionEnvironment: originalEnvironment });
  lookup.mockReset();
});
it.each(['android', 'web', 'ios'])('skips unsupported surfaces and Expo Go on %s', (platform) => {
  Object.assign(Platform, { OS: platform });
  Object.assign(Constants, {
    executionEnvironment:
      platform === 'ios' ? ExecutionEnvironment.StoreClient : ExecutionEnvironment.Standalone,
  });
  expect(getBillingClient()).toBeNull();
  expect(lookup).not.toHaveBeenCalled();
});
it('uses the local iOS module with no SDK credentials and tolerates older native binaries', () => {
  Object.assign(Platform, { OS: 'ios' });
  Object.assign(Constants, { executionEnvironment: ExecutionEnvironment.Standalone });
  lookup.mockReturnValueOnce(null).mockReturnValueOnce({});
  expect(getBillingClient()).toBeNull();
  expect(getBillingClient()).not.toBeNull();
  expect(lookup).toHaveBeenCalledWith('LibraryStore');
});
it('matches the App Store Connect non-consumable in both clients', () => {
  expect(PRODUCT_ID).toBe('com.colibricodellc.colombianspanish.library.v1');
  const swift = readFileSync(
    join(__dirname, '../../modules/library-store/ios/LibraryStoreModule.swift'),
    'utf8',
  );
  expect(swift).toContain(`let libraryID = "${PRODUCT_ID}"`);
});
