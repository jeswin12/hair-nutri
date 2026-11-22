import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function getTodayPlanIndex() {
  const d = new Date().getDay();
  return d === 0 ? 6 : d - 1;
}

const MEALS = [
  { key: 'breakfast', label: 'Breakfast', emoji: '🌅' },
  { key: 'lunch',     label: 'Lunch',     emoji: '☀️' },
  { key: 'dinner',    label: 'Dinner',    emoji: '🌙' },
  { key: 'snack',     label: 'Snack',     emoji: '🍎' },
];

const TIPS = [
  'Buy leafy greens fresh or frozen — both retain nutrients.',
  'Batch-cook proteins on Sunday to save weekday time.',
  'Pair iron-rich foods with citrus to boost absorption.',
  'Keep nuts and seeds in a sealed jar — they last all week.',
];

export default function DailyGroceryScreen() {
  const router = useRouter();
  const [todayMeals, setTodayMeals] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem('nutritionPlan').then((raw) => {
      if (raw) {
        const plan = JSON.parse(raw);
        const idx = getTodayPlanIndex();
        if (plan.weekPlan?.[idx]) setTodayMeals(plan.weekPlan[idx]);
      }
    });
  }, []);

  const mealItems = todayMeals
    ? MEALS.map((m) => ({ ...m, text: todayMeals[m.key] })).filter((m) => m.text)
    : [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Ionicons name="arrow-back" size={22} color="#e8e4de" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Grocery & Prep</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.lead}>
          What to buy and how to prep today's meals — kept simple.
        </Text>

        {mealItems.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Generate your nutrition plan to see today's grocery details.
            </Text>
          </View>
        ) : (
          mealItems.map((item, i) => (
            <View
              key={item.key}
              style={[styles.section, i < mealItems.length - 1 && styles.sectionBorder]}
            >
              <View style={styles.sectionLabelRow}>
                <Text style={styles.sectionEmoji}>{item.emoji}</Text>
                <Text style={styles.sectionHeading}>{item.label}</Text>
              </View>
              <Text style={styles.sectionBody}>{item.text}</Text>
            </View>
          ))
        )}

        <View style={styles.tipBox}>
          <Text style={styles.tipBoxTitle}>Quick shopping tips</Text>
          {TIPS.map((tip, i) => (
            <Text key={i} style={styles.tipItem}>• {tip}</Text>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a0a0a' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e1e1e',
  },
  backBtn: { padding: 2 },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#e8e4de',
  },

  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 48,
    gap: 24,
  },

  lead: {
    fontSize: 14,
    color: '#8a8578',
    lineHeight: 21,
  },

  section: {
    gap: 8,
    paddingBottom: 24,
  },
  sectionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#1e1e1e',
  },
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionEmoji: { fontSize: 18 },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: '#c87941',
  },
  sectionBody: {
    fontSize: 14,
    color: '#c8c0b4',
    lineHeight: 22,
  },

  tipBox: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  tipBoxTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#e8e4de',
    marginBottom: 2,
  },
  tipItem: {
    fontSize: 13,
    color: '#8a8578',
    lineHeight: 21,
  },

  emptyCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
  },
  emptyText: {
    fontSize: 14,
    color: '#5a5549',
    textAlign: 'center',
    lineHeight: 21,
  },
});
