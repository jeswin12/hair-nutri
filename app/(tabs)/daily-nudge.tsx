import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

const follicle_dark = require('../../assets/follicle_dark.png');
const follicle_glow = require('../../assets/follicle_glow.png');

function toYMD(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

async function calculateStreak(): Promise<number> {
  const today = new Date();
  const todayVal = await AsyncStorage.getItem(`checkin_${toYMD(today)}`);
  const startOffset = todayVal === 'true' ? 0 : 1;
  let streak = 0;
  for (let i = startOffset; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const val = await AsyncStorage.getItem(`checkin_${toYMD(d)}`);
    if (val === 'true') streak++;
    else break;
  }
  return streak;
}

const TODAY_DATE = new Date().toLocaleDateString('en-US', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function getTodayPlanIndex() {
  const d = new Date().getDay();
  return d === 0 ? 6 : d - 1;
}

const MEALS = [
  { key: 'breakfast', label: 'Breakfast', emoji: '🌅' },
  { key: 'lunch',     label: 'Lunch',     emoji: '☀️' },
  { key: 'dinner',    label: 'Dinner',    emoji: '🌙' },
  { key: 'snack',     label: 'Snack',     emoji: '🍎' },
] as const;

const BUTTONS = [
  { route: '/daily-personalized', emoji: '🎯', label: 'Why These Foods?' },
  { route: '/daily-science',      emoji: '📊', label: 'Science-backed' },
  { route: '/daily-grocery',      emoji: '🛒', label: 'Grocery-ready' },
] as const;

export default function DailyNudgeScreen() {
  const router = useRouter();
  const [quizAnswers, setQuizAnswers] = useState<Record<string, any> | null>(null);
  const [plan, setPlan] = useState<any>(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [streak, setStreak] = useState(0);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const todayKey = `checkin_${toYMD(new Date())}`;
    Promise.all([
      AsyncStorage.multiGet(['quizAnswers', 'nutritionPlan']),
      AsyncStorage.getItem(todayKey),
      calculateStreak(),
    ]).then(([[[, qa], [, np]], todayVal, s]) => {
      if (qa) setQuizAnswers(JSON.parse(qa));
      if (np) setPlan(JSON.parse(np));
      setCheckedIn(todayVal === 'true');
      setStreak(s);
    });
  }, []);

  async function handleCheckin() {
    if (checkedIn) return;
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 1.08, useNativeDriver: true, speed: 40 }),
      Animated.spring(scaleAnim, { toValue: 1.0, useNativeDriver: true, speed: 20 }),
    ]).start();
    const todayKey = `checkin_${toYMD(new Date())}`;
    await AsyncStorage.setItem(todayKey, 'true');
    setCheckedIn(true);
    setStreak((s) => s + 1);
  }

  const todayIndex = getTodayPlanIndex();
  const todayMeals = plan?.weekPlan?.[todayIndex];
  const quizDone   = !!quizAnswers?.hairConcern;
  const planReady  = quizDone && !!todayMeals;
  const topFoods   = plan?.topFoods as string[] | undefined;
  const todayPowerFood = topFoods?.length ? topFoods[todayIndex % topFoods.length] : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerGroup}>
          <Text style={styles.screenTitle}>Today's Hair Food</Text>
          <Text style={styles.dateText}>{TODAY_DATE}</Text>
        </View>

        {/* No quiz yet */}
        {!quizDone && (
          <>
            <View style={styles.motivationBlock}>
              <Text style={styles.motivationEmojis}>💪✨</Text>
              <Text style={styles.motivationHeading}>Today's Hair Food</Text>
              <Text style={styles.motivationSubtitle}>What you eat today builds the hair you see in 90 days</Text>
            </View>
            <View style={styles.bigCard}>
              <View style={styles.cardAccentBar} />
              <View style={styles.bigCardInner}>
                <Text style={styles.foodEmoji}>🥑</Text>
                <Text style={styles.cardTitle}>
                  Your daily food pick lives here
                </Text>
                <Text style={styles.cardSubtitle}>
                  Take the quiz to unlock your daily foods
                </Text>
              </View>
            </View>
          </>
        )}

        {/* Quiz done but plan not ready */}
        {quizDone && !todayMeals && (
          <View style={styles.bigCard}>
            <View style={styles.cardAccentBar} />
            <View style={styles.bigCardInner}>
              <Text style={styles.foodEmoji}>⏳</Text>
              <Text style={styles.cardTitle}>Your plan is being prepared</Text>
              <Text style={styles.cardSubtitle}>
                Generating your personalised nutrition plan…
              </Text>
            </View>
          </View>
        )}

        {/* Today's meals */}
        {planReady && (
          <>
            <View style={styles.dayBadge}>
              <Text style={styles.dayBadgeText}>{DAY_NAMES[todayIndex]}'s Plan</Text>
            </View>

            <View style={styles.mealsCard}>
              {MEALS.map((meal, i) => (
                <View
                  key={meal.key}
                  style={[styles.mealRow, i < MEALS.length - 1 && styles.mealRowBorder]}
                >
                  <View style={styles.mealLabelCol}>
                    <Text style={styles.mealEmoji}>{meal.emoji}</Text>
                    <Text style={styles.mealLabel}>{meal.label}</Text>
                  </View>
                  <Text style={styles.mealText}>{todayMeals[meal.key] ?? '—'}</Text>
                </View>
              ))}
            </View>

            {!!plan?.summary && (
              <View style={styles.summaryCard}>
                <Text style={styles.summaryText}>{plan.summary}</Text>
              </View>
            )}
          </>
        )}

        {/* Daily check-in */}
        {quizDone && (
          <View style={styles.checkinCard}>
            <Text style={styles.checkinHeading}>
              {'Did you eat your '}
              {todayPowerFood
                ? <Text style={styles.checkinFoodName}>{todayPowerFood}</Text>
                : 'power food'}
              {' today?'}
            </Text>
            <Text style={styles.checkinSubtext}>Consistency is everything. No result without it.</Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleCheckin}
              disabled={checkedIn}
            >
              <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <Image
                  source={checkedIn ? follicle_glow : follicle_dark}
                  style={{
                    width: 160,
                    height: 160,
                    borderRadius: 24,
                    borderWidth: 2,
                    borderColor: checkedIn ? '#c87941' : '#2a2a2a',
                  }}
                />
              </Animated.View>
            </TouchableOpacity>
            <Text style={checkedIn ? styles.checkinStatusDone : styles.checkinStatusIdle}>
              {checkedIn ? 'Logged today ✓' : 'Tap to log today'}
            </Text>
            <Text style={styles.checkinStreakText}>
              Streak: {streak} day{streak !== 1 ? 's' : ''}
            </Text>
          </View>
        )}

        {/* Feature buttons */}
        <View style={styles.badgeRow}>
          {BUTTONS.map((btn) => (
            <TouchableOpacity
              key={btn.route}
              style={[styles.badge, !planReady && styles.badgeDim]}
              activeOpacity={planReady ? 0.7 : 1}
              onPress={() => planReady && router.push(btn.route)}
            >
              <Text style={styles.badgeEmoji}>{btn.emoji}</Text>
              <Text style={[styles.badgeLabel, !planReady && styles.badgeLabelDim]}>
                {btn.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a0a0a' },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 16,
  },

  headerGroup: { gap: 6 },
  screenTitle: {
    fontFamily: 'Montserrat_800ExtraBold',
    fontSize: 28,
    color: '#e8e4de',
    letterSpacing: 0.2,
  },
  dateText: { fontSize: 14, color: '#8a8578' },

  motivationBlock: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  motivationEmojis: { fontSize: 32, letterSpacing: 4 },
  motivationHeading: {
    fontSize: 22,
    fontWeight: '700',
    color: '#c87941',
    letterSpacing: 0.3,
  },
  motivationSubtitle: { fontSize: 14, color: '#8a8578' },

  bigCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    overflow: 'hidden',
  },
  cardAccentBar: {
    height: 4,
    backgroundColor: '#c87941',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  bigCardInner: { padding: 28, alignItems: 'center', gap: 14 },
  foodEmoji: { fontSize: 52 },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e8e4de',
    textAlign: 'center',
    lineHeight: 24,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#8a8578',
    textAlign: 'center',
    lineHeight: 20,
  },
  cardDetail: {
    fontSize: 12,
    color: '#5a5549',
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 4,
  },

  dayBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(200,121,65,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(200,121,65,0.35)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  dayBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#c87941',
    letterSpacing: 0.3,
  },

  mealsCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    overflow: 'hidden',
  },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  mealRowBorder: { borderBottomWidth: 1, borderBottomColor: '#2a2a2a' },
  mealLabelCol: { alignItems: 'center', gap: 4, width: 72 },
  mealEmoji: { fontSize: 20 },
  mealLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8a8578',
    textTransform: 'uppercase',
  },
  mealText: {
    flex: 1,
    fontSize: 14,
    color: '#e8e4de',
    lineHeight: 20,
    paddingTop: 2,
  },

  summaryCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#c87941',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  summaryText: {
    fontSize: 13,
    color: '#8a8578',
    lineHeight: 20,
    fontStyle: 'italic',
  },

  checkinCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  checkinHeading: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e8e4de',
    textAlign: 'center',
  },
  checkinFoodName: {
    fontWeight: '700',
    color: '#c87941',
  },
  checkinSubtext: {
    fontSize: 13,
    color: '#8a8578',
    textAlign: 'center',
  },
  checkinStatusIdle: {
    fontSize: 12,
    color: '#5a5549',
  },
  checkinStatusDone: {
    fontSize: 13,
    color: '#c87941',
    fontWeight: '700',
  },
  checkinStreakText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#c87941',
  },
  checkinStreakCount: {
    fontSize: 13,
    color: '#c87941',
  },

  badgeRow: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  badge: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 4,
  },
  badgeDim: { opacity: 0.4 },
  badgeEmoji: { fontSize: 16 },
  badgeLabel: { fontSize: 11, color: '#8a8578', fontWeight: '500' },
  badgeLabelDim: { color: '#5a5549' },
});
