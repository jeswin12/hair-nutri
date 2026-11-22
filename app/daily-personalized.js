import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function getNutrientGaps(mainConcern) {
  if (!mainConcern) return ['Iron', 'Biotin', 'Vitamin D'];
  const lc = mainConcern.toLowerCase();
  if (lc.includes('loss') || lc.includes('thin')) return ['Iron', 'Zinc', 'Protein'];
  if (lc.includes('break')) return ['Biotin', 'Vitamin E', 'Protein'];
  if (lc.includes('slow') || lc.includes('growth')) return ['Vitamin D', 'Iron', 'Omega-3'];
  if (lc.includes('dry')) return ['Omega-3', 'Vitamin A', 'Healthy Fats'];
  if (lc.includes('dandruff') || lc.includes('scalp')) return ['Zinc', 'Vitamin B6', 'Selenium'];
  return ['Iron', 'Biotin', 'Vitamin D'];
}

function getPersonalizedSections(quizAnswers) {
  const out = [];

  // ── Existing sections ──────────────────────────────────────────────────────

  const concernCopy = {
    'Thinning / Hair loss':
      "Today's meals prioritise iron, zinc, and protein — the three nutrients most consistently linked to follicle health and reduced shedding.",
    'Slow growth':
      'Biotin-rich and omega-3-rich foods are front and centre today. They fuel the anagen (active growth) phase and improve follicle circulation.',
    'Breakage / Damage':
      "Vitamin C, protein, and silica are the structural building blocks of each hair shaft. Today's foods are high in all three.",
    'Dandruff / Dry scalp':
      "Zinc and anti-inflammatory omega-3s are your priority. Today's plan targets scalp microbiome balance and oil-barrier repair.",
    'Overall hair health':
      'A broad base covering iron, biotin, zinc, and omega-3s — every stage of the hair cycle is supported today.',
  };

  if (quizAnswers.hairConcern) {
    out.push({
      heading: `Your concern: ${quizAnswers.hairConcern}`,
      body: concernCopy[quizAnswers.hairConcern] ??
        'These foods were chosen to directly address your main hair concern.',
    });
  }

  const dietCopy = {
    'Omnivore (eat everything)':
      'Your plan combines animal and plant sources to maximise both nutrient density and absorption. Animal protein provides complete amino acid profiles; plant foods add fibre and antioxidants.',
    'Vegetarian':
      'Plant-based iron is paired with vitamin C at the same meal to boost absorption. Eggs and dairy close the protein and B12 gaps.',
    'Vegan':
      'Legumes and seeds are paired with citrus at every iron-heavy meal to improve non-heme iron absorption. B12 and zinc from fortified sources are also covered.',
    'Pescatarian':
      "Fish-based omega-3s are the most bioavailable form for scalp nourishment — your plan leans on them and rounds out the rest with plant iron sources.",
    'Keto / Low-carb':
      'Healthy fats support scalp oil production and reduce inflammation. Iron and vitamin C are sourced from low-carb vegetables so your macros stay on target.',
  };

  if (quizAnswers.dietType) {
    out.push({
      heading: `Diet: ${quizAnswers.dietType}`,
      body: dietCopy[quizAnswers.dietType] ?? 'Your meals are tailored to your dietary preferences.',
    });
  }

  if (quizAnswers.stressLevel === 'High' || quizAnswers.stressLevel === 'Very high') {
    out.push({
      heading: 'High stress accounted for',
      body: "Chronic stress depletes magnesium and B vitamins faster than normal. Today's foods include magnesium-rich and B-vitamin-dense options to buffer stress-triggered shedding.",
    });
  }

  if (quizAnswers.waterIntake === 'Less than 4 glasses') {
    out.push({
      heading: 'Low hydration noted',
      body: "Hair strands are ~25% water — low hydration directly reduces strand elasticity and increases breakage risk. Today's meals include water-rich foods to help compensate.",
    });
  }

  if (
    quizAnswers.sleepHours === 'Less than 5 hours' ||
    quizAnswers.sleepHours === '5-6 hours'
  ) {
    out.push({
      heading: 'Limited sleep',
      body: 'Hair repair peaks during deep sleep. With fewer sleep hours, your plan includes higher-antioxidant foods to support the follicle repair that normally happens overnight.',
    });
  }

  // ── New sections ───────────────────────────────────────────────────────────

  const hairTypeCopy = {
    'Straight': 'Straight hair loses oils quickly from root to tip — nutrient-dense foods help maintain scalp oil balance and strand strength.',
    'Wavy':     'Wavy hair is prone to frizz and breakage — omega-3s and vitamin E help maintain moisture and elasticity.',
    'Curly':    'Curly hair has a naturally drier structure — healthy fats and biotin are critical for preventing breakage at the curl points.',
    'Coily':    'Coily hair has the most fragile structure — protein and iron are essential to prevent excessive shedding and breakage.',
  };

  if (quizAnswers.hairType) {
    out.push({
      heading: `Hair Type: ${quizAnswers.hairType}`,
      body: hairTypeCopy[quizAnswers.hairType] ??
        'Your hair type influences how your scalp produces and distributes oils — nutrition directly affects this balance.',
    });
  }

  out.push({
    heading: 'Based on your concern, focus on:',
    pills: getNutrientGaps(quizAnswers.hairConcern),
  });

  out.push({
    heading: 'Why food works better',
    body: "Supplements flood your system with isolated nutrients. Food delivers them in combinations your body actually absorbs — with cofactors, fibre, and enzymes that make them work. Hair Nutri is built on this principle.",
  });

  if (quizAnswers.cookingSkill) {
    const lc = quizAnswers.cookingSkill.toLowerCase();
    let cookingBody;
    if (lc.includes('minimal') || lc.includes('basic')) {
      cookingBody = 'Your plan uses simple, no-cook or minimal-prep foods. No complicated recipes — just real foods that work.';
    } else if (lc.includes('moderate') || lc.includes('follow recipes')) {
      cookingBody = 'Your plan balances easy staples with some cooked meals for maximum nutrient variety.';
    } else if (lc.includes('advanced') || lc.includes('confident')) {
      cookingBody = 'Your plan includes nutrient-dense whole foods that reward more involved preparation.';
    } else {
      cookingBody = "Your plan is designed to fit your lifestyle — practical foods you'll actually eat.";
    }
    out.push({
      heading: 'Matched to your lifestyle',
      body: cookingBody,
    });
  }

  return out;
}

export default function DailyPersonalizedScreen() {
  const router = useRouter();
  const [quizAnswers, setQuizAnswers] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem('quizAnswers').then((raw) => {
      if (raw) {
        const parsed = JSON.parse(raw);
        setQuizAnswers(parsed);
      }
    });
  }, []);

  const sections = quizAnswers ? getPersonalizedSections(quizAnswers) : [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Ionicons name="arrow-back" size={22} color="#e8e4de" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Why These Foods?</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.lead}>
          Built around your specific quiz answers — not a generic plan.
        </Text>

        {sections.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Complete the quiz to see personalised insights here.
            </Text>
          </View>
        ) : (
          <>
            {sections.map((s, i) => (
              <View key={i} style={styles.section}>
                <Text style={styles.sectionHeading}>{s.heading}</Text>
                {s.pills ? (
                  <View style={styles.pillRow}>
                    {s.pills.map((p, j) => (
                      <View key={j} style={styles.pill}>
                        <Text style={styles.pillText}>{p}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.sectionBody}>{s.body}</Text>
                )}
              </View>
            ))}

            <Text style={styles.disclaimer}>
              This information is for nutritional guidance only. Consult your doctor before making significant dietary changes.
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a0a0a' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e1e1e',
  },
  backBtn: { padding: 2 },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#e8e4de',
  },

  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 48,
    gap: 24,
  },

  lead: {
    fontSize: 14,
    color: '#8a8578',
    lineHeight: 21,
  },

  section: {
    gap: 8,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#1e1e1e',
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: '#c87941',
  },
  sectionBody: {
    fontSize: 14,
    color: '#c8c0b4',
    lineHeight: 22,
  },

  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    backgroundColor: 'rgba(200, 121, 65, 0.15)',
    borderWidth: 1,
    borderColor: '#c87941',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  pillText: {
    fontSize: 13,
    color: '#c87941',
    fontWeight: '600',
  },

  disclaimer: {
    fontSize: 11,
    color: '#5a5549',
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 8,
  },

  emptyCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
  },
  emptyText: {
    fontSize: 14,
    color: '#5a5549',
    textAlign: 'center',
    lineHeight: 21,
  },
});
