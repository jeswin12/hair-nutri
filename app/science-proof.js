import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

const NUTRIENTS = [
  {
    id: 'iron',
    label: 'Iron',
    name: 'Iron',
    claim: 'The #1 nutritional cause of hair loss worldwide',
    body: 'Iron is essential for producing hemoglobin in red blood cells, which carry oxygen to hair follicles. Without sufficient oxygen, follicles shrink, hair weakens, and excess shedding occurs. Iron deficiency is the most common nutritional deficiency globally and disproportionately affects women.',
    evidence: 'Studies show women with hair loss have significantly lower ferritin levels. Research suggests ferritin above 70ng/mL is ideal for hair health — the acceptable medical range starts at just 12ng/mL.',
    foods: ['Spinach', 'Lentils', 'Red meat', 'Chicken', 'Beetroot', 'Fortified cereals'],
  },
  {
    id: 'protein',
    label: 'Protein',
    name: 'Protein',
    claim: 'Hair is literally made of protein — no protein, no hair',
    body: 'Hair is composed of approximately 90% keratin, a structural protein built from amino acids. When dietary protein is insufficient, your body deprioritizes hair growth in favor of vital organ functions — causing telogen effluvium, a form of diffuse hair shedding.',
    evidence: 'Recommended intake is 1g of protein per kg of body weight daily. Plant-based eaters need slightly more due to lower amino acid bioavailability from plant sources compared to animal proteins.',
    foods: ['Eggs', 'Chicken', 'Fish', 'Lentils', 'Greek yogurt', 'Quinoa'],
  },
  {
    id: 'zinc',
    label: 'Zinc',
    name: 'Zinc',
    claim: 'Regulates the oil glands that keep your follicles alive',
    body: 'Zinc supports hair tissue growth and repair, regulates sebum production around follicles, and plays a critical role in immune function. Zinc deficiency leads to scalp inflammation, increased breakage, and slower regrowth cycles.',
    evidence: 'Zinc deficiency is associated with multiple forms of hair loss including alopecia areata. Studies show correcting deficiency can reverse hair thinning. Food sources are safer than supplements — excess zinc is toxic.',
    foods: ['Oysters', 'Pumpkin seeds', 'Chickpeas', 'Beef', 'Cashews', 'Hemp seeds'],
  },
  {
    id: 'vitamind',
    label: 'Vitamin D',
    name: 'Vitamin D',
    claim: 'Linked to alopecia — and most people are deficient',
    body: 'Vitamin D receptors are found in hair follicles and play a role in the hair growth cycle. Deficiency has been linked to alopecia areata and telogen effluvium. Most people — especially in northern climates or with indoor lifestyles — are deficient without knowing it.',
    evidence: 'Experts recommend 2,000–5,000 IU daily for adults. Blood levels should ideally be 50–70ng/mL. Levels below 20ng/mL are severe deficiency. Annual testing is recommended.',
    foods: ['Salmon', 'Sardines', 'Egg yolks', 'Fortified milk', 'Mushrooms', 'Tuna'],
  },
  {
    id: 'omega3',
    label: 'Omega-3',
    name: 'Omega-3',
    claim: 'Reduces scalp inflammation — a hidden cause of hair thinning',
    body: 'Omega-3 fatty acids nourish the scalp, reduce inflammation around follicles, and maintain the lipid barrier that keeps hair hydrated. Chronic scalp inflammation is a significant contributor to hair miniaturization and thinning.',
    evidence: 'A study of 120 participants found omega-3 and omega-6 supplementation with antioxidants significantly reduced hair loss and increased hair density. Fish-sourced EPA and DHA are more bioavailable than plant-based ALA.',
    foods: ['Salmon', 'Mackerel', 'Walnuts', 'Flaxseeds', 'Chia seeds', 'Hemp seeds'],
  },
  {
    id: 'biotin',
    label: 'Biotin',
    name: 'Biotin',
    claim: 'Essential for keratin production — but true deficiency is rare',
    body: 'Biotin (Vitamin B7) is involved in keratin infrastructure, helping produce stronger, thicker hair strands. True biotin deficiency causes brittle hair and shedding. However, genuine deficiency from diet alone is extremely rare — most people get enough from food.',
    evidence: 'Biotin supplements are only proven effective when a real deficiency exists. Warning: excess biotin (common in hair supplements) interferes with thyroid tests, pregnancy tests, and hormone lab results — a significant medical risk.',
    foods: ['Eggs', 'Sweet potato', 'Almonds', 'Oats', 'Salmon', 'Sunflower seeds'],
  },
];

const TIMELINE = [
  { week: 'Week 1–2', desc: 'Nutrients begin reaching follicles. Scalp health improves first.' },
  { week: 'Week 4–8', desc: 'Shedding reduces. New growth begins at the root.' },
  { week: 'Week 8–12', desc: 'Visible improvement in density and strand strength.' },
  { week: 'Month 3–6', desc: 'Full results. Consistent nutrition = consistent hair.' },
];

export default function ScienceProofScreen() {
  const [activeTab, setActiveTab] = useState('iron');
  const activeNutrient = NUTRIENTS.find((n) => n.id === activeTab);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.75} style={styles.backBtn}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>The Science Behind Hair Nutrition</Text>
        <Text style={styles.subtitle}>
          Decades of research show specific nutrients directly control hair follicle health, growth cycles, and strength.
        </Text>

        {/* Big stats row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>90%</Text>
            <Text style={styles.statLabel}>OF HAIR IS KERATIN PROTEIN</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>#1</Text>
            <Text style={styles.statLabel}>CAUSE OF HAIR LOSS IS IRON DEFICIENCY</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>1mm</Text>
            <Text style={styles.statLabel}>HAIR GROWS PER DAY</Text>
          </View>
        </View>

        {/* Timeline card */}
        <View style={styles.timelineCard}>
          <Text style={styles.timelineTitle}>WHAT TO EXPECT</Text>
          {TIMELINE.map((item, i) => (
            <View key={i} style={styles.timelineRow}>
              <View style={styles.timelineLeft}>
                <View style={styles.dot} />
                {i < TIMELINE.length - 1 && <View style={styles.line} />}
              </View>
              <View style={styles.timelineText}>
                <Text style={styles.weekLabel}>{item.week}</Text>
                <Text style={styles.weekDesc}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Nutrient tabs */}
        <Text style={styles.sectionTitle}>The 6 Pillars of Hair Nutrition</Text>
        <View style={styles.tabsRow}>
          {NUTRIENTS.map((n) => (
            <TouchableOpacity
              key={n.id}
              onPress={() => setActiveTab(n.id)}
              activeOpacity={0.75}
              style={[styles.tab, activeTab === n.id && styles.tabActive]}
            >
              <Text style={[styles.tabText, activeTab === n.id && styles.tabTextActive]}>
                {n.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Nutrient panel */}
        {activeNutrient && (
          <View style={styles.nutrientPanel}>
            <Text style={styles.nutrientName}>{activeNutrient.name}</Text>
            <Text style={styles.nutrientClaim}>{activeNutrient.claim}</Text>
            <Text style={styles.nutrientBody}>{activeNutrient.body}</Text>

            <View style={styles.evidenceCard}>
              <Text style={styles.evidenceLabel}>RESEARCH FINDING</Text>
              <Text style={styles.evidenceText}>{activeNutrient.evidence}</Text>
            </View>

            <Text style={styles.foodsLabel}>BEST FOOD SOURCES</Text>
            <View style={styles.foodsRow}>
              {activeNutrient.foods.map((food) => (
                <View key={food} style={styles.foodPill}>
                  <Text style={styles.foodPillText}>{food}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Disclaimer */}
        <View style={styles.disclaimer}>
          <Text style={styles.disclaimerText}>
            This content is for educational purposes only and is not medical advice. The research cited reflects current nutritional science. Consult your doctor before making significant dietary changes.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0a0a0a' },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },

  backBtn: { marginBottom: 16 },
  backText: { fontSize: 16, color: '#c87941' },

  title: {
    fontFamily: 'Montserrat_800ExtraBold',
    fontSize: 24,
    color: '#d4c5a9',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    color: '#8a8578',
    lineHeight: 20,
    marginBottom: 24,
  },

  // Big stats
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  statCard: {
    flex: 1,
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    gap: 6,
  },
  statNumber: {
    fontFamily: 'Montserrat_800ExtraBold',
    fontSize: 22,
    color: '#c87941',
  },
  statLabel: {
    fontSize: 10,
    color: '#5a5549',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
    lineHeight: 14,
  },

  // Timeline
  timelineCard: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  timelineTitle: {
    color: '#c87941',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 16,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineLeft: {
    alignItems: 'center',
    width: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#c87941',
    marginTop: 3,
  },
  line: {
    width: 1,
    flex: 1,
    backgroundColor: '#2a2a2a',
    marginTop: 4,
    marginBottom: -4,
    minHeight: 20,
  },
  timelineText: {
    flex: 1,
    paddingBottom: 20,
  },
  weekLabel: {
    color: '#c87941',
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 2,
  },
  weekDesc: {
    color: '#8a8578',
    fontSize: 12,
    lineHeight: 18,
  },

  // Section title
  sectionTitle: {
    fontFamily: 'Montserrat_800ExtraBold',
    fontSize: 18,
    color: '#e8e4de',
    marginBottom: 12,
  },

  // Tabs
  tabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  tab: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  tabActive: {
    backgroundColor: '#c87941',
    borderColor: '#c87941',
  },
  tabText: {
    color: '#5a5549',
    fontSize: 12,
  },
  tabTextActive: {
    color: '#0a0a0a',
    fontWeight: '700',
  },

  // Nutrient panel
  nutrientPanel: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    marginBottom: 24,
  },
  nutrientName: {
    fontFamily: 'Montserrat_800ExtraBold',
    fontSize: 20,
    color: '#d4c5a9',
  },
  nutrientClaim: {
    fontSize: 13,
    color: '#c87941',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  nutrientBody: {
    fontSize: 13,
    color: '#8a8578',
    lineHeight: 22,
  },
  evidenceCard: {
    backgroundColor: '#0f0a02',
    borderLeftWidth: 3,
    borderLeftColor: '#c87941',
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    padding: 12,
    gap: 6,
  },
  evidenceLabel: {
    color: '#c87941',
    fontSize: 9,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  evidenceText: {
    color: '#c8c0b8',
    fontSize: 12,
    lineHeight: 18,
  },
  foodsLabel: {
    color: '#5a5549',
    fontSize: 9,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  foodsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  foodPill: {
    backgroundColor: '#1c1c1c',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  foodPillText: {
    color: '#8a8578',
    fontSize: 12,
  },

  // Disclaimer
  disclaimer: {
    borderTopWidth: 1,
    borderTopColor: '#1e1e1e',
    paddingTop: 16,
  },
  disclaimerText: {
    fontSize: 11,
    color: '#3a3530',
    textAlign: 'center',
    lineHeight: 17,
  },
});
