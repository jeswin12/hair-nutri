import Purchases, { LOG_LEVEL } from 'react-native-purchases';

const ANDROID_API_KEY = 'goog_PBFmBLnwaCDSzAyEUPdQvBZuOTv';
const ENTITLEMENT_ID = 'Hair Nutri Pro';

export async function initializePurchases() {
  try {
    if (__DEV__) {
      Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    }
    Purchases.configure({ apiKey: ANDROID_API_KEY });
  } catch (e) {
    console.log('[Purchases] init error:', e);
  }
}

export async function checkSubscriptionStatus() {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
  } catch (e) {
    console.log('[Purchases] checkSubscriptionStatus error:', e);
    return false;
  }
}

export async function purchasePackage(pkg) {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return {
      success: true,
      isPremium: customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined,
    };
  } catch (e) {
    return {
      success: false,
      userCancelled: e.userCancelled ?? false,
      message: e.message,
    };
  }
}

export async function restorePurchases() {
  try {
    const customerInfo = await Purchases.restorePurchases();
    return {
      success: true,
      isPremium: customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined,
    };
  } catch (e) {
    console.log('[Purchases] restorePurchases error:', e);
    return { success: false };
  }
}

export async function getOfferings() {
  try {
    const offerings = await Purchases.getOfferings();
    return offerings.current;
  } catch (e) {
    console.log('[Purchases] getOfferings error:', e);
    return null;
  }
}
