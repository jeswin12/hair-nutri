import { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

// ─── Tip data keyed by tip id ─────────────────────────────────────────────────

const IRON = {
  myth: '"I eat enough vegetables so my iron levels must be fine."',
  fact: 'Plant-based iron is absorbed at only 2-10% efficiency vs 15-35% for meat-based iron. You need vitamin C with every iron-rich meal to boost absorption.',
  science: 'Iron produces hemoglobin in red blood cells, carrying oxygen to hair follicles. Without sufficient oxygen, follicles shrink and shed excessively.',
  evidence: 'Women with hair loss consistently show lower ferritin levels. Optimal hair health requires ferritin above 70ng/mL — the medical minimum starts at just 12ng/mL.',
  foods: ['Spinach', 'Lentils', 'Red meat', 'Chicken', 'Beetroot'],
};

const PROTEIN = {
  myth: '"I get enough protein from my meals so hair loss must be something else."',
  fact: 'Most people underestimate how much protein hair needs. Hair is a low-priority tissue — your body cuts protein supply to it first when intake drops.',
  science: 'Hair is 90% keratin, a structural protein. When dietary protein is insufficient, the body deprioritizes hair growth causing diffuse shedding.',
  evidence: 'Recommended intake is 1g of protein per kg of body weight daily. Plant-based eaters need slightly more due to lower bioavailability.',
  foods: ['Eggs', 'Chicken', 'Fish', 'Lentils', 'Greek yogurt'],
};

const OMEGA3 = {
  myth: '"Hair loss is genetic — nothing I eat will change it."',
  fact: 'While genetics play a role, nutritional deficiencies accelerate genetic hair loss. Omega-3s reduce scalp inflammation that miniaturizes follicles.',
  science: 'Omega-3 fatty acids nourish the scalp, reduce inflammation around follicles, and maintain the lipid barrier keeping hair hydrated.',
  evidence: 'A study of 120 participants found omega-3 supplementation significantly reduced hair loss and increased density.',
  foods: ['Salmon', 'Mackerel', 'Walnuts', 'Flaxseeds', 'Chia seeds'],
};

const VITAMIN_D = {
  myth: '"I spend time outdoors so my vitamin D must be fine."',
  fact: 'Most people need 30+ minutes of direct midday sun on large skin areas to produce meaningful vitamin D. Clothing, sunscreen, and glass block production entirely.',
  science: 'Vitamin D receptors sit inside hair follicles and regulate growth cycles. Deficiency is linked to alopecia areata and telogen effluvium.',
  evidence: 'Experts recommend 2,000–5,000 IU daily. Optimal blood levels: 50–70ng/mL. Below 20ng/mL is severe deficiency.',
  foods: ['Salmon', 'Sardines', 'Egg yolks', 'Fortified milk', 'Mushrooms'],
};

const ZINC = {
  myth: '"Zinc supplements are safe to take in high doses for hair growth."',
  fact: 'Excess zinc is toxic and actually causes hair loss — the same symptom you are trying to fix. Food sources are always safer than supplements.',
  science: 'Zinc supports hair tissue growth, regulates sebum production around follicles, and is critical for immune function.',
  evidence: 'Zinc deficiency is linked to alopecia areata. Correcting deficiency can reverse thinning. Excess supplementation causes the opposite effect.',
  foods: ['Oysters', 'Pumpkin seeds', 'Chickpeas', 'Beef', 'Cashews'],
};

const BIOTIN = {
  myth: '"Biotin supplements are essential for hair growth — everyone should take them."',
  fact: 'True biotin deficiency is extremely rare. Most biotin supplements are unnecessary AND interfere with thyroid and pregnancy tests — a real medical risk.',
  science: 'Biotin builds keratin infrastructure for stronger strands. Genuine deficiency causes brittle hair. Most people get sufficient biotin from food.',
  evidence: 'Biotin supplements only help when a real deficiency exists. Excess biotin from supplements interferes with lab tests for thyroid, pregnancy, and hormones.',
  foods: ['Eggs', 'Sweet potato', 'Almonds', 'Oats', 'Salmon'],
};

const VITAMIN_C = {
  myth: '"Taking vitamin C supplements directly strengthens hair."',
  fact: 'Vitamin C does not directly build hair — but it triples iron absorption and builds collagen. Its power is in what it enables, not direct action.',
  science: 'Vitamin C is critical for collagen synthesis and dramatically improves non-heme iron absorption when consumed with iron-rich foods.',
  evidence: 'Adding vitamin C to an iron-rich meal can increase iron absorption by up to 300%. This is why squeezing lemon on spinach is scientifically valid.',
  foods: ['Lemon', 'Orange', 'Berries', 'Bell pepper', 'Tomato'],
};

const VITAMIN_A = {
  myth: '"More vitamin A means faster hair growth."',
  fact: 'Excess vitamin A causes hair loss — the exact opposite of what you want. Sweet potato is safe because it provides beta-carotene which your body converts only as needed.',
  science: 'Vitamin A is needed for scalp sebum production that keeps follicles lubricated. But toxic levels from supplements cause hair shedding.',
  evidence: 'Sweet potato provides beta-carotene — a safe precursor. Retinol supplements at high doses are documented to cause hair loss.',
  foods: ['Sweet potato', 'Spinach', 'Carrot', 'Egg yolks', 'Pumpkin'],
};

const DEFAULT_DATA = {
  myth: '"Supplements are more effective than food for hair nutrition."',
  fact: 'Food delivers nutrients with cofactors your body needs for absorption. Isolated supplements often miss this synergy entirely.',
  science: 'Whole foods provide nutrients in combinations your body recognises and absorbs efficiently — with enzymes, fibre, and cofactors that supplements lack.',
  evidence: 'Studies consistently show food-sourced nutrients have higher bioavailability than isolated supplement forms.',
  foods: ['Eggs', 'Salmon', 'Spinach', 'Lentils', 'Sweet potato'],
};

const VITAMIN_E = {
  myth: '"Vitamin E supplements are better for hair than food sources."',
  fact: 'One avocado provides 28% of your daily vitamin E with healthy fats that help your body actually absorb it — something a capsule cannot replicate.',
  science: 'Vitamin E is a fat-soluble antioxidant that protects scalp cells from oxidative stress. It works best consumed with fat — avocado delivers both together.',
  evidence: 'A study found vitamin E supplementation increased hair growth by 34% in people with hair loss — but food sources come with absorption cofactors supplements lack.',
  foods: ['Avocado', 'Sunflower seeds', 'Almonds', 'Olive oil', 'Spinach'],
};

const BEANS = {
  myth: '"Plant proteins are inferior for hair growth compared to meat."',
  fact: 'Beans pack protein, iron, biotin, AND zinc in one food. Combined with vitamin C they deliver highly bioavailable nutrition for hair follicles.',
  science: 'Legumes provide multiple hair nutrients simultaneously. The combination of iron and protein in beans directly supports follicle function and keratin production.',
  evidence: 'Plant-based iron from legumes combined with vitamin C achieves absorption rates comparable to meat-based iron.',
  foods: ['Black beans', 'Lentils', 'Chickpeas', 'Kidney beans', 'Edamame'],
};

const BERRIES = {
  myth: '"Antioxidant supplements protect hair follicles better than fruit."',
  fact: 'Berries contain hundreds of antioxidant compounds that work together. No supplement captures this complexity — the synergy between compounds is what makes whole fruit powerful.',
  science: 'Free radical damage degrades hair follicle cell membranes and accelerates follicle miniaturization. Antioxidants from berries neutralize this damage at the cellular level.',
  evidence: 'Diets rich in antioxidant foods show lower rates of oxidative stress-related hair loss compared to supplement-only approaches.',
  foods: ['Blueberries', 'Strawberries', 'Raspberries', 'Blackberries', 'Acai'],
};

const B_VITAMINS = {
  myth: '"B vitamin supplements are the best way to support hair growth."',
  fact: 'Whole grains deliver B vitamins alongside fibre and minerals that regulate blood sugar — stable blood sugar means consistent nutrient delivery to hair follicles.',
  science: 'B vitamins support red blood cell production which carries oxygen to follicles. Whole grains provide a sustained-release form unlike isolated B vitamin supplements.',
  evidence: 'Consistent dietary B vitamin intake from whole foods maintains better follicle health than intermittent high-dose supplementation.',
  foods: ['Oats', 'Brown rice', 'Quinoa', 'Whole wheat', 'Barley'],
};

const HEALTHY_FATS = {
  myth: '"Low-fat diets are healthier and have no impact on hair."',
  fact: 'Hair follicles require fat-soluble vitamins A, D, E and K — none of which can be absorbed without dietary fat. Low-fat diets directly starve follicles of these nutrients.',
  science: 'Healthy fats maintain the lipid layer around hair shafts preventing breakage and keep scalp skin supple. They also reduce inflammation that causes shedding.',
  evidence: 'Women on very low-fat diets show higher rates of diffuse hair thinning. Adding healthy fats reverses this within months.',
  foods: ['Avocado', 'Salmon', 'Walnuts', 'Olive oil', 'Flaxseeds'],
};

const TIP_DATA = {
  '1':  IRON,
  '2':  VITAMIN_C,
  '3':  PROTEIN,
  '4':  OMEGA3,
  '5':  VITAMIN_E,
  '6':  VITAMIN_A,
  '7':  VITAMIN_E,
  '8':  BEANS,
  '9':  ZINC,
  '10': IRON,
  '11': VITAMIN_E,
  '12': BERRIES,
  '13': IRON,
  '14': ZINC,
  '15': PROTEIN,
  '16': B_VITAMINS,
  '17': OMEGA3,
  '18': BIOTIN,
  '19': VITAMIN_D,
  '20': HEALTHY_FATS,
};

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function TipDetailScreen() {
  const { emoji, text, id } = useLocalSearchParams();
  const [mythRevealed, setMythRevealed] = useState(false);
  const [scienceVisible, setScienceVisible] = useState(false);
  const [scienceOpen, setScienceOpen] = useState(true);

  const data = TIP_DATA[id] ?? DEFAULT_DATA;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0a0a0a' }} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Back button */}
        <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.75}>
            <Text style={{ color: '#c87941', fontSize: 16, fontFamily: 'Montserrat_700Bold' }}>‹ Back</Text>
          </TouchableOpacity>
        </View>

        {/* Hero */}
        <View style={{ alignItems: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 }}>
          <Text style={{ fontSize: 56, marginBottom: 16 }}>{emoji}</Text>
          <Text style={{
            fontSize: 17,
            color: '#d4c5a9',
            fontFamily: 'Montserrat_800ExtraBold',
            lineHeight: 26,
            textAlign: 'center',
            paddingHorizontal: 16,
          }}>
            {text}
          </Text>
        </View>

        {/* Myth vs Fact */}
        <View style={{ paddingHorizontal: 16 }}>
          <Text style={{ color: '#c87941', fontSize: 9, letterSpacing: 3, marginBottom: 10 }}>
            MYTH VS FACT
          </Text>

          {/* Myth card */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setMythRevealed(true)}
            style={{
              backgroundColor: '#1c1212',
              borderWidth: 1,
              borderColor: '#3a1515',
              borderRadius: 12,
              padding: 16,
            }}
          >
            <View style={{
              backgroundColor: '#3a1515',
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 3,
              alignSelf: 'flex-start',
              marginBottom: 10,
            }}>
              <Text style={{ color: '#e05555', fontSize: 10, fontWeight: 'bold', letterSpacing: 1 }}>MYTH</Text>
            </View>
            {!mythRevealed ? (
              <Text style={{ color: '#5a6060', fontSize: 14, fontStyle: 'italic' }}>
                Tap to reveal the myth
              </Text>
            ) : (
              <Text style={{ color: '#c8a0a0', fontSize: 14, lineHeight: 21, textDecorationLine: 'line-through' }}>
                {data.myth}
              </Text>
            )}
          </TouchableOpacity>

          {/* Fact card */}
          <View style={{
            backgroundColor: '#0d1a0f',
            borderWidth: 1,
            borderColor: '#1a3a1e',
            borderRadius: 12,
            padding: 16,
            marginTop: 10,
          }}>
            <View style={{
              backgroundColor: '#1a3a1e',
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 3,
              alignSelf: 'flex-start',
              marginBottom: 10,
            }}>
              <Text style={{ color: '#5aaa6a', fontSize: 10, fontWeight: 'bold', letterSpacing: 1 }}>FACT</Text>
            </View>
            {!mythRevealed ? (
              <Text style={{ color: '#3a5a3e', fontSize: 13, textAlign: 'center' }}>
                Reveal the myth first ↑
              </Text>
            ) : (
              <>
                <Text style={{ color: '#a0c8a8', fontSize: 14, lineHeight: 21 }}>
                  {data.fact}
                </Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setScienceVisible(true)}
                  style={{
                    backgroundColor: '#c87941',
                    borderRadius: 999,
                    paddingVertical: 10,
                    paddingHorizontal: 20,
                    alignSelf: 'flex-start',
                    marginTop: 12,
                  }}
                >
                  <Text style={{ color: '#0a0a0a', fontWeight: '700', fontSize: 13 }}>
                    See the science ↓
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          {/* Science section */}
          {scienceVisible && (
            <View style={{
              backgroundColor: '#141414',
              borderWidth: 1,
              borderColor: '#2a2a2a',
              borderRadius: 12,
              overflow: 'hidden',
              marginTop: 16,
            }}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setScienceOpen(o => !o)}
                style={{
                  backgroundColor: '#0f0a02',
                  borderBottomWidth: scienceOpen ? 1 : 0,
                  borderBottomColor: '#2a2a2a',
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#c87941', fontSize: 13, fontWeight: '700' }}>
                  The research behind this
                </Text>
                <Text style={{ color: '#c87941', fontSize: 13 }}>
                  {scienceOpen ? '▲' : '▼'}
                </Text>
              </TouchableOpacity>

              {scienceOpen && (
                <View style={{ padding: 16, gap: 12 }}>
                  <Text style={{ color: '#8a8578', fontSize: 13, lineHeight: 22 }}>
                    {data.science}
                  </Text>

                  <View style={{
                    backgroundColor: '#0f0a02',
                    borderLeftWidth: 2,
                    borderLeftColor: '#c87941',
                    borderRadius: 8,
                    borderTopLeftRadius: 0,
                    borderBottomLeftRadius: 0,
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                  }}>
                    <Text style={{ color: '#c87941', fontSize: 9, letterSpacing: 2, marginBottom: 4 }}>
                      RESEARCH FINDING
                    </Text>
                    <Text style={{ color: '#c8c0b8', fontSize: 12, lineHeight: 19 }}>
                      {data.evidence}
                    </Text>
                  </View>

                  <Text style={{ color: '#5a5549', fontSize: 9, letterSpacing: 2, marginBottom: 8 }}>
                    BEST FOOD SOURCES
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {data.foods.map(food => (
                      <View key={food} style={{
                        backgroundColor: '#1c1c1c',
                        borderRadius: 6,
                        paddingVertical: 4,
                        paddingHorizontal: 10,
                      }}>
                        <Text style={{ fontSize: 11, color: '#8a8578' }}>{food}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Disclaimer */}
        <Text style={{
          color: '#8a8578',
          fontSize: 13,
          textAlign: 'center',
          paddingHorizontal: 20,
          paddingBottom: 24,
          lineHeight: 20,
          borderTopWidth: 1,
          borderTopColor: '#1a1a1a',
          marginTop: 24,
        }}>
          Educational purposes only — not medical advice. Consult your doctor before making dietary changes.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
