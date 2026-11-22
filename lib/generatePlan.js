import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import { supabase } from './supabase';

export const NUTRITION_PLAN_KEY = 'nutritionPlan';

export async function generateNutritionPlan(quizAnswers) {
  console.log('[generateNutritionPlan] Starting plan generation', { quizAnswers });
  const deviceId = Device.osBuildId ?? 'unknown-device';

  console.log('[generateNutritionPlan] Making API call to Anthropic');
  let response;
  try {
    response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.EXPO_PUBLIC_ANTHROPIC_KEY,
      'anthropic-dangerous-direct-browser-access': 'true',
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2500,
      messages: [
        {
          role: 'user',
          content: (() => {
            const dietType = quizAnswers.dietType || 'Omnivore';
            const hairConcern = quizAnswers.hairConcern || quizAnswers.hairType || 'general hair health';
            const cookingSkill = quizAnswers.cookingSkill || 'Moderate';
            const cuisine = quizAnswers.cuisinePreference || 'No preference';
            const allergies = quizAnswers.allergies ? quizAnswers.allergies.join(', ') : 'None';
            const firstName = quizAnswers.firstName || 'there';
            const animalFoods = quizAnswers.animalFoods ? quizAnswers.animalFoods.join(', ') : null;

            const dietRules = (() => {
              switch (dietType) {
                case 'Vegan':
                  return 'VEGAN: Exclude ALL animal products without exception — no meat, poultry, fish, seafood, eggs, dairy (milk/cheese/yogurt/butter/ghee), or honey. Every ingredient in every meal must be 100% plant-based.';
                case 'Vegetarian':
                  return 'VEGETARIAN (lacto-vegetarian): Exclude all meat, poultry, fish, seafood AND EGGS entirely — no eggs or egg-based foods (omelette, scrambled egg, mayonnaise, egg noodles, cakes made with egg). Dairy (milk, cheese, paneer, yogurt, curd, ghee, butter) is permitted.';
                case 'Eggetarian (veg + eggs)':
                  return 'EGGETARIAN: Exclude all meat, poultry, fish, and seafood entirely. Eggs are permitted. Dairy (milk, cheese, yogurt, ghee) is permitted. Do not include any fish or animal flesh of any kind.';
                case 'Pescatarian (fish only)':
                  return 'PESCATARIAN: Exclude all meat and poultry (no chicken, beef, lamb, mutton, goat, pork, or any other animal flesh). Fish and seafood are permitted. Eggs and dairy are also permitted.';
                case 'Keto / Low-carb':
                  return 'KETO/LOW-CARB: Keep net carbohydrates under 25g per day across all meals. Exclude all grains (bread, rice, pasta, oats, quinoa), sugar, starchy vegetables (potatoes, corn, peas), and high-sugar fruits. Prioritise healthy fats (avocado, nuts, olive oil, coconut oil), proteins (meat, eggs, fish), and low-carb vegetables (leafy greens, broccoli, zucchini, cauliflower, spinach).';
                default:
                  return 'NON-VEGETARIAN: All animal products are permitted — meat, poultry, fish, seafood, eggs, and dairy.';
              }
            })();

            return `You are a hair nutrition expert and dietitian.

Generate a highly personalized 7-day hair nutrition meal plan for ${firstName}.

CRITICAL REQUIREMENTS — follow these exactly:
1. DIET TYPE: ${dietType}
   Diet rules: ${dietRules}
   Every single meal must strictly follow these rules. No exceptions.
2. MAIN HAIR CONCERN: ${hairConcern} — prioritize nutrients that directly address this concern.
3. COOKING SKILL: ${cookingSkill} — match meal complexity to this level. Simple meals for beginners, more varied for advanced.
4. CUISINE PREFERENCE: ${cuisine} — incorporate these food preferences where possible.
5. ALLERGIES/RESTRICTIONS: ${allergies} — never include these foods.${animalFoods ? `\n6. ANIMAL FOODS: User specifically eats: ${animalFoods}. Only include these animal foods in meals. Do not include any animal foods not listed here.${!animalFoods.includes('Pork') ? ' Do NOT include pork or any pork-derived ingredients in any meal.' : ''}` : ''}

NUTRIENT PRIORITIES based on hair concern:
- Thinning/Hair loss: Prioritize Iron, Zinc, Protein
- Breakage: Prioritize Biotin, Vitamin E, Protein
- Slow growth: Prioritize Vitamin D, Iron, Omega-3
- Dryness: Prioritize Omega-3, Vitamin A, Healthy Fats
- Dandruff/Scalp: Prioritize Zinc, Selenium, Vitamin B6

Return ONLY a valid JSON object with no markdown, no extra text, using this exact structure:
{
  "summary": "EXACTLY 2 short punchy sentences. Sentence 1: Start with an emotional hook about their specific hair concern (${hairConcern}) — make them feel understood. Sentence 2: Tell them exactly what this plan will do for them. Maximum 30 words total. No medical claims. Example format: 'Your hair has been trying to tell you something — it needs more iron and protein. This 7-day plan feeds your follicles exactly what they're missing to stop the shedding.' Keep it personal",
  "topFoods": ["food1", "food2", "food3", "food4", "food5"],
  "weekPlan": [
    {"day": "Monday", "breakfast": "meal", "lunch": "meal", "dinner": "meal", "snack": "snack"},
    ... 7 days total
  ],
  "keyNutrients": [
    {"name": "Nutrient", "reason": "2 sentences why this nutrient helps their specific concern", "foods": ["food1", "food2", "food3", "food4"]},
    ... 3 nutrients total, always include Protein
  ],
  "disclaimer": "This is nutritional information only, not medical advice. Consult your doctor before making any dietary changes."
}`;
          })(),
        },
      ],
    }),
    });
  } catch (fetchErr) {
    console.error('[generateNutritionPlan] Fetch failed:', fetchErr);
    throw fetchErr;
  }

  console.log('[generateNutritionPlan] HTTP status:', response.status, response.statusText);

  let data;
  try {
    data = await response.json();
  } catch (jsonErr) {
    console.error('[generateNutritionPlan] Failed to parse HTTP response as JSON:', jsonErr);
    throw jsonErr;
  }

  console.log('[generateNutritionPlan] Full API response object:', JSON.stringify(data, null, 2));

  if (!response.ok) {
    console.error('[generateNutritionPlan] API error response:', JSON.stringify(data, null, 2));
    throw new Error(`Anthropic API error ${response.status}: ${JSON.stringify(data)}`);
  }

  const rawText = data.content?.[0]?.text;
  console.log('[generateNutritionPlan] Raw content text:\n', rawText);

  const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
  console.log('[generateNutritionPlan] Cleaned string to parse:\n', cleaned);

  let parsedPlan;
  try {
    parsedPlan = JSON.parse(cleaned);
  } catch (e) {
    console.error('[generateNutritionPlan] JSON.parse failed.');
    console.error('  Error:', e.message);
    console.error('  String attempted:\n', cleaned);
    throw new Error(`Failed to parse Claude response as JSON: ${e.message}\n\nRaw: ${cleaned}`);
  }

  await supabase.from('nutrition_plans').insert({ device_id: deviceId, plan: parsedPlan });
  await AsyncStorage.setItem(NUTRITION_PLAN_KEY, JSON.stringify(parsedPlan));
  await AsyncStorage.setItem('planGeneratedDate', new Date().toISOString());

  return parsedPlan;
}
