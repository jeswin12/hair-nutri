import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { usePurchase } from '../context/PurchaseContext';
import { Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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

async function getFoodsLoggedThisWeek(): Promise<number> {
  const today = new Date();
  const dow = today.getDay();
  const daysSinceMonday = dow === 0 ? 6 : dow - 1;
  let count = 0;
  for (let i = 0; i <= daysSinceMonday; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const val = await AsyncStorage.getItem(`checkin_${toYMD(d)}`);
    if (val === 'true') count++;
  }
  return count;
}

async function getWeeksActive(): Promise<number> {
  const raw = await AsyncStorage.getItem('planGeneratedDate');
  if (!raw) return 0;
  const diffMs = Date.now() - new Date(raw).getTime();
  return Math.max(0, Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000)));
}

const HAIR_PROFILE_ROWS = [
  { label: 'Hair Type' },
  { label: 'Main Concern' },
  { label: 'Diet Type' },
] as const;

interface QuizAnswers {
  lossPattern?: string;
  hairConcern?: string;
  dietType?: string;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { isPremium } = usePurchase();
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswers>({});
  const [firstName, setFirstName] = useState('');
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [streak, setStreak] = useState(0);
  const [foodsLogged, setFoodsLogged] = useState(0);
  const [weeksActive, setWeeksActive] = useState(0);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem('quizAnswers'),
      AsyncStorage.getItem('user_first_name'),
      calculateStreak(),
      getFoodsLoggedThisWeek(),
      getWeeksActive(),
    ]).then(([answersRaw, nameRaw, s, foods, weeks]) => {
      if (answersRaw) {
        setQuizAnswers(JSON.parse(answersRaw));
        setQuizCompleted(true);
      }
      if (nameRaw) setFirstName(nameRaw);
      setStreak(s);
      setFoodsLogged(foods);
      setWeeksActive(weeks);
    });
  }, []);

  function handleRetakeQuiz() {
    Alert.alert(
      'Retake Quiz',
      'This will replace your current plan. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          onPress: async () => {
            await AsyncStorage.multiRemove(['nutritionPlan', 'planGeneratedDate', 'quizAnswers']);
            router.push('/quiz');
          },
        },
      ]
    );
  }

  function handleResetApp() {
    Alert.alert(
      'Reset App Data',
      "This will clear your quiz answers and nutrition plan. You'll need to retake the quiz. Continue?",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            console.log('[Reset] Starting reset, clearing keys');
            await AsyncStorage.multiRemove([
              'quizAnswers',
              'nutritionPlan',
              'planGeneratedDate',
              'user_first_name',
              'notifications_scheduled',
              'grocery_list_reset_date',
              'grocery_checked_items',
            ]);
            const allKeys = await AsyncStorage.getAllKeys();
            console.log('[Reset] Remaining keys after clear:', allKeys);
            const plan = await AsyncStorage.getItem('nutritionPlan');
            const quiz = await AsyncStorage.getItem('quizAnswers');
            console.log('[Reset] nutritionPlan:', plan);
            console.log('[Reset] quizAnswers:', quiz);
            await new Promise(resolve => setTimeout(resolve, 500));
            router.replace('/');
          },
        },
      ]
    );
  }

  const hairProfileValues: Record<string, string | undefined> = {
    'Hair Type': quizAnswers.lossPattern,
    'Main Concern': quizAnswers.hairConcern,
    'Diet Type': quizAnswers.dietType,
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.screenTitle}>Profile</Text>

        {/* Avatar card */}
        <View style={styles.avatarCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitial}>
              {(firstName || 'M').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{quizCompleted ? (firstName || 'Member') : 'Guest User'}</Text>
            <Text style={[styles.userSubtitle, quizCompleted && { color: isPremium ? '#c87941' : '#8a8578' }]}>
              {quizCompleted ? (isPremium ? 'Pro Member ⭐' : 'Free Member') : 'Set up your hair profile'}
            </Text>
          </View>
        </View>

        {/* Hair Profile card */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🧬 Your Hair Profile</Text>
          <View style={styles.profileCard}>
            {HAIR_PROFILE_ROWS.map((row, i) => (
              <View
                key={row.label}
                style={[
                  styles.profileRow,
                  i < HAIR_PROFILE_ROWS.length - 1 && styles.profileRowBorder,
                ]}
              >
                <Text style={styles.profileRowLabel}>{row.label}</Text>
                <Text style={[styles.profileRowValue, hairProfileValues[row.label] && styles.profileRowValueSet]}>
                  {hairProfileValues[row.label] ?? '—'}
                </Text>
              </View>
            ))}
          </View>
          {!quizCompleted && <Text style={styles.profileHint}>Finish the quiz to unlock your profile</Text>}
        </View>

        {/* Stats card */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 Your Stats</Text>
          <View style={styles.statsCard}>
            {[
              { value: String(streak), label: 'Day Streak' },
              { value: `${foodsLogged}/7`, label: 'Foods Logged' },
              { value: String(weeksActive), label: 'Weeks Active' },
            ].map((stat, i) => (
              <View
                key={stat.label}
                style={[styles.statItem, i < 2 && styles.statDivider]}
              >
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Notification Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚙️ Notification Settings</Text>
          <TouchableOpacity
            style={styles.notifRow}
            activeOpacity={0.7}
            onPress={() => router.push('/notification-preferences')}
          >
            <Text style={styles.notifRowLabel}>Manage Notification Times →</Text>
          </TouchableOpacity>
        </View>

        {/* Progress Photos */}
        <View style={styles.comingSoonCard}>
          <View style={styles.comingSoonHeader}>
            <Text style={styles.comingSoonEmoji}>📸</Text>
            <View style={styles.comingSoonBadge}>
              <Text style={styles.comingSoonBadgeText}>COMING SOON</Text>
            </View>
          </View>
          <Text style={styles.comingSoonTitle}>Hair Progress Photos</Text>
          <Text style={styles.comingSoonSubtitle}>
            Track your hair journey with monthly photos. Coming soon.
          </Text>
        </View>

        {/* Settings menu */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚙️ Settings</Text>
          <View style={styles.menuGroup}>
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => router.push('/edit-profile')}
            >
              <Text style={styles.menuEmoji}>✏️</Text>
              <Text style={styles.menuLabel}>Edit Profile</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => Linking.openURL('https://jeswin12.github.io/hairnutri-privacy/')}
            >
              <Text style={styles.menuEmoji}>🔒</Text>
              <Text style={styles.menuLabel}>Privacy Policy</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => Linking.openURL('mailto:hairnutri.support@gmail.com')}
            >
              <Text style={styles.menuEmoji}>💬</Text>
              <Text style={styles.menuLabel}>Contact Support</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={handleRetakeQuiz}
            >
              <Text style={styles.menuEmoji}>🔄</Text>
              <Text style={styles.menuLabel}>Retake Quiz / Update My Plan</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={handleResetApp}
            >
              <Text style={styles.menuEmoji}>🗑️</Text>
              <Text style={[styles.menuLabel, styles.menuLabelDestructive]}>Reset App Data</Text>
              <Text style={styles.menuArrow}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.version}>Hair Nutri · v1.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 16,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#e8e4de',
    letterSpacing: 0.2,
  },

  // Avatar
  avatarCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(200,121,65,0.15)',
    borderWidth: 1.5,
    borderColor: '#c87941',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 22,
    color: '#c87941',
  },
  userInfo: {
    flex: 1,
    gap: 4,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#e8e4de',
  },
  userSubtitle: {
    fontSize: 13,
    color: '#8a8578',
  },

  // Section wrapper
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#e8e4de',
  },

  // Hair Profile card
  profileCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    overflow: 'hidden',
  },
  profileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  profileRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  profileRowLabel: {
    fontSize: 14,
    color: '#8a8578',
  },
  profileRowValue: {
    fontSize: 14,
    color: '#5a5549',
  },
  profileRowValueSet: {
    color: '#e8e4de',
  },
  profileHint: {
    fontSize: 11,
    color: '#5a5549',
    textAlign: 'center',
  },

  // Stats card
  statsCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statDivider: {
    borderRightWidth: 1,
    borderRightColor: '#2a2a2a',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#c87941',
    letterSpacing: 0.5,
  },
  statLabel: {
    fontSize: 11,
    color: '#8a8578',
    textAlign: 'center',
    lineHeight: 15,
  },

  // Notification settings row
  notifRow: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  notifRowLabel: {
    fontSize: 15,
    color: '#c87941',
    fontWeight: '600',
  },

  // Coming soon card
  comingSoonCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  comingSoonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  comingSoonEmoji: {
    fontSize: 24,
  },
  comingSoonBadge: {
    backgroundColor: 'rgba(196, 163, 74, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(196, 163, 74, 0.3)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  comingSoonBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#c4a34a',
    letterSpacing: 1,
  },
  comingSoonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e8e4de',
    fontFamily: 'PlayfairDisplay_600SemiBold',
  },
  comingSoonSubtitle: {
    fontSize: 13,
    color: '#8a8578',
    lineHeight: 19,
  },

  // Menu
  menuGroup: {
    gap: 8,
  },
  menuItem: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  menuEmoji: {
    fontSize: 22,
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    color: '#e8e4de',
    fontWeight: '500',
  },
  menuLabelDestructive: {
    color: '#e05c5c',
  },
  menuArrow: {
    fontSize: 24,
    color: '#5a5549',
    fontWeight: '300',
  },

  version: {
    fontSize: 12,
    color: '#5a5549',
    textAlign: 'center',
    marginTop: 8,
  },
});
