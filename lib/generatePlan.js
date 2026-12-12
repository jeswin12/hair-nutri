import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import { supabase } from './supabase';
import { callAI } from './ai';

export const NUTRITION_PLAN_KEY = 'nutritionPlan';

export async function generateNutritionPlan(quizAnswers) {
  const deviceId = Device.osBuildId ?? 'unknown-device';
  // Prompt building, allergen safety checks and the Claude call all happen server-side.
  const { plan: parsedPlan, notices } = await callAI('plan', { answers: quizAnswers });
  if (notices?.length) parsedPlan.notices = notices;

  await supabase.from('nutrition_plans').insert({ device_id: deviceId, plan: parsedPlan });
  await AsyncStorage.setItem(NUTRITION_PLAN_KEY, JSON.stringify(parsedPlan));
  await AsyncStorage.setItem('planGeneratedDate', new Date().toISOString());

  return parsedPlan;
}
