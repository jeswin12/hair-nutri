import { useCallback, useEffect, useRef, useState } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuiz } from '../context/QuizContext';

const follicle_dark = require('../../assets/follicle_dark.png');
const follicle_glow = require('../../assets/follicle_glow.png');

const TIPS = [
  { id: '1',  emoji: '🥬', text: 'Iron deficiency is the #1 nutritional cause of hair loss in women' },
  { id: '2',  emoji: '🍋', text: "Vitamin C triples your body's iron absorption — squeeze lemon on everything" },
  { id: '3',  emoji: '🥚', text: "Eggs contain biotin AND protein — the two building blocks of keratin, your hair's main structure" },
  { id: '4',  emoji: '🐟', text: 'Fatty fish like salmon provide omega-3s, vitamin D3, and protein — three key hair growth nutrients in one food' },
  { id: '5',  emoji: '🥑', text: 'One avocado gives you 28% of your daily vitamin E — which protects your scalp from oxidative damage' },
  { id: '6',  emoji: '🍠', text: 'One medium sweet potato gives you 160% of your daily vitamin A needs — essential for scalp sebum production' },
  { id: '7',  emoji: '🌰', text: 'An ounce of almonds provides 48% of your daily vitamin E — deficiency is linked to hair loss' },
  { id: '8',  emoji: '🫘', text: 'Beans pack protein, iron, biotin, and zinc — four hair nutrients in one cheap, accessible food' },
  { id: '9',  emoji: '🦪', text: 'One oyster provides up to 96% of your daily zinc needs — zinc deficiency directly causes hair thinning' },
  { id: '10', emoji: '🌿', text: 'Spinach gives you iron, vitamin A, vitamin C, and folate — all in one handful of greens' },
  { id: '11', emoji: '🌻', text: 'Sunflower seeds provide nearly 50% of your daily vitamin E in just one ounce' },
  { id: '12', emoji: '🫐', text: 'Berries are loaded with antioxidants that protect hair follicles from free radical damage' },
  { id: '13', emoji: '🥩', text: 'Red meat contains heme iron — the most easily absorbed form of iron your body can use' },
  { id: '14', emoji: '🥜', text: 'Zinc in pumpkin seeds regulates sebum production around hair follicles, reducing shedding' },
  { id: '15', emoji: '🧴', text: 'Hair is 90% keratin — a protein. Without enough dietary protein, your body stops prioritizing hair growth' },
  { id: '16', emoji: '🌾', text: 'B vitamins in whole grains support red blood cell production — essential for delivering oxygen to hair follicles' },
  { id: '17', emoji: '🐠', text: 'Omega-3 fatty acids reduce scalp inflammation — a hidden but common cause of hair thinning' },
  { id: '18', emoji: '🍳', text: 'Biotin deficiency causes brittle hair and increased shedding — eggs and sweet potatoes are your best natural sources' },
  { id: '19', emoji: '☀️', text: 'Vitamin D deficiency is linked to alopecia areata. Most people are deficient without knowing it' },
  { id: '20', emoji: '🫚', text: 'Healthy fats keep hair supple and prevent breakage — avocado, nuts, and olive oil are your best sources' },
];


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

function PulsingArrow() {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.25, duration: 850, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 850, useNativeDriver: true }),
      ])
    ).start();
  }, [opacity]);

  return <Animated.Text style={[styles.arrow, { opacity }]}>›</Animated.Text>;
}


export default function HomeScreen() {
  const { quizCompleted } = useQuiz();
  const [currentTips, setCurrentTips] = useState<typeof TIPS>([]);
  const [planReady, setPlanReady] = useState(false);
  const [planStale, setPlanStale] = useState(false);
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  const [topFoods, setTopFoods] = useState<string[] | null>(null);
  const [checkinCount, setCheckinCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: false }),
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 1500, useNativeDriver: false }),
      ])
    ).start();
  }, [pulseAnim]);

  // Pulse loop only active at 2 taps
  useEffect(() => {
    if (checkinCount === 2) {
      pulseLoopRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseScale, { toValue: 1.05, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseScale, { toValue: 1.0,  duration: 800, useNativeDriver: true }),
        ])
      );
      pulseLoopRef.current.start();
    } else {
      pulseLoopRef.current?.stop();
      pulseScale.setValue(1);
    }
    return () => pulseLoopRef.current?.stop();
  }, [checkinCount, pulseScale]);

  useEffect(() => {
    async function loadTips() {
      let shuffledOrder: typeof TIPS;
      const savedOrder = await AsyncStorage.getItem('tips_shuffled_order');
      if (savedOrder) {
        shuffledOrder = JSON.parse(savedOrder);
      } else {
        shuffledOrder = [...TIPS].sort(() => Math.random() - 0.5);
        await AsyncStorage.setItem('tips_shuffled_order', JSON.stringify(shuffledOrder));
      }
      const savedIndex = await AsyncStorage.getItem('tips_set_index');
      const setIndex = savedIndex !== null ? parseInt(savedIndex, 10) : 0;
      setCurrentTips(shuffledOrder.slice(setIndex * 5, setIndex * 5 + 5));
      await AsyncStorage.setItem('tips_set_index', String((setIndex + 1) % 4));
    }
    loadTips();
  }, []);

  useFocusEffect(
    useCallback(() => {
      const todayCountKey = `checkin_count_${toYMD(new Date())}`;
      Promise.all([
        AsyncStorage.getItem('nutritionPlan'),
        AsyncStorage.getItem('planGeneratedDate'),
        AsyncStorage.getItem(todayCountKey),
        calculateStreak(),
      ]).then(([planRaw, dateStr, countRaw, s]) => {
        setPlanReady(!!planRaw);
        if (dateStr) {
          const daysSince = (Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24);
          setPlanStale(daysSince > 14);
        }
        if (planRaw) {
          const plan = JSON.parse(planRaw);
          if (Array.isArray(plan.topFoods) && plan.topFoods.length > 0) {
            setTopFoods(plan.topFoods);
          }
        }
        setCheckinCount(countRaw ? parseInt(countRaw, 10) : 0);
        setStreak(s);
      });
    }, [])
  );

  const dayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
  const powerFood1 = topFoods ? topFoods[dayIndex % topFoods.length] : null;
  const powerFood2 = topFoods ? topFoods[(dayIndex + 1) % topFoods.length] : null;

  function showToast(msg: string) {
    setToast(msg);
    toastOpacity.setValue(0);
    Animated.sequence([
      Animated.timing(toastOpacity, { toValue: 1,   duration: 200, useNativeDriver: true }),
      Animated.delay(1800),
      Animated.timing(toastOpacity, { toValue: 0,   duration: 300, useNativeDriver: true }),
    ]).start(() => setToast(null));
  }

  async function handleCheckin() {
    if (checkinCount >= 2) {
      showToast("You're done for today! 🌿");
      return;
    }
    const nextCount = checkinCount + 1;
    const food = nextCount === 1 ? powerFood1 : powerFood2;
    await AsyncStorage.setItem(`checkin_count_${toYMD(new Date())}`, String(nextCount));
    if (nextCount === 1) {
      const streakKey = `checkin_${toYMD(new Date())}`;
      const existing = await AsyncStorage.getItem(streakKey);
      if (!existing) {
        await AsyncStorage.setItem(streakKey, 'true');
        calculateStreak().then(setStreak);
      }
    }
    setCheckinCount(nextCount);
    showToast(`✓ ${food ?? 'food'} logged!`);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >

        {/* 1. HEADER ROW */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>Hair Nutri</Text>
            <Text style={styles.headerTagline}>Feed your hair. No pills. Just food.</Text>
          </View>
          <View style={styles.streakPill}>
            <Text style={styles.streakPillText}>{streak} 🔥</Text>
          </View>
        </View>

        {/* 2. SCIENCE CARD */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => router.push('/science-proof')}
          style={styles.scienceCard}
        >
          <View style={styles.scienceCardInner}>
            <View style={styles.scienceLeft}>
              <View style={styles.scienceTag}>
                <Text style={styles.scienceTagText}>SCIENCE-BACKED</Text>
              </View>
              <Text style={styles.scienceHeading}>Your food is your medicine.</Text>
            </View>
            <View style={styles.scienceRight}>
              <View style={styles.statPair}>
                <Text style={styles.statNumber}>6</Text>
                <Text style={styles.statLabel}>nutrients</Text>
              </View>
              <View style={styles.statPair}>
                <Text style={styles.statNumber}>90%</Text>
                <Text style={styles.statLabel}>protein</Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* 3. PLAN CARD */}
        <View style={styles.planCardOuter}>
          <TouchableOpacity
            style={styles.planCard}
            activeOpacity={planReady ? 0.7 : quizCompleted ? 1 : 0.7}
            onPress={
              planReady
                ? async () => {
                    const [quiz] = await AsyncStorage.multiGet(['quizAnswers']);
                    if (quiz[1]) {
                      router.push('/plan-results');
                    } else {
                      await AsyncStorage.removeItem('nutritionPlan');
                      setPlanReady(false);
                    }
                  }
                : quizCompleted
                ? undefined
                : () => router.push('/quiz')
            }
          >
            <View style={styles.planCardLeft}>
              {planReady ? (
                <>
                  <Text style={styles.planTitle}>Your Plan Is Ready</Text>
                  <Text style={styles.planSubtext}>See your 7-day plan</Text>
                </>
              ) : quizCompleted ? (
                <Text style={styles.planSubtext}>Profile complete — your plan is being prepared.</Text>
              ) : (
                <>
                  <Text style={styles.planTitle}>Build Your Hair Nutrition Plan</Text>
                  <Text style={styles.planSubtext}>5 minutes. No pills. Just food.</Text>
                </>
              )}
            </View>
            {planReady ? (
              <Text style={styles.arrow}>›</Text>
            ) : !quizCompleted ? (
              <PulsingArrow />
            ) : null}
          </TouchableOpacity>
        </View>

        {/* Stale plan card — logic kept, UI hidden */}
        {/* {planReady && planStale && (
          <Animated.View style={[styles.planCardOuter, {
            borderColor: pulseAnim.interpolate({
              inputRange: [0.3, 1],
              outputRange: ['#3a2010', '#c87941'],
            }),
          }]}>
            <View style={styles.staleCard}>
              <View style={styles.planCardLeft}>
                <Text style={styles.planTitle}>Time for a New Plan</Text>
                <Text style={styles.planSubtext}>It's been 2 weeks. Your hair needs fresh nutrition targets.</Text>
              </View>
              <TouchableOpacity
                style={styles.refreshBtn}
                activeOpacity={0.8}
                onPress={() => router.push('/quiz')}
              >
                <Text style={styles.refreshBtnText}>Refresh My Plan →</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )} */}

        {/* 4. CHECK-IN CARD */}
        {planReady && topFoods && (
          <View style={styles.checkinCard}>
            <TouchableOpacity onPress={handleCheckin} activeOpacity={0.85}>
              <Animated.View
                style={[
                  styles.follicleRing,
                  {
                    borderColor: checkinCount === 0
                      ? '#2a2a2a'
                      : checkinCount === 1
                      ? 'rgba(200,121,65,0.5)'
                      : '#c87941',
                    shadowOpacity: checkinCount === 0 ? 0 : checkinCount === 1 ? 0.3 : 0.7,
                    transform: [{ scale: pulseScale }],
                  },
                ]}
              >
                <Image
                  source={checkinCount > 0 ? follicle_glow : follicle_dark}
                  style={styles.follicleImage}
                />
              </Animated.View>
            </TouchableOpacity>

            {powerFood1 && powerFood2 && (
              <Text style={styles.checkinFoods}>{powerFood1} · {powerFood2}</Text>
            )}

            <Text style={styles.checkinStreak}>{streak} day streak 🔥</Text>
            <Text style={styles.checkinTapHint}>Tap to check in</Text>

            <View style={styles.toastArea}>
              <Animated.View style={{ opacity: toastOpacity }}>
                <Text style={styles.toastText}>{toast ?? ''}</Text>
              </Animated.View>
            </View>
          </View>
        )}

        {/* 5. DID YOU KNOW */}
        <Text style={styles.sectionLabel}>DID YOU KNOW?</Text>

        {currentTips.map((tip) => (
          <TouchableOpacity
            key={tip.id}
            activeOpacity={0.75}
            onPress={() => router.push({ pathname: '/tip-detail', params: { emoji: tip.emoji, text: tip.text, id: tip.id } })}
            style={styles.tipCard}
          >
            <Text style={styles.tipEmoji}>{tip.emoji}</Text>
            <Text style={styles.tipText}>{tip.text}</Text>
            <Text style={styles.tipLearnMore}>Learn more →</Text>
          </TouchableOpacity>
        ))}

        {/* DAILY NUDGE CARD */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => router.push('/daily-nudge')}
          style={styles.nudgeCard}
        >
          <View style={styles.nudgeCardInner}>
            <Text style={styles.nudgeTitle}>Today's Hair Nudge</Text>
            <Text style={styles.nudgeSubtext}>Your personalised action for today</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a0a0a' },
  scroll: { flex: 1, backgroundColor: '#0a0a0a' },
  content: { padding: 20, paddingBottom: 40 },

  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  headerLeft: { flex: 1 },
  headerTitle: { fontFamily: 'PlayfairDisplay_900Black', fontSize: 38, color: '#c87941' },
  headerTagline: { fontFamily: 'DMSans_400Regular', fontSize: 13, color: '#8a8578', marginTop: 2 },
  streakPill: { backgroundColor: 'rgba(200,121,65,0.12)', borderWidth: 1, borderColor: '#c87941', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6, marginLeft: 12 },
  streakPillText: { fontFamily: 'DMSans_700Bold', fontSize: 14, color: '#c87941' },

  scienceCard: { backgroundColor: '#141414', borderWidth: 1, borderColor: '#2a2a2a', borderRadius: 12, padding: 14, marginBottom: 14 },
  scienceCardInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scienceLeft: { flex: 1, marginRight: 12 },
  scienceTag: { backgroundColor: '#1c1c1c', borderWidth: 1, borderColor: '#c87941', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start', marginBottom: 8 },
  scienceTagText: { fontFamily: 'DMSans_700Bold', fontSize: 10, color: '#c87941', letterSpacing: 1.5 },
  scienceHeading: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 17, color: '#e8e4de' },
  scienceRight: { alignItems: 'flex-end', gap: 6 },
  statPair: { alignItems: 'flex-end' },
  statNumber: { fontFamily: 'DMSans_700Bold', fontSize: 18, color: '#c87941' },
  statLabel: { fontFamily: 'DMSans_400Regular', fontSize: 11, color: '#5a5549' },

  planCardOuter: { borderWidth: 1.5, borderColor: '#c87941', borderRadius: 12, marginBottom: 12, overflow: 'hidden' },
  planCard: { backgroundColor: '#141414', padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planCardLeft: { flex: 1, marginRight: 8 },
  planTitle: { fontFamily: 'PlayfairDisplay_900Black', fontSize: 22, color: '#e8e4de', marginBottom: 3 },
  planSubtext: { fontFamily: 'DMSans_400Regular', fontSize: 13, color: '#8a8578' },
  arrow: { fontSize: 34, color: '#c87941', lineHeight: 34 },

  checkinCard: { backgroundColor: '#141414', borderWidth: 1, borderColor: '#2a2a2a', borderRadius: 12, padding: 28, marginBottom: 10, alignItems: 'center' },
  follicleRing: { width: 160, height: 160, borderRadius: 28, borderWidth: 2, alignItems: 'center', justifyContent: 'center', shadowColor: '#c87941', shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  follicleImage: { width: 144, height: 144, borderRadius: 24 },
  checkinFoods: { fontFamily: 'DMSans_600SemiBold', fontSize: 16, color: '#e8e4de', marginTop: 14, textAlign: 'center' },
  checkinStreak: { fontFamily: 'DMSans_700Bold', fontSize: 18, color: '#c87941', marginTop: 6 },
  checkinTapHint: { fontFamily: 'DMSans_400Regular', fontSize: 14, color: '#c87941', marginTop: 6, opacity: 0.7 },
  toastArea: { height: 24, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
  toastText: { fontFamily: 'DMSans_600SemiBold', fontSize: 13, color: '#c87941', textAlign: 'center' },

  sectionLabel: { fontFamily: 'DMSans_700Bold', fontSize: 13, color: '#c87941', letterSpacing: 1.5, marginTop: 8, marginBottom: 10, opacity: 0.8 },
  tipCard: { backgroundColor: '#141414', borderWidth: 1, borderColor: '#2a2a2a', borderRadius: 12, padding: 18, marginBottom: 8 },
  tipEmoji: { fontSize: 32, marginBottom: 8 },
  tipText: { fontFamily: 'DMSans_400Regular', fontSize: 15, color: '#e8e4de', lineHeight: 24 },
  tipLearnMore: { fontSize: 13, color: '#c87941', marginTop: 8, alignSelf: 'flex-end' },

  nudgeCard: { backgroundColor: '#141414', borderWidth: 1, borderColor: '#2a2a2a', borderRadius: 12, padding: 18, marginTop: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nudgeCardInner: { flex: 1, marginRight: 8 },
  nudgeTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 17, color: '#e8e4de', marginBottom: 3 },
  nudgeSubtext: { fontFamily: 'DMSans_400Regular', fontSize: 13, color: '#8a8578' },

  staleCard: { backgroundColor: '#141414', padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  refreshBtn: { backgroundColor: '#c87941', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  refreshBtnText: { fontFamily: 'DMSans_700Bold', fontSize: 11, color: '#0a0a0a' },
});
