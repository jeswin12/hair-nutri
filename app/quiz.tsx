import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useQuiz } from './context/QuizContext';
import type { QuizAnswers } from './context/QuizContext';

// ─── Constants ────────────────────────────────────────────────────────────────

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TOTAL_QUESTIONS = 16;
const SKIP_ANIMAL_FOODS_DIETS = new Set(['Vegetarian', 'Vegan', 'Eggetarian (veg + eggs)']);

const COMPLETION_MESSAGES = [
  'Analyzing your hair profile...',
  'Matching nutrients to your needs...',
  'Building your food recommendations...',
  'Almost ready...',
];

// ─── Types ────────────────────────────────────────────────────────────────────

interface QuestionDef {
  text: string;
  options: string[];
  feedback?: Partial<Record<string, string>>;
  multiSelect?: boolean;
  isTextInput?: boolean;
  note?: string;
}

// ─── Question Data ────────────────────────────────────────────────────────────

const QUESTIONS: QuestionDef[] = [
  {
    text: "What's your first name?",
    options: [],
    isTextInput: true,
  },
  {
    text: "What's your gender?",
    options: ['Male', 'Female', 'Other'],
  },
  {
    text: "What's your age range?",
    options: ['18-25', '26-35', '36-45', '46-55', '55+'],
  },
  {
    text: "What's your main hair concern?",
    options: [
      'Thinning / Hair loss',
      'Slow growth',
      'Breakage / Damage',
      'Dandruff / Dry scalp',
      'Overall hair health',
    ],
    feedback: {
      'Thinning / Hair loss': '💡 Iron, zinc, and protein are your priority nutrients',
      'Slow growth': '💡 Biotin and omega-3s directly fuel the growth cycle',
      'Breakage / Damage': '💡 Vitamin C and protein strengthen hair structure',
      'Dandruff / Dry scalp': '💡 Zinc and omega-3s help restore scalp balance',
      'Overall hair health': '💡 A well-rounded nutrient profile is your best strategy',
    },
  },
  {
    text: 'How would you describe your hair loss pattern?',
    options: [
      'Receding hairline',
      'Thinning on top',
      'Thinning all over',
      'Edges / Temples',
      'No major loss — just want healthier hair',
    ],
  },
  {
    text: "What's your diet type?",
    options: [
      'Non-Vegetarian (eat everything)',
      'Vegetarian',
      'Vegan',
      'Pescatarian (fish only)',
      'Eggetarian (veg + eggs)',
      'Keto / Low-carb',
    ],
    feedback: {
      'Non-Vegetarian (eat everything)':
        '💡 Great — you have access to the widest range of hair nutrients',
      'Vegetarian':
        '💡 Plant-based iron sources paired with vitamin C will be key for you',
      'Vegan': "💡 We'll focus on iron, B12, and zinc from plant sources",
      'Pescatarian (fish only)': '💡 Fish gives you excellent omega-3s — a major advantage',
      'Eggetarian (veg + eggs)': '💡 Eggs are a powerhouse — biotin, protein, and vitamin D all in one',
      'Keto / Low-carb':
        "💡 Healthy fats are great for hair — we'll watch your iron and vitamin C",
    },
  },
  {
    text: 'Which animal foods do you eat?',
    options: [
      'Chicken & Poultry',
      'Red Meat (beef, lamb/mutton, goat)',
      'Pork',
      'Fish & Seafood',
      'Eggs',
      'Dairy (milk, cheese, yogurt)',
    ],
    multiSelect: true,
    note: 'Select all that apply',
  },
  {
    text: 'How much water do you drink daily?',
    options: ['Less than 4 glasses', '4-6 glasses', '6-8 glasses', '8+ glasses'],
    feedback: {
      'Less than 4 glasses':
        'Hydration directly affects hair elasticity and scalp health',
    },
  },
  {
    text: 'How would you rate your stress level?',
    options: ['Low', 'Moderate', 'High', 'Very high'],
    feedback: {
      'High': '💡 Stress is a major trigger for hair shedding — nutrition can help buffer this',
      'Very high':
        '💡 Stress is a major trigger for hair shedding — nutrition can help buffer this',
    },
  },
  {
    text: 'How many hours of sleep do you get?',
    options: ['Less than 5 hours', '5-6 hours', '7-8 hours', '8+ hours'],
    feedback: {
      'Less than 5 hours':
        '💡 Sleep is when your body repairs hair follicles — this matters more than you think',
    },
  },
  {
    text: 'Do you exercise regularly?',
    options: ['Never', '1-2 times per week', '3-4 times per week', 'Daily'],
    feedback: {
      'Never': '💡 Exercise boosts blood flow to your scalp — even a 15-minute walk helps',
      '1-2 times per week': '💪 Good start — physical activity improves nutrient delivery to hair follicles',
      '3-4 times per week': '💪 Great — your circulation is helping your hair get the nutrients it needs',
      'Daily': '💪 Excellent — strong circulation means better nutrient delivery to your follicles',
    },
  },
  {
    text: 'Any food allergies?',
    options: ['None', 'Nuts', 'Dairy', 'Gluten', 'Seafood', 'Soy'],
    multiSelect: true,
    note: 'Select all that apply',
    feedback: {
      'None': "👍 No restrictions — we have the full menu to work with",
      'Nuts': "Got it — we'll keep these out of your plan. Always double-check ingredient labels.",
      'Dairy': "Got it — we'll keep these out of your plan. Always double-check ingredient labels.",
      'Gluten': "Got it — we'll keep these out of your plan. Always double-check ingredient labels.",
      'Seafood': "Got it — we'll keep these out of your plan. Always double-check ingredient labels.",
      'Soy': "Got it — we'll keep these out of your plan. Always double-check ingredient labels.",
    },
  },
  {
    text: 'Are you on any medications that may affect hair?',
    options: [
      'None',
      'Birth control',
      'Thyroid medication',
      'Blood pressure medication',
      'Yes, other medication',
    ],
    feedback: {
      'Birth control': "⚕️ Please consult your doctor before making dietary changes while on medication",
      'Thyroid medication': "⚕️ Please consult your doctor before making dietary changes while on medication",
      'Blood pressure medication': "⚕️ Please consult your doctor before making dietary changes while on medication",
      'Yes, other medication': "⚕️ Please consult your doctor before making dietary changes while on medication",
    },
  },
  {
    text: "What's your cuisine preference?",
    options: ['No preference', 'Indian', 'Mediterranean', 'Asian', 'Western', 'African'],
    feedback: {
      'No preference': "🌍 We'll mix foods from all cuisines for maximum variety",
      'Indian': "🍛 Indian cuisine is rich in lentils, spinach, and spices — great for hair nutrients",
      'Mediterranean': "🫒 Mediterranean diet is packed with omega-3s and healthy fats",
      'Asian': "🥢 Asian cuisine offers excellent seafood and leafy green options",
      'Western': "🥩 We'll focus on lean proteins, eggs, and nutrient-dense sides",
      'African': "🍲 African cuisine has amazing legume and grain-based nutrition",
    },
  },
  {
    text: "What's your cooking skill level?",
    options: [
      'Minimal — keep it simple',
      'Moderate — I can follow recipes',
      'Advanced — I enjoy cooking',
    ],
    feedback: {
      'Minimal — keep it simple': "👌 No worries — your recommendations will be quick and simple",
      'Moderate — I can follow recipes': "👍 We'll include easy recipes with your daily nudges",
      'Advanced — I enjoy cooking': "We'll suggest creative ways to maximize hair nutrients in your meals",
    },
  },
  {
    text: 'How committed are you to changing your eating habits?',
    options: [
      "I'll try it for a few weeks",
      "I'm in for 3-6 months",
      "This is a lifestyle change — I'm all in",
    ],
    feedback: {
      "I'm in for 3-6 months": "💪 That's the sweet spot — real results start showing around week 8-12",
      "This is a lifestyle change — I'm all in": "That's the mindset that gets lasting results",
    },
  },
];

const ANSWER_KEYS: (keyof QuizAnswers)[] = [
  'firstName',
  'gender',
  'ageRange',
  'hairConcern',
  'lossPattern',
  'dietType',
  'animalFoods',
  'waterIntake',
  'stressLevel',
  'sleepHours',
  'exercise',
  'allergies',
  'medications',
  'cuisinePreference',
  'cookingSkill',
  'commitment',
];

// ─── Main Component ───────────────────────────────────────────────────────────

type Phase = 'intro' | 'quiz' | 'completion';

export default function QuizScreen() {
  const { saveAnswers, setQuizCompleted } = useQuiz();

  // ── Core state
  const [phase, setPhase] = useState<Phase>('intro');
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [localAnswers, setLocalAnswers] = useState<QuizAnswers>({});

  // ── Selection state
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]); // Q10 multi

  // ── UI state
  const [showOverlay, setShowOverlay] = useState(false);
  const [completionMsgIdx, setCompletionMsgIdx] = useState(0);

  // ── Animations
  const slideAnim = useRef(new Animated.Value(0)).current;
  const feedbackAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1 / TOTAL_QUESTIONS)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const subtitleFadeAnim = useRef(new Animated.Value(1)).current;
  const introIconAnim = useRef(new Animated.Value(1)).current;
  const introBtnScale = useRef(new Animated.Value(1)).current;

  // ── Refs
  const goingBackRef = useRef(false);
  const completionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const msgCycleRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ─ Initialize selections + slide animation when question changes
  useEffect(() => {
    const q = QUESTIONS[currentQuestion];
    let existingAnswer: string | null = null;

    if (q.multiSelect) {
      const key = ANSWER_KEYS[currentQuestion];
      const saved = localAnswers[key];
      setSelectedOptions(Array.isArray(saved) ? (saved as string[]) : []);
    } else {
      const key = ANSWER_KEYS[currentQuestion];
      const val = localAnswers[key];
      existingAnswer = typeof val === 'string' ? val : null;
      setSelectedOption(existingAnswer);
    }

    // Restore feedback immediately if answer already has feedback
    let hasSavedFeedback = false;
    if (q.multiSelect) {
      const key = ANSWER_KEYS[currentQuestion];
      const savedArr = Array.isArray(localAnswers[key]) ? (localAnswers[key] as string[]) : [];
      hasSavedFeedback = savedArr.length > 0 && !!q.feedback;
    } else {
      hasSavedFeedback = !!(existingAnswer && q.feedback?.[existingAnswer]);
    }
    feedbackAnim.setValue(hasSavedFeedback ? 1 : 0);

    // Animate progress bar
    Animated.timing(progressAnim, {
      toValue: (currentQuestion + 1) / TOTAL_QUESTIONS,
      duration: 300,
      useNativeDriver: false,
    }).start();

    // Slide question in
    const startX = goingBackRef.current ? -SCREEN_WIDTH : SCREEN_WIDTH;
    slideAnim.setValue(startX);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 280,
      useNativeDriver: true,
    }).start();

    goingBackRef.current = false;
  }, [currentQuestion]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─ Block Android back during generation
  useEffect(() => {
    if (phase !== 'completion') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [phase]);

  // ─ Completion phase animations + timer
  useEffect(() => {
    if (phase !== 'completion') return;

    // Pulsing emoji
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.0, duration: 700, useNativeDriver: true }),
      ])
    ).start();

    // Cycle subtitle messages with fade
    let idx = 0;
    msgCycleRef.current = setInterval(() => {
      Animated.timing(subtitleFadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        idx = (idx + 1) % COMPLETION_MESSAGES.length;
        setCompletionMsgIdx(idx);
        Animated.timing(subtitleFadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      });
    }, 2000);

    // Navigate to plan results after 4 seconds
    completionTimerRef.current = setTimeout(() => {
      if (msgCycleRef.current) clearInterval(msgCycleRef.current);
      router.replace('/notification-preferences?from=quiz');
    }, 4000);

    return () => {
      if (msgCycleRef.current) clearInterval(msgCycleRef.current);
      if (completionTimerRef.current) clearTimeout(completionTimerRef.current);
    };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─ Intro icon pulse
  useEffect(() => {
    if (phase !== 'intro') return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(introIconAnim, { toValue: 1.05, duration: 2000, useNativeDriver: true }),
        Animated.timing(introIconAnim, { toValue: 1.0, duration: 2000, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─ Derived values
  const currentQ = QUESTIONS[currentQuestion];
  const isMultiSelect = currentQ.multiSelect === true;
  const isTextInputQ = currentQ.isTextInput === true;

  const currentFeedback: string | null = (() => {
    if (!currentQ.feedback) return null;
    if (isMultiSelect) {
      if (selectedOptions.length === 0) return null;
      // "None" has its own message; all allergy options share the same message
      const key = selectedOptions.includes('None') ? 'None' : selectedOptions[0];
      return currentQ.feedback[key] ?? null;
    }
    if (!selectedOption) return null;
    return currentQ.feedback[selectedOption] ?? null;
  })();

  const isNextEnabled = isMultiSelect
    ? selectedOptions.length > 0
    : isTextInputQ
      ? (selectedOption ?? '').trim().length > 0
      : selectedOption !== null;

  // ─ Handlers
  const animateFeedbackIn = useCallback(() => {
    feedbackAnim.setValue(0);
    Animated.timing(feedbackAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [feedbackAnim]);

  const handleSelectSingle = (option: string) => {
    setSelectedOption(option);
    const hasFeedback = !!(currentQ.feedback?.[option]);
    if (hasFeedback) {
      animateFeedbackIn();
    } else {
      feedbackAnim.setValue(0);
    }
  };

  const handleSelectMulti = (option: string) => {
    setSelectedOptions(prev => {
      if (option === 'None') return ['None'];
      const withoutNone = prev.filter(o => o !== 'None');
      return prev.includes(option)
        ? withoutNone.filter(o => o !== option)
        : [...withoutNone, option];
    });
    animateFeedbackIn();
  };

  // Build updated answers object without mutating state yet
  const buildUpdatedAnswers = (overrideCommitment?: string): QuizAnswers => {
    const key = ANSWER_KEYS[currentQuestion];
    if (isMultiSelect) {
      return { ...localAnswers, [key]: selectedOptions };
    }
    return { ...localAnswers, [key]: overrideCommitment ?? selectedOption ?? undefined };
  };

  const showExitConfirm = () => {
    Alert.alert(
      'Exit Quiz',
      'Are you sure? Your progress will be lost.',
      [
        { text: 'Keep going', style: 'cancel' },
        { text: 'Exit', style: 'destructive', onPress: () => router.replace('/(tabs)') },
      ]
    );
  };

  const handleBack = () => {
    if (currentQuestion === 0) {
      setPhase('intro');
      return;
    }
    // Q7 (waterIntake) when animalFoods was skipped — step back to Q5 (dietType)
    if (currentQuestion === 7 && SKIP_ANIMAL_FOODS_DIETS.has(localAnswers.dietType ?? '')) {
      goingBackRef.current = true;
      setCurrentQuestion(5);
      return;
    }
    goingBackRef.current = true;
    setCurrentQuestion(q => q - 1);
  };

  const handleNext = () => {
    // Last question: show commitment overlay before saving
    if (currentQuestion === 15 && selectedOption === "I'll try it for a few weeks") {
      setShowOverlay(true);
      return;
    }

    const updated = buildUpdatedAnswers();
    setLocalAnswers(updated);

    // Skip animalFoods question (Q6) for diet types that don't include animal foods
    if (currentQuestion === 5 && SKIP_ANIMAL_FOODS_DIETS.has(updated.dietType ?? '')) {
      goingBackRef.current = false;
      setCurrentQuestion(7);
      return;
    }
    // After last question → Completion
    if (currentQuestion === 15) {
      saveAnswers(updated);
      AsyncStorage.setItem('quizAnswers', JSON.stringify(updated));
      AsyncStorage.setItem('user_first_name', updated.firstName ?? '');
      AsyncStorage.removeItem('notifications_scheduled');
      setQuizCompleted(true);
      setPhase('completion');
      return;
    }
    goingBackRef.current = false;
    setCurrentQuestion(q => q + 1);
  };

  const handleOverlayAccept = () => {
    setShowOverlay(false);
    const updated = { ...localAnswers, commitment: "I'm in for 3-6 months" };
    setLocalAnswers(updated);
    saveAnswers(updated);
    AsyncStorage.setItem('quizAnswers', JSON.stringify(updated));
    AsyncStorage.setItem('user_first_name', updated.firstName ?? '');
    AsyncStorage.removeItem('notifications_scheduled');
    setQuizCompleted(true);
    setPhase('completion');
  };

  const handleOverlayContinue = () => {
    setShowOverlay(false);
    const updated = { ...localAnswers, commitment: "I'll try it for a few weeks" };
    setLocalAnswers(updated);
    saveAnswers(updated);
    AsyncStorage.setItem('quizAnswers', JSON.stringify(updated));
    AsyncStorage.setItem('user_first_name', updated.firstName ?? '');
    AsyncStorage.removeItem('notifications_scheduled');
    setQuizCompleted(true);
    setPhase('completion');
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Render helpers
  // ─────────────────────────────────────────────────────────────────────────

  const renderIntro = () => (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 24, paddingBottom: 8, gap: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={{ alignItems: 'center', gap: 16, paddingTop: 16 }}>
          <Text style={{ fontSize: 80, textAlign: 'center', marginBottom: 16 }}>🌿</Text>
          <Text style={{
            fontFamily: 'Montserrat_800ExtraBold',
            fontSize: 28,
            color: '#d4c5a9',
            textAlign: 'center',
            lineHeight: 36,
          }}>
            Find Your Hair Nutrition Plan
          </Text>
          <Text style={{
            fontSize: 15,
            color: '#8a8578',
            textAlign: 'center',
            lineHeight: 24,
            fontFamily: 'DMSans_400Regular',
          }}>
            Answer 15 questions. Get a personalized 7-day meal plan built for your hair type, concern, and diet.
          </Text>
        </View>

        {/* Feature cards */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            { emoji: '⏱', value: '5 min', label: 'Quick scan' },
            { emoji: '🎯', value: '15 Qs', label: 'Personalized' },
            { emoji: '🥗', value: '7-day', label: 'Meal plan' },
          ].map((card) => (
            <View key={card.value} style={{
              flex: 1,
              backgroundColor: '#141414',
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#2a2a2a',
              padding: 14,
              alignItems: 'center',
              gap: 4,
            }}>
              <Text style={{ fontSize: 22 }}>{card.emoji}</Text>
              <Text style={{ fontSize: 14, color: '#c87941', fontFamily: 'DMSans_700Bold' }}>
                {card.value}
              </Text>
              <Text style={{ fontSize: 11, color: '#5a5549', fontFamily: 'DMSans_400Regular' }}>
                {card.label}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Bottom CTA — fixed */}
      <View style={{ paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8, gap: 8 }}>
        <Animated.View style={{ transform: [{ scale: introBtnScale }] }}>
          <TouchableOpacity
            onPressIn={() =>
              Animated.spring(introBtnScale, { toValue: 0.97, useNativeDriver: true }).start()
            }
            onPressOut={() =>
              Animated.spring(introBtnScale, { toValue: 1, useNativeDriver: true }).start()
            }
            onPress={() => setPhase('quiz')}
            style={{
              backgroundColor: '#c87941',
              borderRadius: 999,
              paddingVertical: 18,
              alignItems: 'center',
            }}
            activeOpacity={1}
          >
            <Text style={{
              color: '#0a0a0a',
              fontFamily: 'Montserrat_800ExtraBold',
              fontSize: 17,
            }}>
              Build My Hair Plan →
            </Text>
          </TouchableOpacity>
        </Animated.View>
        <Text style={{ fontSize: 12, color: '#5a5549', textAlign: 'center', fontFamily: 'DMSans_400Regular' }}>
          Free to start · No credit card needed
        </Text>
        <Text style={{ fontSize: 11, color: '#3a3530', textAlign: 'center', fontFamily: 'DMSans_400Regular' }}>
          This quiz collects information to personalize your nutrition plan. Not medical advice.
        </Text>
      </View>
    </View>
  );

  const renderQuiz = () => (
    <>
      {/* ── Header ── */}
      <View style={styles.quizHeader}>
        <TouchableOpacity
          onPress={handleBack}
          style={styles.headerBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={{ fontSize: 24, color: '#c87941', lineHeight: 30 }}>‹</Text>
        </TouchableOpacity>

        <View style={styles.progressWrapper}>
          <Text style={styles.questionCounter}>
            Question {currentQuestion + 1} of 15
          </Text>
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
        </View>

        <TouchableOpacity
          onPress={showExitConfirm}
          style={styles.headerBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={22} color="#8a8578" />
        </TouchableOpacity>
      </View>

      {/* ── Animated question area ── */}
      <Animated.View
        style={[styles.questionArea, { transform: [{ translateX: slideAnim }] }]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.questionScrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.questionText}>{currentQ.text}</Text>

          {currentQ.note && (
            <Text style={styles.questionNote}>{currentQ.note}</Text>
          )}

          {isTextInputQ ? (
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <TextInput
                style={styles.nameInput}
                placeholder="Enter your first name"
                placeholderTextColor="#8a8578"
                value={selectedOption ?? ''}
                onChangeText={text => setSelectedOption(text)}
                autoFocus
                autoCapitalize="words"
                returnKeyType="next"
                onSubmitEditing={() => isNextEnabled && handleNext()}
              />
            </KeyboardAvoidingView>
          ) : (
            <View style={styles.optionsContainer}>
              {currentQ.options.map(option => {
                const isSelected = isMultiSelect
                  ? selectedOptions.includes(option)
                  : selectedOption === option;
                return (
                  <TouchableOpacity
                    key={option}
                    style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                    onPress={() =>
                      isMultiSelect ? handleSelectMulti(option) : handleSelectSingle(option)
                    }
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                      {option}
                    </Text>
                    {isSelected && (
                      <View style={styles.optionCheckCircle}>
                        <Ionicons name="checkmark" size={14} color="#c87941" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {currentFeedback && (
            <Animated.Text style={[styles.feedbackText, { opacity: feedbackAnim }]}>
              {currentFeedback}
            </Animated.Text>
          )}
        </ScrollView>
      </Animated.View>

      {/* ── Next button ── */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.nextBtn, !isNextEnabled && styles.nextBtnDisabled]}
          onPress={handleNext}
          disabled={!isNextEnabled}
          activeOpacity={0.8}
        >
          <Text style={styles.nextBtnText}>Next</Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderCompletion = () => (
    <View style={styles.completionContainer}>
      <Animated.Text
        style={[styles.completionEmoji, { transform: [{ scale: pulseAnim }] }]}
      >
        🌿
      </Animated.Text>
      <Text style={styles.completionTitle}>Generating Your Plan...</Text>
      <Animated.Text
        style={[styles.completionSubtitle, { opacity: subtitleFadeAnim }]}
      >
        {COMPLETION_MESSAGES[completionMsgIdx]}
      </Animated.Text>
      <ActivityIndicator size="large" color="#c87941" style={styles.loader} />
    </View>
  );

  const renderOverlay = () => (
    <Modal visible={showOverlay} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlayBg}>
        <View style={styles.overlayCard}>
          <Text style={styles.overlayEmoji}>🕐</Text>
          <Text style={styles.overlayTitle}>Just so you know...</Text>
          <Text style={styles.overlayBody}>
            Hair grows about 1cm per month. Nutritional changes typically take 8–12 weeks to
            show visible results. The longer you stay consistent, the better your results.
          </Text>
          <TouchableOpacity
            style={styles.overlayAcceptBtn}
            onPress={handleOverlayAccept}
            activeOpacity={0.8}
          >
            <Text style={styles.overlayAcceptBtnText}>I'll give it 3 months</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.overlayContinueBtn}
            onPress={handleOverlayContinue}
            activeOpacity={0.7}
          >
            <Text style={styles.overlayContinueText}>Continue anyway</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // ─────────────────────────────────────────────────────────────────────────
  // Main render
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      {phase === 'intro' && renderIntro()}
      {phase === 'quiz' && renderQuiz()}
      {phase === 'completion' && renderCompletion()}
      {renderOverlay()}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },

  // ── Quiz header
  quizHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 12,
  },
  headerBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressWrapper: {
    flex: 1,
    gap: 6,
  },
  progressTrack: {
    height: 4,
    backgroundColor: '#1c1c1c',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    backgroundColor: '#c87941',
    borderRadius: 2,
  },
  questionCounter: {
    fontSize: 12,
    color: '#5a5549',
    textAlign: 'right',
    marginBottom: 4,
  },

  // ── Question area
  questionArea: {
    flex: 1,
  },
  questionScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 20,
  },
  questionText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#e8e4de',
    lineHeight: 30,
    letterSpacing: 0.2,
  },
  questionNote: {
    fontSize: 12,
    color: '#8a8578',
    marginTop: -8,
  },
  optionsContainer: {
    gap: 10,
  },
  optionCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionCardSelected: {
    borderColor: '#c87941',
    backgroundColor: 'rgba(200, 121, 65, 0.08)',
  },
  optionText: {
    fontSize: 15,
    color: '#e8e4de',
    flex: 1,
    lineHeight: 22,
  },
  optionTextSelected: {
    color: '#e8e4de',
  },
  optionCheckCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#c87941',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  nameInput: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#e8e4de',
  },
  feedbackText: {
    fontSize: 13,
    color: '#e09a5f',
    fontStyle: 'italic',
    lineHeight: 20,
    paddingHorizontal: 4,
  },

  // ── Bottom bar
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  nextBtn: {
    height: 50,
    backgroundColor: '#c87941',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtnDisabled: {
    opacity: 0.4,
  },
  nextBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0a0a0a',
    letterSpacing: 0.5,
  },

  // ── Completion
  completionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    paddingHorizontal: 32,
  },
  completionEmoji: {
    fontSize: 72,
  },
  completionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#c87941',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  completionSubtitle: {
    fontSize: 15,
    color: '#8a8578',
    textAlign: 'center',
    lineHeight: 22,
  },
  loader: {
    marginTop: 8,
  },

  // ── Q14 overlay
  overlayBg: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  overlayCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 16,
    padding: 24,
    maxWidth: 320,
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  overlayEmoji: {
    fontSize: 36,
  },
  overlayTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#e8e4de',
    textAlign: 'center',
  },
  overlayBody: {
    fontSize: 14,
    color: '#8a8578',
    lineHeight: 22,
    textAlign: 'center',
  },
  overlayAcceptBtn: {
    width: '100%',
    height: 50,
    backgroundColor: '#c87941',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  overlayAcceptBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0a0a0a',
  },
  overlayContinueBtn: {
    paddingVertical: 8,
  },
  overlayContinueText: {
    fontSize: 14,
    color: '#8a8578',
  },
});
