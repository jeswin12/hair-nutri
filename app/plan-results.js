import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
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
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuiz } from './context/QuizContext';
import { usePurchase } from './context/PurchaseContext';
import { generateNutritionPlan } from '../lib/generatePlan';

// ── Helpers ────────────────────────────────────────────────────────────────────

function trimToTwoSentences(text) {
  if (!text) return text;
  const matches = text.match(/[^.!?]+[.!?]+/g);
  if (!matches || matches.length <= 2) return text;
  return matches.slice(0, 2).join('').trim();
}

async function callClaudeSwap(prompt) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.EXPO_PUBLIC_ANTHROPIC_KEY,
      'anthropic-dangerous-direct-browser-access': 'true',
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 300,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  const data = await response.json();
  const text = data.content[0].text;
  const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
  return JSON.parse(cleaned);
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function HairStrandsWatermark() {
  return (
    <Svg
      style={[StyleSheet.absoluteFill, { opacity: 0.12 }]}
      viewBox="0 0 120 160"
      preserveAspectRatio="xMaxYMid slice"
    >
      <Path d="M 20 0 C 14 30 26 60 20 90 C 14 120 26 150 20 180" stroke="#c87941" strokeWidth="2" fill="none" />
      <Path d="M 40 -10 C 46 25 34 60 40 95 C 46 130 34 160 40 190" stroke="#c87941" strokeWidth="2" fill="none" />
      <Path d="M 60 0 C 54 32 66 64 60 96 C 54 128 66 160 60 192" stroke="#c87941" strokeWidth="2" fill="none" />
      <Path d="M 80 -5 C 86 28 74 61 80 94 C 86 127 74 158 80 190" stroke="#c87941" strokeWidth="2" fill="none" />
      <Path d="M 100 0 C 94 30 106 60 100 90 C 94 120 106 150 100 180" stroke="#c87941" strokeWidth="2" fill="none" />
    </Svg>
  );
}

const MEALS = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch',     label: 'Lunch'     },
  { key: 'dinner',    label: 'Dinner'    },
  { key: 'snack',     label: 'Snack'     },
];

const LOADING_MESSAGES = [
  'Analyzing your hair profile...',
  'Identifying your key nutrients...',
  'Building your 7-day meal plan...',
  'Selecting your power foods...',
  'Almost ready...',
];

// ── Screen ─────────────────────────────────────────────────────────────────────

export default function PlanResultsScreen() {
  const router = useRouter();
  const { answers } = useQuiz();
  const { isPremium } = usePurchase();
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState(null);
  const [expandedNutrient, setExpandedNutrient] = useState(0);

  // mealSwap: { dayIndex, mealKey, loading, alternatives, error } | null
  const [mealSwap, setMealSwap] = useState(null);
  // foodSwap: { foodIndex, loading, alternatives, error } | null
  const [foodSwap, setFoodSwap] = useState(null);
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0]);

  const pulseAnim = useRef(new Animated.Value(0.4)).current;
  const pulseLoop = useRef(null);

  const firstName    = answers?.firstName                        || '';
  const dietType     = answers?.dietType                         || 'Omnivore';
  const allergies    = answers?.allergies?.join(', ')            || 'None';
  const cuisine      = answers?.cuisinePreference                || 'No preference';
  const cookingSkill = answers?.cookingSkill                     || 'Moderate';
  const hairConcern  = answers?.hairConcern                      || 'general hair health';

  // ── Loading message rotation ─────────────────────────────────────────────────

  useEffect(() => {
    let idx = 0;
    const id = setInterval(() => {
      idx = (idx + 1) % LOADING_MESSAGES.length;
      setLoadingMsg(LOADING_MESSAGES[idx]);
    }, 1500);
    return () => clearInterval(id);
  }, []);

  // ── Plan generation ──────────────────────────────────────────────────────────

  useEffect(() => {
    pulseLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1,   duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.4, duration: 900, useNativeDriver: true }),
      ])
    );
    pulseLoop.current.start();

    const timeout = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error('Plan generation is taking longer than expected. Please check your internet connection and try again.')),
        30000
      )
    );

    Promise.race([generateNutritionPlan(answers), timeout])
      .then(result => { pulseLoop.current?.stop(); setPlan(result); })
      .catch(err  => { pulseLoop.current?.stop(); setError(err?.message ?? 'Something went wrong. Please try again.'); });

    return () => pulseLoop.current?.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Meal swap handlers ───────────────────────────────────────────────────────

  const handleMealSwap = async (dayIndex, mealKey, mealText) => {
    setMealSwap({ dayIndex, mealKey, loading: true, alternatives: [], error: null });
    try {
      const swapPrompt = `You are a hair nutrition expert.
The user wants to swap this meal: "${mealText}"
User details:
- Diet type: ${dietType}
- Allergies: ${allergies}
- Cuisine preference: ${cuisine}
- Cooking skill: ${cookingSkill}
- Hair concern: ${hairConcern}

Suggest exactly 2 alternative meals that:
1. Strictly follow their diet type
2. Avoid their allergies
3. Match their cuisine preference
4. Are similar in nutritional value for hair health
5. Match their cooking skill complexity

Return ONLY a valid JSON array with no markdown:
["Alternative meal 1 description", "Alternative meal 2 description"]`;
      const alts = await callClaudeSwap(swapPrompt);
      setMealSwap(prev => ({ ...prev, loading: false, alternatives: Array.isArray(alts) ? alts : [] }));
    } catch {
      setMealSwap(prev => ({ ...prev, loading: false, error: 'Swap unavailable, try again' }));
    }
  };

  const selectMealAlternative = (dayIndex, mealKey, newText) => {
    setPlan(prev => {
      const updated = {
        ...prev,
        weekPlan: prev.weekPlan.map((day, i) =>
          i === dayIndex ? { ...day, [mealKey]: newText } : day
        ),
      };
      AsyncStorage.setItem('nutritionPlan', JSON.stringify(updated));
      return updated;
    });
    setMealSwap(null);
  };

  // ── Food swap handlers ───────────────────────────────────────────────────────

  const handleFoodSwap = async (foodIndex, foodName) => {
    if (foodSwap?.foodIndex === foodIndex && !foodSwap.loading) {
      setFoodSwap(null);
      return;
    }
    setFoodSwap({ foodIndex, loading: true, alternatives: [], error: null });
    try {
      const foodSwapPrompt = `You are a hair nutrition expert.
The user wants to swap this power food: "${foodName}"
User details:
- Diet type: ${dietType}
- Allergies: ${allergies}
- Cuisine preference: ${cuisine}

Suggest exactly 3 alternative foods that:
1. Provide similar hair nutrition benefits
2. Strictly follow their diet type
3. Avoid their allergies
4. Are accessible and commonly available

Return ONLY a valid JSON array with no markdown:
["Alternative food 1", "Alternative food 2", "Alternative food 3"]`;
      const alts = await callClaudeSwap(foodSwapPrompt);
      setFoodSwap(prev => ({ ...prev, loading: false, alternatives: Array.isArray(alts) ? alts : [] }));
    } catch {
      setFoodSwap(prev => ({ ...prev, loading: false, error: 'Swap unavailable, try again' }));
    }
  };

  const selectFoodAlternative = (foodIndex, newFood) => {
    setPlan(prev => {
      const updated = {
        ...prev,
        topFoods: prev.topFoods.map((f, i) => i === foodIndex ? newFood : f),
      };
      AsyncStorage.setItem('nutritionPlan', JSON.stringify(updated));
      return updated;
    });
    setFoodSwap(null);
  };

  // ── Loading ──────────────────────────────────────────────────────────────────

  if (!plan && !error) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        <View style={styles.loadingContainer}>
          <Animated.Text style={[styles.loadingEmoji, { opacity: pulseAnim }]}>🌿</Animated.Text>
          <Animated.Text style={[styles.loadingText,  { opacity: pulseAnim }]}>
            {loadingMsg}
          </Animated.Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        <View style={styles.loadingContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Plan ─────────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero ── */}
        <LinearGradient colors={['#0a0a0a', '#1a0f06']} style={styles.hero}>
          <HairStrandsWatermark />
          <View style={styles.planReadyBadge}>
            <Text style={styles.planReadyBadgeText}>PLAN READY</Text>
          </View>
          <Text style={styles.heroTitle}>Your Hair Nutrition Plan</Text>
          <Text style={styles.heroSubtitle}>
            {firstName ? `Personalized for ${firstName} · 7 days` : 'Personalized · 7 days'}
          </Text>
        </LinearGradient>

        {/* ── Progress bar ── */}
        <View style={styles.progressCard}>
          <View style={styles.progressLabelRow}>
            <Text style={styles.progressLabel}>Your hair growth journey</Text>
            <Text style={styles.progressWeek}>Week 1 of 12</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={styles.progressFill} />
          </View>
          <View style={styles.progressMilestones}>
            <Text style={styles.milestoneText}>Start</Text>
            <Text style={styles.milestoneText}>Less shedding</Text>
            <Text style={styles.milestoneText}>Stronger hair</Text>
          </View>
        </View>

        {/* ── What to expect ── */}
        <View style={styles.expectationsCard}>
          <View style={styles.clockBadge}>
            <Text style={styles.clockIcon}>⏱</Text>
          </View>
          <View style={styles.expectationsContent}>
            <Text style={styles.expectationsTitle}>What to expect</Text>
            <Text style={styles.expectationsBody}>
              Less shedding in 8–12 weeks. Stronger hair in 3–6 months. Results come from consistency — not perfection.
            </Text>
          </View>
        </View>

        {/* ── Summary ── */}
        <View style={styles.summaryCard}>
          <Text style={styles.sectionLabel}>Your Plan Summary</Text>
          <Text style={styles.summaryText}>{plan.summary}</Text>
        </View>

        {/* ── Power Foods ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Power Foods</Text>
          <View style={styles.pillRow}>
            {plan.topFoods?.map((food, i) => (
              <TouchableOpacity
                key={i}
                style={[
                  styles.pill,
                  foodSwap?.foodIndex === i && !foodSwap.loading && styles.pillActive,
                ]}
                activeOpacity={0.7}
                onPress={() => handleFoodSwap(i, food)}
              >
                <Text style={styles.pillText}>{food}</Text>
                <Text style={styles.pillSwapIcon}> ↻</Text>
              </TouchableOpacity>
            ))}
          </View>

          {foodSwap && (
            <View style={styles.foodSwapPanel}>
              {foodSwap.loading ? (
                <Text style={styles.swapLoadingText}>Finding alternatives...</Text>
              ) : foodSwap.error ? (
                <Text style={styles.swapErrorText}>{foodSwap.error}</Text>
              ) : (
                <>
                  <Text style={styles.foodAltLabel}>Replace with:</Text>
                  <View style={styles.pillRow}>
                    {foodSwap.alternatives.map((alt, j) => (
                      <TouchableOpacity
                        key={j}
                        style={styles.altPill}
                        activeOpacity={0.7}
                        onPress={() => selectFoodAlternative(foodSwap.foodIndex, alt)}
                      >
                        <Text style={styles.altPillText}>{alt}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TouchableOpacity onPress={() => setFoodSwap(null)}>
                    <Text style={styles.keepOrigText}>Cancel</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}
        </View>

        {/* ── Key Nutrients (collapsible) ── */}
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Why These Nutrients</Text>
            <Text style={styles.sectionHint}>tap to expand</Text>
          </View>
          {plan.keyNutrients?.map((nutrient, i) => (
            <TouchableOpacity
              key={i}
              style={styles.nutrientCard}
              activeOpacity={0.7}
              onPress={() => setExpandedNutrient(expandedNutrient === i ? -1 : i)}
            >
              <View style={styles.nutrientHeader}>
                <View style={styles.nutrientDot} />
                <Text style={styles.nutrientName}>{nutrient.name}</Text>
                <Text style={styles.nutrientChevron}>{expandedNutrient === i ? '▲' : '▼'}</Text>
              </View>
              {expandedNutrient === i && (
                <View style={styles.nutrientBody}>
                  <Text style={styles.nutrientReason}>{trimToTwoSentences(nutrient.reason)}</Text>
                  <View style={styles.nutrientFoodRow}>
                    {nutrient.foods?.map((food, j) => (
                      <View key={j} style={styles.nutrientFoodPill}>
                        <Text style={styles.nutrientFoodText}>{food}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* ── 7-Day Plan ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your 7-Day Plan</Text>
          <Text style={styles.weekPlanHint}>Tap ↺ on any meal to swap it</Text>
          {plan.weekPlan?.map((dayEntry, dayIndex) => (
            <View key={dayIndex} style={styles.dayCard}>
              <View style={styles.dayHeader}>
                <View style={styles.dayNumBadge}>
                  <Text style={styles.dayNumText}>{dayIndex + 1}</Text>
                </View>
                <Text style={styles.dayName}>{dayEntry.day}</Text>
              </View>

              {MEALS.map((meal, mi) => {
                const isSwappingThis =
                  mealSwap?.dayIndex === dayIndex && mealSwap?.mealKey === meal.key;
                return (
                  <React.Fragment key={meal.key}>
                    {mi > 0 && <View style={styles.divider} />}
                    <View style={styles.mealRow}>
                      <View style={styles.mealLabelCol}>
                        <Text style={styles.mealLabel}>{meal.label}</Text>
                      </View>
                      <View style={styles.mealContentCol}>
                        {isSwappingThis && mealSwap.loading ? (
                          <Text style={styles.swapLoadingText}>Finding alternatives...</Text>
                        ) : (
                          <Text style={styles.mealText}>{dayEntry[meal.key] ?? '—'}</Text>
                        )}
                        {isSwappingThis && !mealSwap.loading && mealSwap.error && (
                          <Text style={styles.swapErrorText}>{mealSwap.error}</Text>
                        )}
                        {isSwappingThis && !mealSwap.loading && mealSwap.alternatives.length > 0 && (
                          <View style={styles.swapAltsContainer}>
                            {mealSwap.alternatives.map((alt, j) => (
                              <TouchableOpacity
                                key={j}
                                style={styles.swapAltCard}
                                activeOpacity={0.7}
                                onPress={() => selectMealAlternative(dayIndex, meal.key, alt)}
                              >
                                <Text style={styles.swapAltText}>{alt}</Text>
                              </TouchableOpacity>
                            ))}
                            <TouchableOpacity onPress={() => setMealSwap(null)}>
                              <Text style={styles.keepOrigText}>Keep original</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                      {!isSwappingThis && (
                        <TouchableOpacity
                          hitSlop={8}
                          onPress={() => handleMealSwap(dayIndex, meal.key, dayEntry[meal.key] ?? '')}
                        >
                          <Text style={styles.swapIconBtn}>↻</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </React.Fragment>
                );
              })}
            </View>
          ))}
        </View>

        {/* ── CTA ── */}
        {isPremium ? (
          <TouchableOpacity style={styles.ctaBtn} activeOpacity={0.8} onPress={() => router.push('/grocery-list')}>
            <Text style={styles.ctaBtnText}>View My Weekly Grocery List</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.unlockBtn} activeOpacity={0.8} onPress={() => router.push('/paywall')}>
            <Ionicons name="lock-open-outline" size={18} color="#0a0a0a" />
            <Text style={styles.unlockBtnText}>Unlock Full Plan + Grocery List</Text>
          </TouchableOpacity>
        )}

        {/* ── Disclaimer ── */}
        <Text style={styles.disclaimer}>{plan.disclaimer}</Text>

        {/* ── Save Your Plan ── */}
        <TouchableOpacity style={styles.saveBtn} activeOpacity={0.8} onPress={() => router.push('/google-signin')}>
          <Text style={styles.saveBtnText}>Save Your Plan</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a0a0a' },

  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingHorizontal: 32 },
  loadingEmoji: { fontSize: 64 },
  loadingText: { fontSize: 17, color: '#e8e4de', textAlign: 'center', letterSpacing: 0.3, lineHeight: 26 },
  errorText:   { fontSize: 15, color: '#e09a5f', textAlign: 'center', lineHeight: 22 },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 48, gap: 20 },

  // Hero
  hero: {
    marginHorizontal: -16,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 28,
    overflow: 'hidden',
    gap: 10,
  },
  planReadyBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#c87941',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  planReadyBadgeText: { fontSize: 10, fontWeight: '800', color: '#0a0a0a', letterSpacing: 1.5 },
  heroTitle: { fontFamily: 'Montserrat_800ExtraBold', fontSize: 28, color: '#e8e4de', letterSpacing: 0.3 },
  heroSubtitle: { fontSize: 13, color: '#8a8578' },

  // Progress bar
  progressCard: { backgroundColor: '#141414', borderWidth: 1, borderColor: '#2a2a2a', borderRadius: 12, padding: 16, gap: 10 },
  progressLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressLabel: { fontSize: 13, fontWeight: '600', color: '#e8e4de' },
  progressWeek:  { fontSize: 12, fontWeight: '600', color: '#c87941' },
  progressTrack: { height: 6, backgroundColor: '#2a2a2a', borderRadius: 3, overflow: 'hidden' },
  progressFill:  { height: 6, width: '8%', backgroundColor: '#c87941', borderRadius: 3 },
  progressMilestones: { flexDirection: 'row', justifyContent: 'space-between' },
  milestoneText: { fontSize: 10, color: '#5a5549' },

  // What to expect
  expectationsCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    backgroundColor: 'rgba(74,158,109,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(74,158,109,0.3)',
    borderRadius: 12,
    padding: 16,
  },
  clockBadge: { width: 36, height: 36, backgroundColor: 'rgba(74,158,109,0.15)', borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  clockIcon: { fontSize: 18 },
  expectationsContent: { flex: 1, gap: 4 },
  expectationsTitle: { fontSize: 12, fontWeight: '700', color: '#4a9e6d', letterSpacing: 0.2 },
  expectationsBody:  { fontSize: 12, color: '#8a8578', lineHeight: 18 },

  // Summary
  summaryCard: { backgroundColor: '#141414', borderWidth: 1, borderColor: '#2a2a2a', borderRadius: 14, padding: 20, gap: 10 },
  sectionLabel: { fontSize: 13, color: '#c87941', fontWeight: '600', letterSpacing: 0.4, textTransform: 'uppercase' },
  summaryText:  { fontSize: 15, color: '#e8e4de', lineHeight: 24 },

  // Sections
  section: { gap: 12 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  sectionTitle: { fontFamily: 'Montserrat_800ExtraBold', fontSize: 20, color: '#e8e4de' },
  sectionHint:  { fontSize: 12, color: '#5a5549' },
  weekPlanHint: { fontSize: 12, color: '#8a8578', marginBottom: 12, marginTop: -4 },

  // Power food pills
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(200, 121, 65, 0.15)',
    borderWidth: 1,
    borderColor: '#c87941',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  pillActive: { backgroundColor: 'rgba(200, 121, 65, 0.3)' },
  pillText:     { fontSize: 13, color: '#c87941', fontWeight: '600' },
  pillSwapIcon: { fontSize: 13, color: '#c87941' },

  // Food swap panel
  foodSwapPanel: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  foodAltLabel: { fontSize: 12, color: '#8a8578' },
  altPill: {
    backgroundColor: 'rgba(200, 121, 65, 0.08)',
    borderWidth: 1,
    borderColor: '#3a3a3a',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  altPillText: { fontSize: 13, color: '#e8e4de', fontWeight: '600' },

  // Nutrient cards
  nutrientCard: { backgroundColor: '#141414', borderWidth: 1, borderColor: '#2a2a2a', borderRadius: 12, padding: 16 },
  nutrientHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nutrientDot:    { width: 8, height: 8, borderRadius: 4, backgroundColor: '#c87941' },
  nutrientName:   { flex: 1, fontSize: 15, fontWeight: '700', color: '#e8e4de' },
  nutrientChevron:{ fontSize: 11, color: '#8a8578' },
  nutrientBody:   { gap: 10, marginTop: 12 },
  nutrientReason: { fontSize: 13, color: '#8a8578', lineHeight: 20 },
  nutrientFoodRow:{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  nutrientFoodPill: { backgroundColor: '#1e1e1e', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  nutrientFoodText: { fontSize: 12, color: '#e8e4de' },

  // Day cards
  dayCard:   { backgroundColor: '#141414', borderWidth: 1, borderColor: '#2a2a2a', borderRadius: 12, padding: 16, gap: 10 },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 2 },
  dayNumBadge: { width: 28, height: 28, backgroundColor: '#c87941', borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  dayNumText: { fontSize: 13, fontWeight: '700', color: '#0a0a0a' },
  dayName:    { fontSize: 15, fontWeight: '700', color: '#e8e4de' },

  // Meal rows
  mealRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  mealLabelCol:   { width: 56, paddingTop: 2 },
  mealContentCol: { flex: 1 },
  mealLabel: { fontSize: 11, fontWeight: '700', color: '#c87941' },
  mealText:  { fontSize: 14, color: '#e8e4de', lineHeight: 20 },
  divider:   { height: 1, backgroundColor: '#1e1e1e' },

  // Meal swap
  swapIconBtn:     { fontSize: 16, color: '#5a5549', paddingLeft: 4 },
  swapLoadingText: { fontSize: 13, color: '#8a8578', fontStyle: 'italic' },
  swapErrorText:   { fontSize: 12, color: '#e09a5f', marginTop: 4 },
  swapAltsContainer: { gap: 6, marginTop: 8 },
  swapAltCard: {
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: '#3a3a3a',
    borderRadius: 8,
    padding: 10,
  },
  swapAltText:  { fontSize: 13, color: '#e8e4de', lineHeight: 18 },
  keepOrigText: { fontSize: 12, color: '#5a5549', paddingVertical: 4 },

  // CTA
  ctaBtn:     { height: 52, backgroundColor: '#c87941', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  ctaBtnText: { fontSize: 15, fontWeight: '700', color: '#0a0a0a', letterSpacing: 0.3 },
  unlockBtn:  { height: 56, backgroundColor: '#c87941', borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 },
  unlockBtnText: { fontSize: 16, fontWeight: '700', color: '#0a0a0a', letterSpacing: 0.3 },

  disclaimer: { fontSize: 11, color: '#8a8578', lineHeight: 18, textAlign: 'center', paddingHorizontal: 8 },
  saveBtn:     { height: 52, borderWidth: 1.5, borderColor: '#c87941', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: '#c87941', letterSpacing: 0.3 },
});
