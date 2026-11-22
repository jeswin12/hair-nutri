import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getOfferings, purchasePackage, restorePurchases } from '../lib/purchases';
import { usePurchase } from './context/PurchaseContext';

const PRODUCT_PRICES = {
  'hairnutri_monthly': { price: '$4.99', period: 'per month' },
  'hairnutri_monthly:monthly-base': { price: '$4.99', period: 'per month' },
  'hairnutri_yearly': { price: '$29.99', period: 'per year' },
  'hairnutri_yearly:annual': { price: '$29.99', period: 'per year' },
  'hairnutri_lifetime': { price: '$24.99', period: 'one-time' },
};

const PRODUCT_NAMES = {
  'hairnutri_monthly': 'Monthly',
  'hairnutri_monthly:monthly-base': 'Monthly',
  'hairnutri_yearly': 'Yearly',
  'hairnutri_yearly:annual': 'Yearly',
  'hairnutri_lifetime': 'Lifetime',
};

const FALLBACK_PLANS = [
  {
    identifier: 'hairnutri_monthly',
    label: 'Monthly',
    badge: 'Most Popular',
    badgeColor: '#c87941',
    price: '$4.99',
    period: 'per month',
    highlight: false,
  },
  {
    identifier: 'hairnutri_yearly',
    label: 'Yearly',
    badge: 'Best Value',
    badgeColor: '#4a9e6d',
    price: '$29.99',
    period: 'per year',
    highlight: true,
  },
  {
    identifier: 'hairnutri_lifetime',
    label: 'Lifetime',
    badge: 'Founder Deal — Limited',
    badgeColor: '#e09a5f',
    price: '$24.99',
    period: 'one-time',
    highlight: false,
  },
];

const BENEFITS = [
  'Weekly personalized grocery lists',
  'Weekly progress summary',
  'Daily food nudges + weekly grocery alerts',
  'Plan refreshes every 2 weeks',
];

function badgeForProductId(id) {
  if (id === 'hairnutri_monthly') return { badge: 'Most Popular', color: '#c87941' };
  if (id === 'hairnutri_yearly') return { badge: 'Best Value', color: '#4a9e6d' };
  if (id === 'hairnutri_lifetime') return { badge: 'Founder Deal — Limited', color: '#e09a5f' };
  return null;
}

function periodForPackageType(type) {
  if (type === 'MONTHLY') return 'per month';
  if (type === 'ANNUAL') return 'per year';
  return 'one-time';
}

function isLifetimeId(id) {
  return id.includes('lifetime');
}

export default function PaywallScreen() {
  const router = useRouter();
  const { refresh } = usePurchase();
  const [offering, setOffering] = useState(null);
  const [loadingOfferings, setLoadingOfferings] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  useEffect(() => {
    getOfferings().then(o => {
      setOffering(o);
      setLoadingOfferings(false);
    });
  }, []);

  async function handlePurchase(pkg) {
    setPurchasing(true);
    try {
      const result = await purchasePackage(pkg);
      if (result.success && result.isPremium) {
        await refresh();
        router.back();
      } else if (!result.userCancelled) {
        Alert.alert('Purchase Failed', result.message ?? 'Something went wrong. Please try again.');
      }
    } finally {
      setPurchasing(false);
    }
  }

  async function handleRestore() {
    setPurchasing(true);
    try {
      const result = await restorePurchases();
      if (result.isPremium) {
        await refresh();
        Alert.alert('Restored!', 'Your premium access has been restored.', [
          { text: 'Continue', onPress: () => router.back() },
        ]);
      } else {
        Alert.alert('Nothing to Restore', 'No active subscription found for this account.');
      }
    } finally {
      setPurchasing(false);
    }
  }

  const packages = offering?.availablePackages ?? [];

  const effectiveSelected = selectedPlan ?? (
    packages.find(p => p.product.identifier.includes('yearly'))?.product.identifier ??
    packages[0]?.product.identifier ??
    'hairnutri_yearly'
  );

  const ctaText = isLifetimeId(effectiveSelected) ? 'Get Lifetime Access' : 'Start 7-Day Free Trial';

  function handleCta() {
    if (packages.length > 0) {
      const pkg = packages.find(p => p.product.identifier === effectiveSelected);
      if (pkg) handlePurchase(pkg);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn} hitSlop={12}>
          <Ionicons name="close" size={22} color="#8a8578" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <Text style={styles.leafEmoji}></Text>
        <Text style={styles.heroTitle}>Unlock Hair Nutri Pro</Text>
        <Text style={styles.heroSubtitle}>
          Everything your hair needs. Food-first. Science-backed. Zero pills.
        </Text>
        <Text style={styles.doctorNote}>
          Consult your doctor before making significant dietary changes, especially if you have a medical condition or are taking medications.
        </Text>

        {/* Benefits */}
        <View style={styles.benefitsCard}>
          {BENEFITS.map((text, i) => (
            <View key={i} style={styles.benefitRow}>
              <Ionicons name="checkmark-circle" size={18} color="#c87941" />
              <Text style={styles.benefitText}>{text}</Text>
            </View>
          ))}
        </View>

        {/* Plans */}
        <Text style={styles.plansTitle}>Choose Your Plan</Text>
        <Text style={styles.plansSubtitle}>Try free for 7 days — cancel anytime</Text>

        {loadingOfferings ? (
          <ActivityIndicator color="#c87941" style={styles.loader} />
        ) : packages.length > 0 ? (
          packages.map((pkg) => {
            const id = pkg.product.identifier;
            const badgeInfo = badgeForProductId(id);
            const highlighted = id === 'hairnutri_yearly' || id === 'hairnutri_yearly:annual';
            const isSelected = effectiveSelected === id;
            const priceOverride = PRODUCT_PRICES[id];
            return (
              <TouchableOpacity
                key={pkg.identifier}
                style={[
                  styles.planCard,
                  highlighted && styles.planCardHighlight,
                  isSelected ? styles.planCardSelected : styles.planCardUnselected,
                ]}
                activeOpacity={0.82}
                onPress={() => setSelectedPlan(id)}
                disabled={purchasing}
              >
                {badgeInfo && (
                  <View style={[styles.badge, { backgroundColor: badgeInfo.color + '22', borderColor: badgeInfo.color }]}>
                    <Text style={[styles.badgeText, { color: badgeInfo.color }]}>{badgeInfo.badge}</Text>
                  </View>
                )}
                <View style={styles.planRow}>
                  <Text style={styles.planName}>{PRODUCT_NAMES[id] ?? pkg.product.title}</Text>
                  <View style={styles.planPriceCol}>
                    <Text style={styles.planPrice}>{priceOverride?.price ?? pkg.product.priceString}</Text>
                    <Text style={styles.planPeriod}>{priceOverride?.period ?? periodForPackageType(pkg.packageType)}</Text>
                    {!isLifetimeId(id) && (
                      <Text style={styles.trialBadge}>7-day free trial included</Text>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          FALLBACK_PLANS.map((plan) => {
            const isSelected = effectiveSelected === plan.identifier;
            return (
              <TouchableOpacity
                key={plan.identifier}
                style={[
                  styles.planCard,
                  plan.highlight && styles.planCardHighlight,
                  isSelected ? styles.planCardSelected : styles.planCardUnselected,
                ]}
                activeOpacity={0.82}
                onPress={() => setSelectedPlan(plan.identifier)}
              >
                <View style={[styles.badge, { backgroundColor: plan.badgeColor + '22', borderColor: plan.badgeColor }]}>
                  <Text style={[styles.badgeText, { color: plan.badgeColor }]}>{plan.badge}</Text>
                </View>
                <View style={styles.planRow}>
                  <Text style={styles.planName}>{plan.label}</Text>
                  <View style={styles.planPriceCol}>
                    <Text style={styles.planPrice}>{plan.price}</Text>
                    <Text style={styles.planPeriod}>{plan.period}</Text>
                    {plan.identifier !== 'hairnutri_lifetime' && (
                      <Text style={styles.trialBadge}>7-day free trial included</Text>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        {purchasing && (
          <ActivityIndicator color="#c87941" style={styles.loader} />
        )}

        {/* CTA */}
        <TouchableOpacity
          style={[styles.ctaBtn, purchasing && { opacity: 0.6 }]}
          onPress={handleCta}
          disabled={purchasing}
          activeOpacity={0.82}
        >
          <Text style={styles.ctaBtnText}>{ctaText}</Text>
        </TouchableOpacity>

        {/* Restore */}
        <TouchableOpacity onPress={handleRestore} disabled={purchasing} style={styles.restoreBtn}>
          <Text style={styles.restoreText}>Restore Purchases</Text>
        </TouchableOpacity>

        {/* Disclaimer */}
        <Text style={styles.disclaimer}>
          Nutritional information only — not medical advice.{'\n'}
          Subscriptions auto-renew unless cancelled at least 24 hours before the end of the current period. Manage or cancel anytime in your device settings.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 0,
    alignItems: 'flex-end',
  },
  closeBtn: {
    padding: 8,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 52,
    gap: 16,
  },
  leafEmoji: {
    fontSize: 48,
    textAlign: 'center',
    marginTop: 4,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#c87941',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  heroSubtitle: {
    fontSize: 15,
    color: '#e8e4de',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 8,
  },
  doctorNote: {
    fontSize: 12,
    color: '#8a8578',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  benefitsCard: {
    backgroundColor: '#141414',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    padding: 20,
    gap: 12,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  benefitText: {
    fontSize: 14,
    color: '#e8e4de',
    flex: 1,
  },
  plansTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#e8e4de',
    letterSpacing: 0.2,
    marginTop: 4,
    marginBottom: 0,
  },
  plansSubtitle: {
    fontSize: 13,
    color: '#8a8578',
    marginBottom: 12,
    marginTop: -8,
  },
  loader: {
    marginVertical: 16,
  },
  planCard: {
    backgroundColor: '#141414',
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  planCardHighlight: {
    backgroundColor: 'rgba(200,121,65,0.06)',
  },
  planCardSelected: {
    borderColor: '#c87941',
    borderWidth: 2,
  },
  planCardUnselected: {
    borderColor: '#2a2a2a',
    borderWidth: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#e8e4de',
    flex: 1,
  },
  planPriceCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  planPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: '#c87941',
  },
  planPeriod: {
    fontSize: 12,
    color: '#8a8578',
  },
  trialBadge: {
    fontSize: 11,
    color: '#4a9e6d',
  },
  ctaBtn: {
    backgroundColor: '#c87941',
    borderRadius: 999,
    padding: 16,
    alignItems: 'center',
  },
  ctaBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0a0a0a',
  },
  restoreBtn: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  restoreText: {
    fontSize: 13,
    color: '#8a8578',
    textDecorationLine: 'underline',
    letterSpacing: 0.2,
  },
  disclaimer: {
    fontSize: 11,
    color: '#5a5549',
    textAlign: 'center',
    lineHeight: 17,
    paddingHorizontal: 8,
  },
});
