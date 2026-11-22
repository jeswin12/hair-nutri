import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Weekday numbers for expo-notifications (1=Sunday, 2=Monday, ..., 7=Saturday)
// Index 0=Monday, 1=Tuesday, ..., 6=Sunday
const WEEKDAY_NUMS = [2, 3, 4, 5, 6, 7, 1];

function msg(template, firstName) {
  return template.replace(/\[firstName\]/g, firstName);
}

const MORNING_MESSAGES = {
  omnivore: [
    'Spinach today [firstName] — 2 cups / 60g in your breakfast. Iron keeps your follicles fed and fights shedding 💪',
    '2 eggs for breakfast — biotin and protein build the keratin your hair is made of 🥚',
    'Salmon today [firstName] — 1 fillet / 150g for lunch. Omega-3s reduce scalp inflammation and add shine 🐟',
    'Half an avocado / 100g today — vitamin E shields your follicles from damage all day 🥑',
    '1 handful / 30g almonds today [firstName] — zinc and vitamin E repair hair tissue while you go about your day',
    'Chicken today — 1 palm / 120g. Quality protein prevents thinning and breakage. Hair is 90% protein 💪',
    '1 medium sweet potato / 130g today [firstName] — beta-carotene keeps your scalp moisturized and healthy 🍠',
  ],
  vegetarian: [
    'Spinach today [firstName] — 2 cups / 60g in your breakfast. Iron keeps your follicles fed and fights shedding 💪',
    '2 eggs for breakfast — biotin and protein build the keratin your hair is made of 🥚',
    'Lentils today [firstName] — 1 cup cooked / 200g for lunch. Plant iron and protein builds stronger strands 🫘',
    'Half an avocado / 100g today — vitamin E shields your follicles from damage all day 🥑',
    '1 handful / 30g almonds today [firstName] — zinc and vitamin E repair hair tissue while you go about your day',
    'Greek yogurt today — 1 cup / 245g. Protein and B5 are essential — hair is 90% keratin protein 💪',
    '1 medium sweet potato / 130g today [firstName] — beta-carotene keeps your scalp moisturized and healthy 🍠',
  ],
  vegan: [
    'Spinach today [firstName] — 2 cups / 60g in your breakfast. Iron keeps your follicles fed and fights shedding 💪',
    '1 handful / 30g almonds today — biotin and zinc build the keratin your hair is made of 🌰',
    'Lentils today [firstName] — 1 cup cooked / 200g for lunch. Plant iron and protein builds stronger strands 🫘',
    'Half an avocado / 100g today — vitamin E shields your follicles from damage all day 🥑',
    '2 tbsp / 20g chia seeds today [firstName] — omega-3s and zinc for hair tissue repair',
    'Firm tofu today — 150g / half a block. Plant protein is critical — hair is 90% keratin 💪',
    '1 medium sweet potato / 130g today [firstName] — beta-carotene keeps your scalp moisturized and healthy 🍠',
  ],
  pescatarian: [
    'Spinach today [firstName] — 2 cups / 60g in your breakfast. Iron keeps your follicles fed and fights shedding 💪',
    '2 eggs for breakfast — biotin and protein build the keratin your hair is made of 🥚',
    'Salmon today [firstName] — 1 fillet / 150g. Your omega-3 advantage reduces scalp inflammation and adds shine 🐟',
    'Half an avocado / 100g today — vitamin E shields your follicles from damage all day 🥑',
    '1 handful / 30g almonds today [firstName] — zinc and vitamin E repair hair tissue while you go about your day',
    'Sardines today [firstName] — 1 can / 90g. Omega-3s and vitamin D for strong follicles 🐟',
    '1 medium sweet potato / 130g today [firstName] — beta-carotene keeps your scalp moisturized and healthy 🍠',
  ],
  keto: [
    '2 eggs for breakfast [firstName] — biotin and protein feed your follicles. Hair is 90% keratin protein 💪',
    'Half an avocado / 100g today — healthy fats and vitamin E protect your scalp and hair 🥑',
    'Salmon today [firstName] — 1 fillet / 150g. Omega-3s reduce scalp inflammation — your keto advantage 🐟',
    '1 handful / 30g almonds today — zinc and vitamin E repair hair tissue without the carbs',
    'Spinach today [firstName] — 2 cups / 60g with your meals. Iron keeps oxygen flowing to your follicles 💪',
    'Walnuts today — 1 handful / 30g. Omega-3s and zinc for overnight follicle repair 🌰',
    '2 eggs again today [firstName] — selenium and biotin work together for stronger strands 🥚',
  ],
};

const EVENING_MESSAGES = {
  omnivore: [
    'Iron check [firstName] — did you get 2 cups / 60g leafy greens today? Spinach or kale at dinner still counts 🥬',
    '1 handful / 30g walnuts tonight — omega-3s work overnight repairing your follicles while you sleep',
    '1 cup / 150g berries after dinner [firstName] — vitamin C helps your body absorb today\'s iron 🫐',
    '2 eggs tonight [firstName] — selenium and protein for overnight follicle repair 🥚',
    'Salmon tonight — 1 fillet / 150g. Omega-3s and protein rebuild your hair while you rest 🐟',
    'Stress less this weekend [firstName]. High cortisol = more shedding. You\'ve got this 🧘',
    'Protein check — did you hit 1 palm / 120g of protein today? Hair is 90% keratin. Early bed too 🌙',
  ],
  vegetarian: [
    'Iron check [firstName] — did you get 1 cup cooked / 200g lentils or 2 cups / 60g spinach today? 🥬',
    '1 handful / 30g walnuts tonight — omega-3s work overnight repairing your follicles while you sleep',
    '1 cup / 150g berries after dinner [firstName] — vitamin C helps absorb today\'s plant iron 🫐',
    '1 cup / 245g Greek yogurt tonight [firstName] — protein and B5 for overnight follicle repair 💪',
    'Paneer or eggs tonight — 100g paneer or 2 eggs. Protein rebuilds your hair while you rest',
    'Stress less this weekend [firstName]. High cortisol = more shedding. You\'ve got this 🧘',
    'Protein check [firstName] — did you hit 1 cup yogurt + 2 eggs today? Hair needs protein every single day 💪',
  ],
  vegan: [
    'Iron check [firstName] — did you get 1 cup / 200g lentils or tofu today? Pair with vitamin C to absorb more 🥬',
    '1 handful / 30g walnuts tonight — omega-3s work overnight repairing your follicles while you sleep',
    '1 cup / 150g berries after dinner [firstName] — vitamin C helps your body absorb today\'s plant iron 🫐',
    '150g firm tofu tonight [firstName] — plant protein for overnight follicle repair. Hair is 90% keratin 💪',
    '1 cup / 180g edamame tonight — complete plant protein rebuilds your hair while you rest',
    'Stress less this weekend [firstName]. High cortisol = more shedding. You\'ve got this 🧘',
    'Protein check [firstName] — did you hit 150g tofu or 1 cup lentils today? Hair needs protein every single day 💪',
  ],
  pescatarian: [
    'Iron check [firstName] — did you get 2 cups / 60g leafy greens today? Spinach at dinner still counts 🥬',
    '1 handful / 30g walnuts tonight — omega-3s work overnight repairing your follicles while you sleep',
    '1 cup / 150g berries after dinner [firstName] — vitamin C helps your body absorb today\'s iron 🫐',
    '1 can / 90g tuna or sardines tonight [firstName] — omega-3s and protein for overnight hair repair 🐟',
    'Salmon tonight [firstName] — 1 fillet / 150g. Your best omega-3 hit of the week. Hair loves it 🐟',
    'Stress less this weekend [firstName]. High cortisol = more shedding. You\'ve got this 🧘',
    'Protein check [firstName] — did you hit 1 fillet fish or 2 eggs today? Hair needs protein every single day 💪',
  ],
  keto: [
    'Healthy fats check [firstName] — did you get half an avocado / 100g today? Avocado at dinner still counts 🥑',
    '1 handful / 30g walnuts tonight — omega-3s work overnight while you sleep 🌰',
    '2 eggs before bed [firstName] — selenium and biotin repair follicles overnight on keto 🥚',
    'Salmon tonight — 1 fillet / 150g. Omega-3s and protein for overnight hair repair 🐟',
    'Spinach with dinner [firstName] — 2 cups / 60g. Iron keeps oxygen flowing to your follicles while you sleep 💪',
    'Stress less this weekend [firstName]. High cortisol = more shedding. You\'ve got this 🧘',
    'Protein check [firstName] — did you hit 2 eggs + 1 fillet today? Hair is 90% keratin protein. Sleep well 🌙',
  ],
};

function normalizeDietType(dietType) {
  if (!dietType) return 'omnivore';
  const lower = dietType.toLowerCase();
  if (lower.includes('vegan')) return 'vegan';
  if (lower.includes('vegetarian')) return 'vegetarian';
  if (lower.includes('pescatarian')) return 'pescatarian';
  if (lower.includes('keto')) return 'keto';
  return 'omnivore';
}

export async function sendTestNotification(firstName) {
  const name = firstName || 'friend';
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Hey ${name}! 🌿 Test notification`,
      body: 'Your Hair Nutri notifications are working perfectly!',
    },
    trigger: { seconds: 5 },
  });
}

export async function requestNotificationPermission() {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

const GROCERY_FOODS = {
  omnivore: 'Eggs 🥚 · Spinach 🥬 · Salmon 🐟',
  vegetarian: 'Eggs 🥚 · Spinach 🥬 · Greek yogurt 🥛',
  vegan: 'Lentils 🫘 · Spinach 🥬 · Almonds 🌰',
  pescatarian: 'Salmon 🐟 · Spinach 🥬 · Eggs 🥚',
  keto: 'Eggs 🥚 · Avocado 🥑 · Salmon 🐟',
};

export async function scheduleWeeklyGroceryNotification(firstName, dietType) {
  const name = firstName || 'friend';
  const dietKey = normalizeDietType(dietType);
  const foods = GROCERY_FOODS[dietKey];
  console.log('[Notifications] scheduleWeeklyGroceryNotification called', { name, dietKey });

  // Read saved preferences (fall back to defaults)
  const [friHourRaw, friMinuteRaw, satHourRaw, satMinuteRaw, sunHourRaw, sunMinuteRaw] = await Promise.all([
    AsyncStorage.getItem('pref_grocery_fri_hour'),
    AsyncStorage.getItem('pref_grocery_fri_minute'),
    AsyncStorage.getItem('pref_grocery_sat_hour'),
    AsyncStorage.getItem('pref_grocery_sat_minute'),
    AsyncStorage.getItem('pref_grocery_sun_hour'),
    AsyncStorage.getItem('pref_grocery_sun_minute'),
  ]);
  const friHour = friHourRaw !== null ? parseInt(friHourRaw, 10) : 18;
  const friMinute = friMinuteRaw !== null ? parseInt(friMinuteRaw, 10) : 0;
  const satHour = satHourRaw !== null ? parseInt(satHourRaw, 10) : 10;
  const satMinute = satMinuteRaw !== null ? parseInt(satMinuteRaw, 10) : 0;
  const sunHour = sunHourRaw !== null ? parseInt(sunHourRaw, 10) : 9;
  const sunMinute = sunMinuteRaw !== null ? parseInt(sunMinuteRaw, 10) : 0;

  console.log(`[Notifications] Grocery prefs — Fri ${friHour}:${String(friMinute).padStart(2,'0')} | Sat ${satHour}:${String(satMinute).padStart(2,'0')} | Sun ${sunHour}:${String(sunMinute).padStart(2,'0')}`);

  // Friday notification (weekday=6: 1=Sun, 2=Mon, ..., 6=Fri, 7=Sat)
  try {
    const friId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Hey ${name}! 🛒 Plan your hair groceries`,
        body: `Your weekly hair grocery list is ready. Stock up this weekend: ${foods}`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: 6,
        hour: friHour,
        minute: friMinute,
        repeats: true,
      },
    });
    console.log(`[Notifications] ✅ Grocery Fri scheduled — weekday=6 ${friHour}:${String(friMinute).padStart(2,'0')} | id=${friId}`);
  } catch (e) {
    console.error('[Notifications] ❌ Grocery Fri FAILED', e);
  }

  // Saturday notification (weekday=7)
  try {
    const satId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Hey ${name}! 🛒 Hair grocery reminder`,
        body: `Don't forget your hair foods this weekend: ${foods}`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: 7,
        hour: satHour,
        minute: satMinute,
        repeats: true,
      },
    });
    console.log(`[Notifications] ✅ Grocery Sat scheduled — weekday=7 ${satHour}:${String(satMinute).padStart(2,'0')} | id=${satId}`);
  } catch (e) {
    console.error('[Notifications] ❌ Grocery Sat FAILED', e);
  }

  // Sunday notification (weekday=1)
  try {
    const sunId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Hey ${name}! 🌿 Last chance for hair groceries`,
        body: `New week starts tomorrow — grab your hair foods today: ${foods}`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: 1,
        hour: sunHour,
        minute: sunMinute,
        repeats: true,
      },
    });
    console.log(`[Notifications] ✅ Grocery Sun scheduled — weekday=1 ${sunHour}:${String(sunMinute).padStart(2,'0')} | id=${sunId}`);
  } catch (e) {
    console.error('[Notifications] ❌ Grocery Sun FAILED', e);
  }
}

export async function scheduleWinbackNotification() {
  // Ensure trial_start_date exists; set to today if missing
  let trialStartDate = await AsyncStorage.getItem('trial_start_date');
  if (!trialStartDate) {
    trialStartDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    await AsyncStorage.setItem('trial_start_date', trialStartDate);
    console.log('[Notifications] Winback — trial_start_date set to', trialStartDate);
  }

  const alreadyScheduled = await AsyncStorage.getItem('winback_scheduled');
  if (alreadyScheduled) {
    console.log('[Notifications] Winback — skipping, already scheduled');
    return;
  }

  // Fire date: 8 days after trial start at 10:00 AM
  const fireDate = new Date(trialStartDate);
  fireDate.setDate(fireDate.getDate() + 8);
  fireDate.setHours(10, 0, 0, 0);

  if (fireDate <= new Date()) {
    console.log('[Notifications] Winback — fire date is in the past, marking done');
    await AsyncStorage.setItem('winback_scheduled', 'true');
    return;
  }

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Don't lose your hair nutrition reminders 🌿",
        body: "Your free trial has ended. Stay consistent — subscribe to keep your daily food nudges, grocery list & weekly summary.",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireDate,
      },
    });
    await AsyncStorage.setItem('winback_scheduled', 'true');
    console.log(`[Notifications] ✅ Winback scheduled — ${fireDate.toISOString()} | id=${id}`);
  } catch (e) {
    console.error('[Notifications] ❌ Winback FAILED', e);
  }
}

export async function scheduleDailyNotification(firstName, dietType) {
  console.log('[Notifications] scheduleDailyNotification called', { firstName, dietType });

  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.removeItem('notifications_scheduled');
  console.log('[Notifications] Cancelled all existing notifications');

  // Read saved time preferences (fall back to defaults)
  const [morningHourRaw, morningMinuteRaw, eveningHourRaw, eveningMinuteRaw] = await Promise.all([
    AsyncStorage.getItem('pref_morning_hour'),
    AsyncStorage.getItem('pref_morning_minute'),
    AsyncStorage.getItem('pref_evening_hour'),
    AsyncStorage.getItem('pref_evening_minute'),
  ]);
  const morningHour = morningHourRaw !== null ? parseInt(morningHourRaw, 10) : 8;
  const morningMinute = morningMinuteRaw !== null ? parseInt(morningMinuteRaw, 10) : 0;
  const eveningHour = eveningHourRaw !== null ? parseInt(eveningHourRaw, 10) : 18;
  const eveningMinute = eveningMinuteRaw !== null ? parseInt(eveningMinuteRaw, 10) : 0;

  console.log(`[Notifications] Time prefs — morning ${morningHour}:${String(morningMinute).padStart(2,'0')} | evening ${eveningHour}:${String(eveningMinute).padStart(2,'0')}`);

  const dietKey = normalizeDietType(dietType);
  const morningMessages = MORNING_MESSAGES[dietKey];
  const eveningMessages = EVENING_MESSAGES[dietKey];
  const name = firstName || 'friend';

  console.log('[Notifications] Diet key:', dietKey, '| Name:', name);
  console.log('[Notifications] Morning messages count:', morningMessages.length, '| Evening messages count:', eveningMessages.length);

  // Read nutrition plan and extract topFoods for personalized notifications
  let topFoods = null;
  try {
    const nutritionPlanRaw = await AsyncStorage.getItem('nutritionPlan');
    if (nutritionPlanRaw) {
      const nutritionPlan = JSON.parse(nutritionPlanRaw);
      if (Array.isArray(nutritionPlan.topFoods) && nutritionPlan.topFoods.length > 0) {
        topFoods = nutritionPlan.topFoods;
      }
    }
  } catch (e) {
    console.warn('[Notifications] Could not read nutritionPlan from AsyncStorage', e);
  }
  console.log('[Notifications] topFoods:', topFoods ? topFoods.join(', ') : 'none — using diet templates');

  let morningCount = 0;
  let middayCount = 0;
  let eveningCount = 0;

  for (let i = 0; i < 7; i++) {
    const weekday = WEEKDAY_NUMS[i];
    const dayName = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i];
    const powerFood1 = topFoods ? topFoods[i % topFoods.length] : null;
    const powerFood2 = topFoods ? topFoods[(i + 1) % topFoods.length] : null;

    // Morning
    try {
      const morningId = await Notifications.scheduleNotificationAsync({
        content: topFoods
          ? {
              title: `Good morning, ${name}! 💧`,
              body: `Today's hair food: ${powerFood1}. Also fill your water bottle — your scalp needs hydration to deliver nutrients to follicles.`,
            }
          : {
              title: `Good morning, ${name}! 💧`,
              body: 'Start your day right — eat a protein-rich breakfast and drink at least 2 litres of water today for healthy hair.',
            },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour: morningHour,
          minute: morningMinute,
          repeats: true,
        },
      });
      morningCount++;
      console.log(`[Notifications] ✅ Morning scheduled — ${dayName} (weekday=${weekday}) ${morningHour}:${String(morningMinute).padStart(2,'0')} | id=${morningId}`);
    } catch (e) {
      console.error(`[Notifications] ❌ Morning FAILED — ${dayName} (weekday=${weekday})`, e);
    }

    // Midday water
    try {
      const middayId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Quick hair tip 💆',
          body: 'Take 2 minutes for a scalp massage today. Circular fingertip motions increase blood flow to hair follicles — proven to boost growth over time.',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour: 12,
          minute: 0,
          repeats: true,
        },
      });
      middayCount++;
      console.log(`[Notifications] ✅ Midday scheduled — ${dayName} (weekday=${weekday}) 12:00 | id=${middayId}`);
    } catch (e) {
      console.error(`[Notifications] ❌ Midday FAILED — ${dayName} (weekday=${weekday})`, e);
    }

    // Evening
    try {
      const eveningId = await Notifications.scheduleNotificationAsync({
        content: topFoods
          ? {
              title: 'Evening hair check-in',
              body: `Did you eat ${powerFood2} today? ${name}, consistency is everything — no result without it.`,
            }
          : {
              title: 'Evening hair check-in',
              body: 'Did you eat your hair foods today? Consistency is everything — no result without it.',
            },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour: eveningHour,
          minute: eveningMinute,
          repeats: true,
        },
      });
      eveningCount++;
      console.log(`[Notifications] ✅ Evening scheduled — ${dayName} (weekday=${weekday}) ${eveningHour}:${String(eveningMinute).padStart(2,'0')} | id=${eveningId}`);
    } catch (e) {
      console.error(`[Notifications] ❌ Evening FAILED — ${dayName} (weekday=${weekday})`, e);
    }
  }

  console.log(`[Notifications] Scheduling complete — morning: ${morningCount}/7, midday: ${middayCount}/7, evening: ${eveningCount}/7, total: ${morningCount + middayCount + eveningCount}/21`);

  // Verify what actually got scheduled
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  console.log(`[Notifications] Verified scheduled count: ${scheduled.length}`);
  scheduled.forEach((n, idx) => {
    const t = n.trigger;
    console.log(`[Notifications]   [${idx + 1}] "${n.content.title}" | weekday=${t?.weekday} hour=${t?.hour} min=${t?.minute}`);
  });

  await AsyncStorage.setItem('notifications_scheduled', 'true');
}
