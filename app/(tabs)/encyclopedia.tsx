import React, { useMemo, useState } from 'react';
import {
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Food = {
  id: string;
  name: string;
  emoji: string;
  category: string;
  nutrients: string[];
  benefit: string;
  howMuch: string;
  bestWay: string;
  concern: string;
  iHerbSearch: string;
  buyable: 'iherb' | 'grocery';
};

const FOODS: Food[] = [
  // PROTEINS
  { id: '1', name: 'Eggs', emoji: '🥚', category: 'Proteins', nutrients: ['Biotin', 'Protein', 'Zinc', 'Selenium'], benefit: 'Builds keratin — the protein your hair is made of', howMuch: '2 eggs daily', bestWay: 'Boiled or scrambled — eat the yolk', concern: 'Thinning & shedding', iHerbSearch: 'eggs', buyable: 'grocery' },
  { id: '2', name: 'Salmon', emoji: '🐟', category: 'Proteins', nutrients: ['Omega-3', 'Protein', 'Vitamin D', 'B Vitamins'], benefit: 'Reduces scalp inflammation and feeds follicles', howMuch: '150g (palm-sized), 2-3x per week', bestWay: 'Grilled or baked, not fried', concern: 'Thinning & slow growth', iHerbSearch: 'wild+salmon', buyable: 'grocery' },
  { id: '3', name: 'Mackerel', emoji: '🐠', category: 'Proteins', nutrients: ['Omega-3', 'Vitamin D', 'Protein', 'B12'], benefit: 'One of the highest omega-3 fish — fights scalp inflammation', howMuch: '150g, 2x per week', bestWay: 'Grilled or canned in water', concern: 'Dry & brittle hair', iHerbSearch: 'mackerel', buyable: 'grocery' },
  { id: '4', name: 'Sardines', emoji: '🐟', category: 'Proteins', nutrients: ['Omega-3', 'Calcium', 'Vitamin D', 'Protein'], benefit: 'Cheap, powerful omega-3 source for scalp health', howMuch: '100g (1 small can), 2-3x per week', bestWay: 'Canned in olive oil or fresh grilled', concern: 'Thinning & shedding', iHerbSearch: 'sardines', buyable: 'iherb' },
  { id: '5', name: 'Tuna', emoji: '🐡', category: 'Proteins', nutrients: ['Protein', 'Selenium', 'B Vitamins', 'Omega-3'], benefit: 'High protein and selenium protect follicles from oxidative damage', howMuch: '150g (1 small can), 2x per week', bestWay: 'Canned in water, not oil', concern: 'Slow growth', iHerbSearch: 'tuna', buyable: 'iherb' },
  { id: '6', name: 'Chicken', emoji: '🍗', category: 'Proteins', nutrients: ['Protein', 'B Vitamins', 'Zinc', 'Iron'], benefit: 'Complete protein source essential for keratin production', howMuch: '150g (palm-sized), daily', bestWay: 'Grilled or baked, not fried', concern: 'Thinning & shedding', iHerbSearch: 'chicken+protein', buyable: 'grocery' },
  { id: '7', name: 'Red Meat', emoji: '🥩', category: 'Proteins', nutrients: ['Heme Iron', 'Protein', 'Zinc', 'B12'], benefit: 'Heme iron is most absorbable — directly fights iron deficiency hair loss', howMuch: '150g, 2-3x per week', bestWay: 'Lean cuts, not processed', concern: 'Thinning from iron deficiency', iHerbSearch: 'beef+liver', buyable: 'grocery' },
  { id: '8', name: 'Oysters', emoji: '🦪', category: 'Proteins', nutrients: ['Zinc', 'Iron', 'B12', 'Protein'], benefit: 'One oyster gives 96% of daily zinc needs — zinc directly regulates hair growth', howMuch: '6 oysters, 2-3x per week', bestWay: 'Fresh, steamed or grilled', concern: 'Thinning & scalp health', iHerbSearch: 'zinc+oyster', buyable: 'grocery' },
  { id: '9', name: 'Shrimp', emoji: '🍤', category: 'Proteins', nutrients: ['Protein', 'Zinc', 'Iron', 'Vitamin D'], benefit: 'Low calorie, high nutrient density for hair follicle health', howMuch: '100g, 3x per week', bestWay: 'Steamed or grilled', concern: 'Slow growth', iHerbSearch: 'shrimp', buyable: 'grocery' },
  { id: '10', name: 'Greek Yogurt', emoji: '🥛', category: 'Proteins', nutrients: ['Protein', 'Biotin', 'Vitamin B5', 'Calcium'], benefit: 'Protein and biotin combo strengthens hair shafts', howMuch: '200g (1 small tub) daily', bestWay: 'Plain, unsweetened', concern: 'Brittle & dry hair', iHerbSearch: 'greek+yogurt+protein', buyable: 'grocery' },
  { id: '11', name: 'Lentils', emoji: '🫘', category: 'Proteins', nutrients: ['Iron', 'Protein', 'Biotin', 'Folate'], benefit: 'Best plant-based iron source — essential for women with hair loss', howMuch: '100g cooked (½ cup) daily', bestWay: 'Soaked and cooked, paired with vitamin C', concern: 'Thinning from iron deficiency', iHerbSearch: 'lentils', buyable: 'iherb' },
  { id: '12', name: 'Black Beans', emoji: '🫘', category: 'Proteins', nutrients: ['Protein', 'Iron', 'Zinc', 'Biotin'], benefit: 'Four hair nutrients in one affordable food', howMuch: '100g cooked (½ cup) daily', bestWay: 'Cooked from dry or canned, rinsed', concern: 'General hair health', iHerbSearch: 'black+beans', buyable: 'iherb' },
  { id: '13', name: 'Chickpeas', emoji: '🫘', category: 'Proteins', nutrients: ['Protein', 'Zinc', 'Manganese', 'B Vitamins'], benefit: 'Manganese and zinc support scalp tissue repair', howMuch: '100g cooked (½ cup) daily', bestWay: 'Roasted or in curry', concern: 'Scalp health', iHerbSearch: 'chickpeas', buyable: 'iherb' },
  { id: '14', name: 'Soybeans', emoji: '🌱', category: 'Proteins', nutrients: ['Spermidine', 'Protein', 'Iron', 'Omega-3'], benefit: 'Spermidine prolongs hair growth phase — unique to soybeans', howMuch: '100g cooked daily', bestWay: 'Steamed edamame or tofu', concern: 'Slow growth', iHerbSearch: 'edamame+soy', buyable: 'grocery' },

  // VEGETABLES
  { id: '15', name: 'Spinach', emoji: '🥬', category: 'Vegetables', nutrients: ['Iron', 'Vitamin A', 'Vitamin C', 'Folate'], benefit: 'Iron + vitamin C in one food — the perfect hair combo', howMuch: '60g raw (2 big handfuls) daily', bestWay: 'Raw in salads or lightly sautéed', concern: 'Thinning from iron deficiency', iHerbSearch: 'spinach+powder', buyable: 'grocery' },
  { id: '16', name: 'Kale', emoji: '🥦', category: 'Vegetables', nutrients: ['Vitamin A', 'Vitamin C', 'Iron', 'Calcium'], benefit: 'Vitamin A supports scalp sebum production', howMuch: '70g raw (2 cups) daily', bestWay: 'Massaged raw or lightly steamed', concern: 'Dry scalp', iHerbSearch: 'kale+powder', buyable: 'grocery' },
  { id: '17', name: 'Broccoli', emoji: '🥦', category: 'Vegetables', nutrients: ['Vitamin A', 'Vitamin C', 'Biotin', 'Iron'], benefit: 'Biotin + vitamins A and C — triple hair benefit', howMuch: '80g cooked (1 cup) daily', bestWay: 'Steamed, not boiled', concern: 'Brittle hair', iHerbSearch: 'broccoli+sprouts', buyable: 'grocery' },
  { id: '18', name: 'Sweet Potato', emoji: '🍠', category: 'Vegetables', nutrients: ['Beta-Carotene', 'Vitamin A', 'Biotin', 'Vitamin C'], benefit: '160% of daily vitamin A in one potato — keeps scalp moisturized', howMuch: '1 medium (150g) daily', bestWay: 'Baked with skin', concern: 'Dry scalp & brittle hair', iHerbSearch: 'sweet+potato', buyable: 'grocery' },
  { id: '19', name: 'Carrots', emoji: '🥕', category: 'Vegetables', nutrients: ['Beta-Carotene', 'Vitamin A', 'Biotin', 'Vitamin K'], benefit: 'Beta-carotene converts to vitamin A safely — no toxicity risk', howMuch: '1-2 medium carrots (100g) daily', bestWay: 'Raw or lightly cooked', concern: 'Dry & dull hair', iHerbSearch: 'carrot+juice+powder', buyable: 'grocery' },
  { id: '20', name: 'Beetroot', emoji: '🫚', category: 'Vegetables', nutrients: ['Iron', 'Folate', 'Nitrates', 'Vitamin C'], benefit: 'Nitrates improve scalp blood circulation delivering more nutrients to follicles', howMuch: '100g roasted or 200ml juice daily', bestWay: 'Juiced or roasted', concern: 'Slow growth & thinning', iHerbSearch: 'beetroot+powder', buyable: 'grocery' },
  { id: '21', name: 'Pumpkin', emoji: '🎃', category: 'Vegetables', nutrients: ['Beta-Carotene', 'Zinc', 'Vitamin E', 'Iron'], benefit: 'Zinc and beta-carotene together support follicle repair', howMuch: '100g cooked, 3x per week', bestWay: 'Roasted or in soup', concern: 'Scalp health', iHerbSearch: 'pumpkin+seed+oil', buyable: 'grocery' },
  { id: '22', name: 'Garlic', emoji: '🧄', category: 'Vegetables', nutrients: ['Sulfur', 'Selenium', 'Vitamin C', 'Manganese'], benefit: 'Sulfur compounds are building blocks of keratin protein', howMuch: '2-3 cloves daily', bestWay: 'Crushed and cooked or raw', concern: 'Thinning & slow growth', iHerbSearch: 'garlic+supplement', buyable: 'grocery' },
  { id: '23', name: 'Onions', emoji: '🧅', category: 'Vegetables', nutrients: ['Sulfur', 'Quercetin', 'Folate', 'Vitamin C'], benefit: 'Quercetin reduces scalp inflammation that causes shedding', howMuch: '½ medium onion daily in cooking', bestWay: 'Cooked or raw in salads', concern: 'Shedding & inflammation', iHerbSearch: 'onion+extract', buyable: 'grocery' },

  // FRUITS
  { id: '24', name: 'Avocado', emoji: '🥑', category: 'Fruits', nutrients: ['Vitamin E', 'Healthy Fats', 'Biotin', 'Vitamin B6'], benefit: '28% of daily vitamin E in one avocado — protects scalp from oxidative damage', howMuch: '½ avocado (75g) daily', bestWay: 'Raw, on toast or in smoothies', concern: 'Dry & brittle hair', iHerbSearch: 'avocado+oil', buyable: 'grocery' },
  { id: '25', name: 'Berries', emoji: '🫐', category: 'Fruits', nutrients: ['Vitamin C', 'Antioxidants', 'Folate', 'Manganese'], benefit: 'Antioxidants protect hair follicles from free radical damage', howMuch: '150g (1 cup) daily', bestWay: 'Fresh or frozen, avoid sugary versions', concern: 'General hair health', iHerbSearch: 'mixed+berries+powder', buyable: 'grocery' },
  { id: '26', name: 'Oranges', emoji: '🍊', category: 'Fruits', nutrients: ['Vitamin C', 'Folate', 'Hesperidin', 'Antioxidants'], benefit: 'Triples iron absorption when eaten with iron-rich foods', howMuch: '1 medium orange daily', bestWay: 'Whole fruit, not juice', concern: 'Iron deficiency hair loss', iHerbSearch: 'vitamin+c+natural', buyable: 'grocery' },
  { id: '27', name: 'Pomegranate', emoji: '🍎', category: 'Fruits', nutrients: ['Punicalagins', 'Vitamin C', 'Folate', 'Antioxidants'], benefit: 'Improves scalp blood circulation and reduces follicle inflammation', howMuch: '100g seeds or 200ml juice daily', bestWay: 'Fresh seeds or cold-pressed juice', concern: 'Thinning & slow growth', iHerbSearch: 'pomegranate+extract', buyable: 'grocery' },
  { id: '28', name: 'Kiwi', emoji: '🥝', category: 'Fruits', nutrients: ['Vitamin C', 'Vitamin E', 'Folate', 'Copper'], benefit: 'Copper helps produce melanin — prevents premature greying', howMuch: '2 kiwis daily', bestWay: 'Raw with skin for extra fiber', concern: 'Greying & dull hair', iHerbSearch: 'kiwi+extract', buyable: 'grocery' },
  { id: '29', name: 'Dragon Fruit', emoji: '🐉', category: 'Fruits', nutrients: ['Vitamin C', 'Iron', 'Antioxidants', 'Magnesium'], benefit: 'Iron and vitamin C together in one fruit — perfect for hair loss', howMuch: '½ fruit (100g) daily', bestWay: 'Fresh or blended', concern: 'Thinning from iron deficiency', iHerbSearch: 'dragon+fruit+powder', buyable: 'grocery' },
  { id: '30', name: 'Papaya', emoji: '🍈', category: 'Fruits', nutrients: ['Vitamin A', 'Vitamin C', 'Folate', 'Papain'], benefit: 'Papain enzyme cleanses scalp and improves nutrient absorption', howMuch: '150g (1 cup) daily', bestWay: 'Fresh, ripe', concern: 'Scalp health & growth', iHerbSearch: 'papaya+enzyme', buyable: 'grocery' },
  { id: '31', name: 'Guava', emoji: '🍏', category: 'Fruits', nutrients: ['Vitamin C', 'Vitamin B6', 'Folate', 'Copper'], benefit: 'Highest vitamin C of any fruit — massively boosts iron absorption', howMuch: '1 medium guava daily', bestWay: 'Fresh with skin', concern: 'Iron deficiency hair loss', iHerbSearch: 'guava+extract', buyable: 'grocery' },
  { id: '32', name: 'Banana', emoji: '🍌', category: 'Fruits', nutrients: ['Vitamin B6', 'Silica', 'Potassium', 'Biotin'], benefit: 'Silica strengthens hair shaft and reduces breakage', howMuch: '1 medium banana daily', bestWay: 'Ripe, raw or in smoothies', concern: 'Brittle & breaking hair', iHerbSearch: 'banana+powder', buyable: 'grocery' },
  { id: '33', name: 'Pineapple', emoji: '🍍', category: 'Fruits', nutrients: ['Bromelain', 'Vitamin C', 'Manganese', 'Vitamin B6'], benefit: 'Bromelain reduces scalp inflammation and aids protein digestion', howMuch: '150g (1 cup) daily', bestWay: 'Fresh, not canned in syrup', concern: 'Inflammation & shedding', iHerbSearch: 'bromelain+enzyme', buyable: 'grocery' },
  { id: '34', name: 'Mango', emoji: '🥭', category: 'Fruits', nutrients: ['Vitamin A', 'Vitamin C', 'Folate', 'Copper'], benefit: 'Vitamin A keeps scalp producing healthy sebum', howMuch: '150g (1 cup) daily', bestWay: 'Fresh or frozen', concern: 'Dry scalp', iHerbSearch: 'mango+powder', buyable: 'grocery' },
  { id: '35', name: 'Amla', emoji: '🍋', category: 'Fruits', nutrients: ['Vitamin C', 'Antioxidants', 'Iron', 'Calcium'], benefit: 'Highest natural vitamin C — supports collagen production for hair strength', howMuch: '2 fresh amla or 1 tsp powder daily', bestWay: 'Fresh, juice or powder in water', concern: 'Greying & thinning', iHerbSearch: 'amla+powder', buyable: 'iherb' },
  { id: '36', name: 'Grapes', emoji: '🍇', category: 'Fruits', nutrients: ['Resveratrol', 'Vitamin C', 'Vitamin K', 'Antioxidants'], benefit: 'Resveratrol stimulates hair follicle activity', howMuch: '150g (1 cup) daily', bestWay: 'Fresh, dark grapes preferred', concern: 'Slow growth', iHerbSearch: 'resveratrol+grape+seed', buyable: 'grocery' },
  { id: '37', name: 'Figs', emoji: '🫐', category: 'Fruits', nutrients: ['Iron', 'Calcium', 'Magnesium', 'Vitamin B6'], benefit: 'Iron and magnesium combination supports follicle health', howMuch: '3-4 dried figs (40g) daily', bestWay: 'Fresh or dried, unsweetened', concern: 'Thinning from deficiency', iHerbSearch: 'figs+dried', buyable: 'iherb' },

  // NUTS & SEEDS
  { id: '38', name: 'Almonds', emoji: '🌰', category: 'Nuts & Seeds', nutrients: ['Vitamin E', 'Biotin', 'Magnesium', 'Protein'], benefit: '48% of daily vitamin E per ounce — deficiency linked to hair loss', howMuch: '23 almonds (30g) daily', bestWay: 'Raw or dry roasted, unsalted', concern: 'Brittle & dry hair', iHerbSearch: 'almonds+raw', buyable: 'iherb' },
  { id: '39', name: 'Walnuts', emoji: '🌰', category: 'Nuts & Seeds', nutrients: ['Omega-3', 'Biotin', 'Vitamin E', 'Selenium'], benefit: 'Only nut with significant omega-3 — reduces scalp inflammation', howMuch: '7 whole walnuts (30g) daily', bestWay: 'Raw, not roasted in oil', concern: 'Dry & inflamed scalp', iHerbSearch: 'walnuts+raw', buyable: 'iherb' },
  { id: '40', name: 'Pumpkin Seeds', emoji: '🌻', category: 'Nuts & Seeds', nutrients: ['Zinc', 'Iron', 'Magnesium', 'Omega-3'], benefit: 'Zinc regulates sebum production around follicles reducing shedding', howMuch: '2 tbsp (20g) daily', bestWay: 'Raw or lightly toasted', concern: 'Shedding & scalp health', iHerbSearch: 'pumpkin+seeds', buyable: 'iherb' },
  { id: '41', name: 'Sunflower Seeds', emoji: '🌻', category: 'Nuts & Seeds', nutrients: ['Vitamin E', 'Selenium', 'B Vitamins', 'Zinc'], benefit: 'Nearly 50% of daily vitamin E in one ounce', howMuch: '2 tbsp (20g) daily', bestWay: 'Raw or dry roasted, unsalted', concern: 'Oxidative damage to hair', iHerbSearch: 'sunflower+seeds', buyable: 'iherb' },
  { id: '42', name: 'Flaxseeds', emoji: '🌾', category: 'Nuts & Seeds', nutrients: ['Omega-3', 'Lignans', 'Vitamin E', 'Magnesium'], benefit: 'Plant-based omega-3 reduces scalp inflammation', howMuch: '1-2 tbsp ground (15g) daily', bestWay: 'Ground, not whole — easier to absorb', concern: 'Inflammation & shedding', iHerbSearch: 'ground+flaxseed', buyable: 'iherb' },
  { id: '43', name: 'Chia Seeds', emoji: '⚫', category: 'Nuts & Seeds', nutrients: ['Omega-3', 'Protein', 'Zinc', 'Calcium'], benefit: 'Complete plant protein with omega-3 for scalp nourishment', howMuch: '2 tbsp (28g) daily', bestWay: 'Soaked in water or smoothies', concern: 'Thinning & dry hair', iHerbSearch: 'chia+seeds', buyable: 'iherb' },
  { id: '57', name: 'Brazil Nuts', emoji: '🌰', category: 'Nuts & Seeds', nutrients: ['Selenium', 'Zinc', 'Magnesium', 'Vitamin E'], benefit: 'Just 1-2 nuts gives 100%+ of daily selenium — selenium directly protects hair follicles from oxidative damage and is essential for thyroid function which regulates hair growth', howMuch: '1-2 Brazil nuts daily (never more — selenium toxicity risk)', bestWay: 'Raw, unsalted — never eat a whole handful', concern: 'Thinning & slow growth', iHerbSearch: 'brazil+nuts', buyable: 'iherb' },
  { id: '58', name: 'Cashews', emoji: '🥜', category: 'Nuts & Seeds', nutrients: ['Zinc', 'Iron', 'Copper', 'Magnesium'], benefit: 'Copper activates enzymes needed for melanin production — helps prevent premature greying', howMuch: '15-18 cashews (30g) daily', bestWay: 'Raw or dry roasted, unsalted', concern: 'Greying & thinning', iHerbSearch: 'cashews+raw', buyable: 'iherb' },
  { id: '59', name: 'Hemp Seeds', emoji: '🌿', category: 'Nuts & Seeds', nutrients: ['Complete Protein', 'Omega-3', 'Omega-6', 'Iron'], benefit: 'Only seed with perfect 3:1 omega-6 to omega-3 ratio — reduces scalp inflammation optimally', howMuch: '3 tbsp (30g) daily', bestWay: 'Raw on salads, smoothies or yogurt', concern: 'Inflammation & dry scalp', iHerbSearch: 'hemp+seeds', buyable: 'iherb' },

  // GRAINS
  { id: '44', name: 'Oats', emoji: '🌾', category: 'Grains', nutrients: ['Biotin', 'Zinc', 'Iron', 'B Vitamins'], benefit: 'Beta-glucan in oats improves scalp circulation', howMuch: '80g dry (1 cup cooked) daily', bestWay: 'Overnight oats or porridge', concern: 'General hair health', iHerbSearch: 'oats+gluten+free', buyable: 'iherb' },
  { id: '45', name: 'Brown Rice', emoji: '🍚', category: 'Grains', nutrients: ['B Vitamins', 'Selenium', 'Magnesium', 'Zinc'], benefit: 'B vitamins support red blood cell production for follicle oxygenation', howMuch: '180g cooked (1 cup) daily', bestWay: 'Cooked, replace white rice', concern: 'Slow growth', iHerbSearch: 'brown+rice+protein', buyable: 'iherb' },
  { id: '46', name: 'Quinoa', emoji: '🌾', category: 'Grains', nutrients: ['Complete Protein', 'Iron', 'Zinc', 'B Vitamins'], benefit: 'Only grain with complete protein — all amino acids for keratin production', howMuch: '185g cooked (1 cup) daily', bestWay: 'Rinsed well before cooking', concern: 'Thinning & slow growth', iHerbSearch: 'quinoa', buyable: 'iherb' },

  // OILS & OTHERS
  { id: '47', name: 'Olive Oil', emoji: '🫒', category: 'Oils & Others', nutrients: ['Vitamin E', 'Oleic Acid', 'Antioxidants', 'Squalene'], benefit: 'Squalene moisturizes scalp and prevents hair shaft dryness', howMuch: '2 tbsp (30ml) daily', bestWay: 'Extra virgin, cold pressed', concern: 'Dry & brittle hair', iHerbSearch: 'olive+oil+extra+virgin', buyable: 'iherb' },
  { id: '48', name: 'Dark Chocolate', emoji: '🍫', category: 'Oils & Others', nutrients: ['Iron', 'Zinc', 'Copper', 'Antioxidants'], benefit: 'Copper activates enzymes needed for melanin and collagen production', howMuch: '2-3 squares (20-30g, 70%+ cocoa) daily', bestWay: '70% cocoa or higher', concern: 'Greying & dull hair', iHerbSearch: 'dark+chocolate+cacao', buyable: 'iherb' },

  // DRINKS
  { id: '49', name: 'Water', emoji: '💧', category: 'Drinks', nutrients: ['Hydration', 'Oxygen transport', 'Nutrient delivery'], benefit: 'Dehydration shrinks hair follicles — even mild dehydration reduces nutrient delivery to scalp by up to 30%', howMuch: '2-2.5 litres daily (more in hot weather or if exercising)', bestWay: 'Consistent throughout the day, not all at once', concern: 'All hair concerns', iHerbSearch: 'electrolytes+hydration', buyable: 'grocery' },
  { id: '50', name: 'Green Tea', emoji: '🍵', category: 'Drinks', nutrients: ['EGCG', 'Antioxidants', 'Catechins', 'Vitamin C'], benefit: 'EGCG inhibits DHT — the hormone responsible for 95% of hair thinning. 3-4 cups gives therapeutic EGCG levels', howMuch: '3-4 cups (710-950ml) daily', bestWay: 'Brewed 3 mins, not boiling water', concern: 'Thinning from DHT', iHerbSearch: 'green+tea+extract', buyable: 'iherb' },
  { id: '51', name: 'Aloe Vera Juice', emoji: '🌵', category: 'Drinks', nutrients: ['Vitamins A B C E', 'Enzymes', 'Minerals', 'Amino acids'], benefit: 'Contains 75+ active compounds including vitamins A, B12, C, E. Enzymes repair dead scalp cells and stimulate keratin production', howMuch: '30-50ml diluted in water daily', bestWay: 'Pure, no added sugar', concern: 'Scalp health & slow growth', iHerbSearch: 'aloe+vera+juice', buyable: 'iherb' },
  { id: '52', name: 'Coconut Water', emoji: '🥥', category: 'Drinks', nutrients: ['Potassium', 'Magnesium', 'Cytokinins', 'Vitamin C'], benefit: 'Contains cytokinins that promote cell division in hair follicles. 294mg potassium per 100ml supports nutrient transport to scalp', howMuch: '240-480ml (1-2 cups) daily', bestWay: 'Fresh or 100% natural, no added sugar', concern: 'Slow growth', iHerbSearch: 'coconut+water', buyable: 'iherb' },
  { id: '53', name: 'Nettle Tea', emoji: '🍵', category: 'Drinks', nutrients: ['Iron', 'Silica', 'Calcium', 'Sulfur'], benefit: 'Iron and silica in bioavailable liquid form — easier to absorb than solid food sources. Silica strengthens hair shaft from root to tip', howMuch: '1-2 cups daily, steep 10 mins minimum', bestWay: 'Steep 10 mins, drink warm', concern: 'Thinning & brittle hair', iHerbSearch: 'nettle+leaf+tea', buyable: 'iherb' },
  { id: '54', name: 'Hibiscus Tea', emoji: '🌺', category: 'Drinks', nutrients: ['Vitamin C', 'Amino acids', 'Antioxidants', 'Iron'], benefit: 'Amino acids directly nourish hair follicles. Vitamin C content boosts iron absorption when drunk with meals', howMuch: '1-2 cups daily', bestWay: 'Brewed from dried flowers', concern: 'Slow growth & thinning', iHerbSearch: 'hibiscus+tea', buyable: 'iherb' },
  { id: '55', name: 'Bone Broth', emoji: '🍲', category: 'Drinks', nutrients: ['Collagen', 'Glycine', 'Proline', 'Gelatin'], benefit: 'Most bioavailable collagen source — glycine and proline directly rebuild hair structure. More effective than collagen supplements', howMuch: '240ml (1 cup) daily', bestWay: 'Homemade or quality store bought', concern: 'Brittle & thinning hair', iHerbSearch: 'bone+broth+collagen', buyable: 'iherb' },
  { id: '56', name: 'Spearmint Tea', emoji: '🌿', category: 'Drinks', nutrients: ['Rosmarinic acid', 'Antioxidants', 'Anti-androgens', 'Vitamin C'], benefit: 'Clinically studied — 2 cups daily reduces free testosterone levels. Particularly effective for female pattern hair thinning caused by androgens', howMuch: '2 cups daily for minimum 30 days to see results', bestWay: 'Brewed from fresh or dried leaves', concern: 'Female pattern thinning', iHerbSearch: 'spearmint+tea', buyable: 'iherb' },
];

const CATEGORIES = ['All', ...Array.from(new Set(FOODS.map((f) => f.category)))];

export default function EncyclopediaScreen() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return FOODS.filter((f) => {
      const matchesSearch = f.name.toLowerCase().includes(q);
      const matchesCategory = selectedCategory === 'All' || f.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [search, selectedCategory]);

  const gridRows = useMemo(() => {
    const rows: Food[][] = [];
    for (let i = 0; i < filtered.length; i += 2) {
      rows.push(filtered.slice(i, i + 2));
    }
    return rows;
  }, [filtered]);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.headerGroup}>
          <Text style={styles.title}>Hair Food Encyclopedia</Text>
          <Text style={styles.subtitle}>59 foods. All science-backed.</Text>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search foods..."
            placeholderTextColor="#5a5549"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
        </View>

        {/* Category chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, selectedCategory === cat && styles.chipSelected]}
              onPress={() => setSelectedCategory(cat)}
              activeOpacity={0.7}
            >
              <Text style={[styles.chipText, selectedCategory === cat && styles.chipTextSelected]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Grid */}
        <View style={styles.grid}>
          {gridRows.map((row, ri) => (
            <View key={ri} style={styles.gridRow}>
              {row.map((food) => (
                <TouchableOpacity
                  key={food.id}
                  style={styles.card}
                  onPress={() => setSelectedFood(food)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.cardEmoji}>{food.emoji}</Text>
                  <Text style={styles.cardName} numberOfLines={1}>
                    {food.name}
                  </Text>
                  <View style={styles.cardChip}>
                    <Text style={styles.cardChipText} numberOfLines={1}>
                      {food.nutrients[0]}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
              {row.length === 1 && <View style={styles.cardPlaceholder} />}
            </View>
          ))}
          {filtered.length === 0 && (
            <Text style={styles.emptyText}>No foods found</Text>
          )}
        </View>
      </ScrollView>

      {/* Detail modal */}
      <Modal
        visible={!!selectedFood}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedFood(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            {selectedFood && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.modalContent}
                bounces
              >
                {/* Close */}
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setSelectedFood(null)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>

                {/* Emoji + name */}
                <Text style={styles.modalEmoji}>{selectedFood.emoji}</Text>
                <Text style={styles.modalTitle}>{selectedFood.name}</Text>

                {/* Category */}
                <View style={styles.modalRow}>
                  <View style={styles.catChip}>
                    <Text style={styles.catChipText}>{selectedFood.category}</Text>
                  </View>
                </View>

                {/* Key Nutrients */}
                <Text style={styles.sectionLabel}>Key Nutrients</Text>
                <View style={styles.chipsWrap}>
                  {selectedFood.nutrients.map((n) => (
                    <View key={n} style={styles.nutrientChip}>
                      <Text style={styles.nutrientChipText}>{n}</Text>
                    </View>
                  ))}
                </View>

                {/* Hair Benefit */}
                <Text style={styles.sectionLabel}>Hair Benefit</Text>
                <View style={styles.benefitBox}>
                  <Text style={styles.benefitText}>{selectedFood.benefit}</Text>
                </View>

                {/* How Much + Best Way */}
                <View style={styles.twoCol}>
                  <View style={styles.halfBox}>
                    <Text style={styles.halfLabel}>How Much</Text>
                    <Text style={styles.halfValue}>{selectedFood.howMuch}</Text>
                  </View>
                  <View style={[styles.halfBox, styles.halfBoxRight]}>
                    <Text style={styles.halfLabel}>Best Way to Eat</Text>
                    <Text style={styles.halfValue}>{selectedFood.bestWay}</Text>
                  </View>
                </View>

                {/* Best For */}
                <Text style={styles.sectionLabel}>Best For</Text>
                <View style={styles.modalRow}>
                  <View style={styles.bestForChip}>
                    <Text style={styles.bestForText}>{selectedFood.concern}</Text>
                  </View>
                </View>

                {/* Disclaimer */}
                <Text style={styles.disclaimer}>
                  Educational purposes only — not medical advice
                </Text>

                {/* Buy button */}
                {selectedFood.buyable === 'iherb' ? (
                  <TouchableOpacity
                    style={styles.buyBtn}
                    onPress={() =>
                      Linking.openURL(
                        `https://www.iherb.com/search#query=${selectedFood.iHerbSearch}`
                      )
                    }
                    activeOpacity={0.75}
                  >
                    <Text style={styles.buyBtnText}>🛒  Where to Buy Organic</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.groceryBox}>
                    <Text style={styles.groceryBoxText}>
                      🛒  Available at your local grocery store
                    </Text>
                  </View>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0a0a0a' },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 40,
    gap: 16,
  },

  headerGroup: { gap: 6 },
  title: {
    fontFamily: 'PlayfairDisplay_900Black',
    fontSize: 30,
    color: '#e8e4de',
    letterSpacing: 0.2,
    lineHeight: 38,
  },
  subtitle: {
    fontSize: 14,
    color: '#8a8578',
    fontFamily: 'Raleway_300Light',
  },

  searchWrap: {
    backgroundColor: '#1c1c1c',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchInput: {
    fontSize: 15,
    color: '#e8e4de',
  },

  chipsRow: {
    paddingVertical: 2,
    gap: 8,
    flexDirection: 'row',
  },
  chip: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipSelected: {
    backgroundColor: '#c87941',
    borderColor: '#c87941',
  },
  chipText: {
    fontSize: 13,
    color: '#8a8578',
    fontWeight: '500',
  },
  chipTextSelected: {
    color: '#0a0a0a',
    fontWeight: '700',
  },

  grid: { gap: 10 },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  card: {
    flex: 1,
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 8,
  },
  cardPlaceholder: { flex: 1 },
  cardEmoji: { fontSize: 38 },
  cardName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#e8e4de',
    textAlign: 'center',
  },
  cardChip: {
    backgroundColor: 'rgba(200,121,65,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(200,121,65,0.3)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  cardChipText: {
    fontSize: 11,
    color: '#c87941',
    fontWeight: '500',
    textAlign: 'center',
  },
  emptyText: {
    color: '#5a5549',
    fontSize: 15,
    textAlign: 'center',
    paddingVertical: 32,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#0a0a0a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: '#2a2a2a',
    maxHeight: '90%',
  },
  modalContent: {
    padding: 24,
    paddingBottom: 40,
    gap: 14,
  },
  closeBtn: {
    alignSelf: 'flex-end',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1c1c1c',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#8a8578',
    fontSize: 14,
    lineHeight: 16,
  },
  modalEmoji: {
    fontSize: 52,
    textAlign: 'center',
  },
  modalTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontSize: 26,
    color: '#e8e4de',
    textAlign: 'center',
    lineHeight: 34,
  },
  modalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    backgroundColor: '#1c1c1c',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  catChipText: {
    fontSize: 12,
    color: '#8a8578',
    fontWeight: '500',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#5a5549',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 4,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  nutrientChip: {
    backgroundColor: 'rgba(200,121,65,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(200,121,65,0.35)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  nutrientChipText: {
    fontSize: 12,
    color: '#c87941',
    fontWeight: '600',
  },
  benefitBox: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderLeftWidth: 3,
    borderLeftColor: '#c87941',
    borderRadius: 10,
    padding: 14,
  },
  benefitText: {
    fontSize: 15,
    color: '#e8e4de',
    lineHeight: 22,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  halfBox: {
    flex: 1,
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 10,
    padding: 12,
    gap: 6,
  },
  halfBoxRight: {},
  halfLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#5a5549',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  halfValue: {
    fontSize: 13,
    color: '#e8e4de',
    lineHeight: 19,
  },
  bestForChip: {
    backgroundColor: 'rgba(200,121,65,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(200,121,65,0.25)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  bestForText: {
    fontSize: 13,
    color: '#c87941',
    fontWeight: '600',
  },
  disclaimer: {
    fontSize: 12,
    color: '#5a5549',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 4,
  },
  buyBtn: {
    borderWidth: 1.5,
    borderColor: '#c87941',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  buyBtnText: {
    fontSize: 15,
    color: '#c87941',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  groceryBox: {
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
    backgroundColor: '#141414',
  },
  groceryBoxText: {
    fontSize: 14,
    color: '#8a8578',
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
