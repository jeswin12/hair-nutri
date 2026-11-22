import React, { createContext, useContext, useEffect, useState } from 'react';
import { initializePurchases, checkSubscriptionStatus } from '../../lib/purchases';

const PurchaseContext = createContext({
  isPremium: false,
  isLoadingPurchase: true,
  refresh: async () => {},
});

export function PurchaseProvider({ children }) {
  const [isPremium, setIsPremium] = useState(false);
  const [isLoadingPurchase, setIsLoadingPurchase] = useState(true);

  async function refresh() {
    const status = await checkSubscriptionStatus();
    setIsPremium(status);
  }

  useEffect(() => {
    (async () => {
      await initializePurchases();
      await refresh();
      setIsLoadingPurchase(false);
    })();
  }, []);

  return (
    <PurchaseContext.Provider value={{ isPremium, isLoadingPurchase, refresh }}>
      {children}
    </PurchaseContext.Provider>
  );
}

export function usePurchase() {
  return useContext(PurchaseContext);
}
