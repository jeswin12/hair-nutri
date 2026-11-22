import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import * as Device from 'expo-device';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { NUTRITION_PLAN_KEY } from '../lib/generatePlan';
import { usePurchase } from './context/PurchaseContext';

// ── Food knowledge base ──────────────────────────────────────────────────────
// Each entry: { keywords[], name, category, portion }
// Longer / more specific keywords must come before shorter overlapping ones.
const FOOD_KNOWLEDGE = [
  // PROTEINS
  { keywords: ['chicken'], name: 'Chicken breast', category: 'PROTEINS', portion: '120g / 1 palm' },
  { keywords: ['salmon'], name: 'Salmon', category: 'PROTEINS', portion: '150g / 1 fillet' },
  { keywords: ['sardines', 'sardine'], name: 'Sardines', category: 'PROTEINS', portion: '1 can / 90g' },
  { keywords: ['tuna'], name: 'Tuna', category: 'PROTEINS', portion: '1 can / 90g' },
  { keywords: ['shrimp', 'prawns'], name: 'Shrimp', category: 'PROTEINS', portion: '100g' },
  { keywords: ['beef', 'steak'], name: 'Lean beef', category: 'PROTEINS', portion: '120g' },
  { keywords: ['turkey'], name: 'Turkey', category: 'PROTEINS', portion: '120g' },
  { keywords: ['tempeh'], name: 'Tempeh', category: 'PROTEINS', portion: '100g' },
  { keywords: ['tofu'], name: 'Firm tofu', category: 'PROTEINS', portion: '150g / half a block' },
  { keywords: ['egg', 'eggs', 'omelette', 'scrambled'], name: 'Eggs', category: 'PROTEINS', portion: '2 large' },

  // VEGETABLES & GREENS
  { keywords: ['sweet potato'], name: 'Sweet potato', category: 'VEGETABLES & GREENS', portion: '1 medium / 130g' },
  { keywords: ['spinach'], name: 'Spinach', category: 'VEGETABLES & GREENS', portion: '2 cups / 60g' },
  { keywords: ['kale'], name: 'Kale', category: 'VEGETABLES & GREENS', portion: '2 cups / 60g' },
  { keywords: ['broccoli'], name: 'Broccoli', category: 'VEGETABLES & GREENS', portion: '1 cup / 90g' },
  { keywords: ['bell pepper', 'capsicum'], name: 'Bell pepper', category: 'VEGETABLES & GREENS', portion: '1 medium' },
  { keywords: ['mushroom', 'mushrooms'], name: 'Mushrooms', category: 'VEGETABLES & GREENS', portion: '1 cup / 70g' },
  { keywords: ['tomato', 'tomatoes'], name: 'Tomatoes', category: 'VEGETABLES & GREENS', portion: '1 medium' },
  { keywords: ['carrot', 'carrots'], name: 'Carrots', category: 'VEGETABLES & GREENS', portion: '1 medium' },
  { keywords: ['cucumber'], name: 'Cucumber', category: 'VEGETABLES & GREENS', portion: '1/2 medium' },
  { keywords: ['zucchini', 'courgette'], name: 'Zucchini', category: 'VEGETABLES & GREENS', portion: '1 medium' },
  { keywords: ['asparagus'], name: 'Asparagus', category: 'VEGETABLES & GREENS', portion: '6 spears' },
  { keywords: ['celery'], name: 'Celery', category: 'VEGETABLES & GREENS', portion: '2 stalks' },

  // FRUITS
  { keywords: ['blueberr', 'strawberr', 'raspberr', 'blackberr', 'berries', 'berry'], name: 'Mixed berries', category: 'FRUITS', portion: '1 cup / 150g' },
  { keywords: ['avocado'], name: 'Avocado', category: 'FRUITS', portion: 'half / 100g' },
  { keywords: ['pomegranate'], name: 'Pomegranate', category: 'FRUITS', portion: '1/2 cup seeds' },
  { keywords: ['mango'], name: 'Mango', category: 'FRUITS', portion: '1 cup / 165g' },
  { keywords: ['banana'], name: 'Banana', category: 'FRUITS', portion: '1 medium' },
  { keywords: ['orange'], name: 'Orange', category: 'FRUITS', portion: '1 medium' },
  { keywords: ['apple'], name: 'Apple', category: 'FRUITS', portion: '1 medium' },
  { keywords: ['lemon'], name: 'Lemon', category: 'FRUITS', portion: '1 medium' },

  // NUTS & SEEDS
  { keywords: ['brazil nut', 'brazil nuts'], name: 'Brazil nuts', category: 'NUTS & SEEDS', portion: '3–4 nuts / 30g' },
  { keywords: ['pumpkin seed', 'pumpkin seeds'], name: 'Pumpkin seeds', category: 'NUTS & SEEDS', portion: '2 tbsp / 20g' },
  { keywords: ['sunflower seed', 'sunflower seeds'], name: 'Sunflower seeds', category: 'NUTS & SEEDS', portion: '2 tbsp / 20g' },
  { keywords: ['hemp seed', 'hemp seeds', 'hemp'], name: 'Hemp seeds', category: 'NUTS & SEEDS', portion: '2 tbsp / 20g' },
  { keywords: ['flaxseed', 'flaxseeds', 'flax seed', 'flax seeds', 'flax'], name: 'Flaxseeds', category: 'NUTS & SEEDS', portion: '2 tbsp / 20g' },
  { keywords: ['chia seed', 'chia seeds', 'chia'], name: 'Chia seeds', category: 'NUTS & SEEDS', portion: '2 tbsp / 20g' },
  { keywords: ['almond', 'almonds'], name: 'Almonds', category: 'NUTS & SEEDS', portion: '1 handful / 30g' },
  { keywords: ['walnut', 'walnuts'], name: 'Walnuts', category: 'NUTS & SEEDS', portion: '1 handful / 30g' },
  { keywords: ['cashew', 'cashews'], name: 'Cashews', category: 'NUTS & SEEDS', portion: '1 handful / 30g' },
  { keywords: ['pecan', 'pecans'], name: 'Pecans', category: 'NUTS & SEEDS', portion: '1 handful / 30g' },

  // LEGUMES
  { keywords: ['black bean', 'black beans'], name: 'Black beans', category: 'LEGUMES', portion: '1 cup cooked / 170g' },
  { keywords: ['kidney bean', 'kidney beans'], name: 'Kidney beans', category: 'LEGUMES', portion: '1 cup cooked / 170g' },
  { keywords: ['chickpea', 'chickpeas', 'garbanzo'], name: 'Chickpeas', category: 'LEGUMES', portion: '1 cup cooked / 165g' },
  { keywords: ['edamame'], name: 'Edamame', category: 'LEGUMES', portion: '1 cup / 180g' },
  { keywords: ['hummus'], name: 'Hummus', category: 'LEGUMES', portion: '4 tbsp / 80g' },
  { keywords: ['lentil', 'lentils'], name: 'Lentils', category: 'LEGUMES', portion: '1 cup cooked / 200g' },
  { keywords: ['bean', 'beans'], name: 'Beans', category: 'LEGUMES', portion: '1 cup cooked / 170g' },

  // DAIRY
  { keywords: ['greek yogurt', 'greek yoghurt'], name: 'Greek yogurt', category: 'DAIRY', portion: '1 cup / 245g' },
  { keywords: ['cottage cheese'], name: 'Cottage cheese', category: 'DAIRY', portion: '1/2 cup / 115g' },
  { keywords: ['paneer'], name: 'Paneer', category: 'DAIRY', portion: '100g' },
  { keywords: ['yogurt', 'yoghurt'], name: 'Yogurt', category: 'DAIRY', portion: '1 cup / 245g' },
  { keywords: ['milk'], name: 'Milk', category: 'DAIRY', portion: '1 cup / 240ml' },
  { keywords: ['cheese'], name: 'Cheese', category: 'DAIRY', portion: '30g / 1 slice' },
  { keywords: ['ghee'], name: 'Ghee', category: 'DAIRY', portion: '1 tsp' },
];

const CATEGORY_ORDER = [
  'PROTEINS',
  'VEGETABLES & GREENS',
  'FRUITS',
  'NUTS & SEEDS',
  'LEGUMES',
  'DAIRY',
];

const CATEGORY_ICONS = {
  'PROTEINS': '🥩',
  'VEGETABLES & GREENS': '',
  'FRUITS': '🍓',
  'NUTS & SEEDS': '🥜',
  'LEGUMES': '🫘',
  'DAIRY': '🥛',
};

// ── Extraction logic ─────────────────────────────────────────────────────────
function shortenDay(day) {
  if (!day) return '';
  return day.slice(0, 3);
}

function extractGroceryItems(weekPlan) {
  // found: { [name]: { ...food, days: Set<string> } }
  const found = {};

  weekPlan.forEach((dayEntry) => {
    const dayLabel = shortenDay(dayEntry.day);
    const allMeals = [
      dayEntry.breakfast,
      dayEntry.lunch,
      dayEntry.dinner,
      dayEntry.snack,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    FOOD_KNOWLEDGE.forEach((food) => {
      // Skip if this food name was already matched via a more-specific keyword
      const alreadyMatched = food.name in found;
      const isMatch = food.keywords.some((kw) => allMeals.includes(kw.toLowerCase()));

      if (isMatch) {
        if (!found[food.name]) {
          found[food.name] = { ...food, days: new Set() };
        }
        if (dayLabel) found[food.name].days.add(dayLabel);
      }
    });
  });

  // Group by category, preserving CATEGORY_ORDER
  const grouped = {};
  CATEGORY_ORDER.forEach((cat) => {
    grouped[cat] = [];
  });

  Object.values(found).forEach((item) => {
    const cat = item.category;
    if (grouped[cat]) {
      grouped[cat].push({
        name: item.name,
        portion: item.portion,
        days: Array.from(item.days),
      });
    }
  });

  return grouped;
}

// ── Screen ───────────────────────────────────────────────────────────────────
export default function GroceryListScreen() {
  const router = useRouter();
  const { isPremium, isLoadingPurchase } = usePurchase();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [grouped, setGrouped] = useState({});
  const [checked, setChecked] = useState(new Set());

  useEffect(() => {
    if (!isLoadingPurchase && !isPremium) {
      router.replace('/paywall');
    }
  }, [isLoadingPurchase, isPremium]);

  // ── Restore + auto-reset checked state ──────────────────────────────────────
  useEffect(() => {
    (async () => {
      const todayStr = new Date().toISOString().slice(0, 10); // 'YYYY-MM-DD'
      const isSunday = new Date().getDay() === 0;
      const lastReset = await AsyncStorage.getItem('grocery_list_reset_date');

      if (isSunday && lastReset !== todayStr) {
        await AsyncStorage.multiRemove(['grocery_checked_items']);
        await AsyncStorage.setItem('grocery_list_reset_date', todayStr);
        console.log('[GroceryList] Sunday reset — cleared checked items');
      } else {
        const raw = await AsyncStorage.getItem('grocery_checked_items');
        if (raw) {
          const obj = JSON.parse(raw);
          setChecked(new Set(Object.keys(obj).filter((k) => obj[k])));
          console.log('[GroceryList] Restored checked items:', Object.keys(obj).length);
        }
      }
    })();
  }, []);

  // ── Load plan ────────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const deviceId = Device.osBuildId ?? 'unknown-device';
        console.log('[GroceryList] device_id:', deviceId);

        // ── Try Supabase first ──
        const { data, error: dbError } = await supabase
          .from('nutrition_plans')
          .select('plan')
          .eq('device_id', deviceId)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        console.log('[GroceryList] Supabase result:', JSON.stringify(data));
        console.log('[GroceryList] Supabase error:', dbError);

        if (!dbError && data?.plan) {
          const plan = data.plan;
          if (!plan.weekPlan || !Array.isArray(plan.weekPlan)) {
            setError('Your plan data looks incomplete. Please regenerate your plan.');
            return;
          }
          setGrouped(extractGroceryItems(plan.weekPlan));
          return;
        }

        // ── Fallback: AsyncStorage ──
        const cached = await AsyncStorage.getItem(NUTRITION_PLAN_KEY);
        console.log('[GroceryList] AsyncStorage value:', cached ? cached.slice(0, 200) + '…' : null);

        if (cached) {
          const plan = JSON.parse(cached);
          if (!plan.weekPlan || !Array.isArray(plan.weekPlan)) {
            setError('Your plan data looks incomplete. Please regenerate your plan.');
            return;
          }
          setGrouped(extractGroceryItems(plan.weekPlan));
          return;
        }

        setError('No saved plan found. Complete the quiz first to generate your grocery list.');
      } catch (e) {
        console.log('[GroceryList] Unexpected error:', e);
        setError(e?.message ?? 'Failed to load your grocery list. Please try again.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function toggleItem(name) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      const obj = Object.fromEntries([...next].map((k) => [k, true]));
      AsyncStorage.setItem('grocery_checked_items', JSON.stringify(obj));
      return next;
    });
  }

  function clearAll() {
    setChecked(new Set());
    AsyncStorage.removeItem('grocery_checked_items');
  }

  const totalItems = CATEGORY_ORDER.reduce(
    (sum, cat) => sum + (grouped[cat]?.length ?? 0),
    0,
  );
  const checkedCount = checked.size;

  // ── Loading ──
  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#c87941" />
          <Text style={styles.loadingText}>Building your grocery list…</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Error ──
  if (error) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      {/* ── Top bar ── */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        {checkedCount > 0 && (
          <TouchableOpacity onPress={clearAll} hitSlop={8}>
            <Text style={styles.clearAllText}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <Text style={styles.title}>Your Weekly Groceries 🛒</Text>
        <Text style={styles.subtitle}>Everything you need for the week</Text>

        {/* ── Progress pill ── */}
        {totalItems > 0 && (
          <View style={styles.progressPill}>
            <Text style={styles.progressText}>
              {checkedCount}/{totalItems} in cart
            </Text>
          </View>
        )}

        {/* ── Categories ── */}
        {CATEGORY_ORDER.map((cat) => {
          const items = grouped[cat];
          if (!items || items.length === 0) return null;

          return (
            <View key={cat} style={styles.categoryBlock}>
              <Text style={styles.categoryTitle}>
                {CATEGORY_ICONS[cat]}  {cat}
              </Text>

              <View style={styles.categoryCard}>
                {items.map((item, idx) => {
                  const isChecked = checked.has(item.name);
                  return (
                    <React.Fragment key={item.name}>
                      {idx > 0 && <View style={styles.itemDivider} />}
                      <TouchableOpacity
                        style={styles.itemRow}
                        activeOpacity={0.7}
                        onPress={() => toggleItem(item.name)}
                      >
                        {/* Checkbox */}
                        <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                          {isChecked && <Text style={styles.checkmark}>✓</Text>}
                        </View>

                        {/* Details */}
                        <View style={styles.itemDetails}>
                          <Text
                            style={[styles.itemName, isChecked && styles.itemNameChecked]}
                          >
                            {item.name}
                          </Text>
                          <Text
                            style={[styles.itemPortion, isChecked && styles.itemPortionChecked]}
                          >
                            {item.portion}
                          </Text>
                          {item.days.length > 0 && (
                            <Text
                              style={[styles.itemDays, isChecked && styles.itemDaysChecked]}
                            >
                              {item.days.join(' · ')}
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    </React.Fragment>
                  );
                })}
              </View>
            </View>
          );
        })}

        <Text style={styles.footer}>
          Your list resets every Sunday for the new week 🗓️
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  loadingText: {
    fontSize: 15,
    color: '#8a8578',
    textAlign: 'center',
  },
  errorText: {
    fontSize: 15,
    color: '#e09a5f',
    textAlign: 'center',
    lineHeight: 24,
  },

  // ── Top bar
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  backBtnText: {
    fontSize: 15,
    color: '#c87941',
    fontWeight: '600',
  },
  clearAllText: {
    fontSize: 14,
    color: '#8a8578',
    fontWeight: '500',
  },

  // ── Scroll
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 48,
    gap: 20,
  },

  // ── Header
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#c87941',
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 14,
    color: '#8a8578',
    marginTop: -8,
  },

  // ── Progress
  progressPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(200,121,65,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(200,121,65,0.35)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 5,
    marginTop: -4,
  },
  progressText: {
    fontSize: 13,
    color: '#c87941',
    fontWeight: '600',
  },

  // ── Category block
  categoryBlock: { gap: 8 },
  categoryTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#c87941',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  categoryCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 14,
    overflow: 'hidden',
  },

  // ── Item
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 12,
  },
  itemDivider: {
    height: 1,
    backgroundColor: '#1e1e1e',
    marginLeft: 52,
  },
  itemDetails: { flex: 1, gap: 2 },
  itemName: {
    fontSize: 15,
    color: '#e8e4de',
    fontWeight: '500',
  },
  itemNameChecked: {
    color: '#4a4540',
    textDecorationLine: 'line-through',
  },
  itemPortion: {
    fontSize: 12,
    color: '#8a8578',
  },
  itemPortionChecked: {
    color: '#3a3530',
  },
  itemDays: {
    fontSize: 11,
    color: '#c87941',
    fontWeight: '500',
    marginTop: 2,
  },
  itemDaysChecked: {
    color: '#4a3020',
  },

  // ── Checkbox
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#3a3a3a',
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: '#c87941',
    borderColor: '#c87941',
  },
  checkmark: {
    fontSize: 13,
    color: '#0a0a0a',
    fontWeight: '700',
    lineHeight: 16,
  },

  // ── Footer
  footer: {
    fontSize: 11,
    color: '#5a5549',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
});
