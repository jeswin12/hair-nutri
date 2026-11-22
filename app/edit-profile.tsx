import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useQuiz } from './context/QuizContext';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const HAIR_CONCERN_OPTIONS = [
  'Thinning / Hair loss',
  'Slow growth',
  'Breakage / Damage',
  'Dandruff / Dry scalp',
  'Overall hair health',
];

const DIET_TYPE_OPTIONS = [
  'Non-Vegetarian (eat everything)',
  'Vegetarian',
  'Vegan',
  'Pescatarian (fish only)',
  'Eggetarian (veg + eggs)',
  'Keto / Low-carb',
];

interface QuizAnswers {
  hairConcern?: string;
  dietType?: string;
  [key: string]: unknown;
}

export default function EditProfileScreen() {
  const router = useRouter();
  const { saveAnswers } = useQuiz();
  const [firstName, setFirstName] = useState('');
  const [hairConcern, setHairConcern] = useState<string | null>(null);
  const [dietType, setDietType] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswers>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem('user_first_name'),
      AsyncStorage.getItem('quizAnswers'),
    ]).then(([nameRaw, answersRaw]) => {
      if (nameRaw) setFirstName(nameRaw);
      if (answersRaw) {
        const parsed: QuizAnswers = JSON.parse(answersRaw);
        setQuizAnswers(parsed);
        if (parsed.hairConcern) setHairConcern(parsed.hairConcern);
        if (parsed.dietType) setDietType(parsed.dietType);
      }
    });
  }, []);

  async function handleSave() {
    if (!firstName.trim()) {
      Alert.alert('Name required', 'Please enter your first name.');
      return;
    }
    setSaving(true);
    const updatedAnswers: QuizAnswers = {
      ...quizAnswers,
      hairConcern: hairConcern ?? quizAnswers.hairConcern,
      dietType: dietType ?? quizAnswers.dietType,
    };
    await Promise.all([
      AsyncStorage.setItem('user_first_name', firstName.trim()),
      AsyncStorage.setItem('quizAnswers', JSON.stringify(updatedAnswers)),
    ]);
    saveAnswers({ ...updatedAnswers, firstName: firstName.trim() });
    setSaving(false);
    Alert.alert(
      'Profile Updated',
      'Your profile has been saved. Would you like to regenerate your hair nutrition plan with your new details?',
      [
        { text: 'Not Now', style: 'cancel', onPress: () => router.back() },
        {
          text: 'Regenerate Plan',
          onPress: () => router.replace('/plan-results'),
        },
      ]
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="chevron-back" size={24} color="#c87941" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <View style={styles.backBtn} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* First Name */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>First Name</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter your first name"
              placeholderTextColor="#5a5549"
              value={firstName}
              onChangeText={setFirstName}
              autoCapitalize="words"
              returnKeyType="done"
            />
          </View>

          {/* Hair Concern */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Main Hair Concern</Text>
            <View style={styles.optionsContainer}>
              {HAIR_CONCERN_OPTIONS.map(option => {
                const selected = hairConcern === option;
                return (
                  <TouchableOpacity
                    key={option}
                    style={[styles.optionCard, selected && styles.optionCardSelected]}
                    onPress={() => setHairConcern(option)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                      {option}
                    </Text>
                    {selected && (
                      <View style={styles.checkCircle}>
                        <Ionicons name="checkmark" size={14} color="#c87941" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Diet Type */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Diet Type</Text>
            <View style={styles.optionsContainer}>
              {DIET_TYPE_OPTIONS.map(option => {
                const selected = dietType === option;
                return (
                  <TouchableOpacity
                    key={option}
                    style={[styles.optionCard, selected && styles.optionCardSelected]}
                    onPress={() => setDietType(option)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                      {option}
                    </Text>
                    {selected && (
                      <View style={styles.checkCircle}>
                        <Ionicons name="checkmark" size={14} color="#c87941" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* Save button */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.8}
          >
            <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Changes'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#e8e4de',
    textAlign: 'center',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 24,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8a8578',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  textInput: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#e8e4de',
  },
  optionsContainer: {
    gap: 8,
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
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#c87941',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
  },
  saveBtn: {
    height: 52,
    backgroundColor: '#c87941',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0a0a0a',
    letterSpacing: 0.3,
  },
});
