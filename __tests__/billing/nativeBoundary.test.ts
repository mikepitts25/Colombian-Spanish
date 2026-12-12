import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { requireOptionalNativeModule } from 'expo';
import { getBillingClient } from '../../src/billing/service';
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
