import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QuizProvider } from './context/QuizContext';
import { PurchaseProvider } from './context/PurchaseContext';
import { requestNotificationPermission, scheduleDailyNotification, scheduleWeeklyGroceryNotification, scheduleWinbackNotification, sendTestNotification } from '../lib/notifications';
import { useFonts, Montserrat_800ExtraBold, Montserrat_700Bold } from '@expo-google-fonts/montserrat';
import { Raleway_300Light, Raleway_700Bold } from '@expo-google-fonts/raleway';
import { PlayfairDisplay_700Bold, PlayfairDisplay_900Black } from '@expo-google-fonts/playfair-display';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Montserrat_800ExtraBold,
    Montserrat_700Bold,
    Raleway_300Light,
    Raleway_700Bold,
    PlayfairDisplay_700Bold,
    PlayfairDisplay_900Black,
  });

  useEffect(() => {
    (async () => {
      const firstName = await AsyncStorage.getItem('user_first_name');

      // ── Daily notifications ──────────────────────────────────────────────
      try {
        const alreadyScheduled = await AsyncStorage.getItem('notifications_scheduled');
        const quizAnswersRaw = await AsyncStorage.getItem('quizAnswers');

        console.log('[Notifications] notifications_scheduled:', alreadyScheduled);
        console.log('[Notifications] user_first_name:', firstName);
        console.log('[Notifications] quizAnswers:', quizAnswersRaw);

        if (alreadyScheduled) {
          console.log('[Notifications] Daily — skipping, already scheduled');
        } else if (!firstName || !quizAnswersRaw) {
          console.log('[Notifications] Daily — skipping, missing firstName or quizAnswers');
        } else {
          const quizAnswers = JSON.parse(quizAnswersRaw);
          const dietType = quizAnswers.dietType;
          console.log('[Notifications] dietType:', dietType);

          const granted = await requestNotificationPermission();
          console.log('[Notifications] permission granted:', granted);

          if (granted) {
            await scheduleDailyNotification(firstName, dietType);
            await AsyncStorage.setItem('notifications_scheduled', 'true');
            console.log('[Notifications] Daily notifications scheduled');

            if (__DEV__) {
              await sendTestNotification(firstName);
              console.log('[Notifications] Test notification queued (fires in 5s)');
            }
          }
        }
      } catch (e) {
        console.log('[Notifications] Daily error:', e);
      }

      // ── Weekly grocery notification (separate flag) ──────────────────────
      try {
        const groceryScheduled = await AsyncStorage.getItem('grocery_notification_scheduled');
        console.log('[Notifications] grocery_notification_scheduled:', groceryScheduled);

        if (!groceryScheduled && firstName) {
          const quizAnswersRaw = await AsyncStorage.getItem('quizAnswers');
          const dietType = quizAnswersRaw ? JSON.parse(quizAnswersRaw).dietType : undefined;
          const granted = await requestNotificationPermission();
          if (granted) {
            await scheduleWeeklyGroceryNotification(firstName, dietType);
            await AsyncStorage.setItem('grocery_notification_scheduled', 'true');
            console.log('[Notifications] Grocery notification scheduled');
          }
        } else {
          console.log('[Notifications] Grocery — skipping:', groceryScheduled ? 'already scheduled' : 'missing firstName');
        }
      } catch (e) {
        console.log('[Notifications] Grocery error:', e);
      }

      // ── Trial winback notification (day 8) ──────────────────────────────
      try {
        const granted = await requestNotificationPermission();
        if (granted) {
          await scheduleWinbackNotification();
        }
      } catch (e) {
        console.log('[Notifications] Winback error:', e);
      }
    })();
  }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <PurchaseProvider>
      <QuizProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="quiz" />
          <Stack.Screen name="plan-results" />
          <Stack.Screen name="grocery-list" />
          <Stack.Screen name="notification-preferences" />
          <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
          <Stack.Screen name="science-proof" />
          <Stack.Screen name="tip-detail" />
          <Stack.Screen name="google-signin" />
        </Stack>
      </QuizProvider>
    </PurchaseProvider>
  );
}
