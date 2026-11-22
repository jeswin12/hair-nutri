import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function DailyScienceScreen() {
  const router = useRouter();
  const [nutrients, setNutrients] = useState([]);

  useEffect(() => {
    AsyncStorage.getItem('nutritionPlan').then((raw) => {
      if (raw) {
        const plan = JSON.parse(raw);
        if (plan.keyNutrients) setNutrients(plan.keyNutrients);
      }
    });
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Ionicons name="arrow-back" size={22} color="#e8e4de" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>The Science</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.lead}>
          Key nutrients powering your plan and what they do for your hair.
        </Text>

        {nutrients.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Generate your nutrition plan to see the science behind it.
            </Text>
          </View>
        ) : (
          nutrients.map((n, i) => (
            <View
              key={i}
              style={[styles.section, i < nutrients.length - 1 && styles.sectionBorder]}
            >
              <Text style={styles.sectionHeading}>{n.name}</Text>
              <Text style={styles.sectionBody}>{n.reason}</Text>
              {n.foods?.length > 0 && (
                <View style={styles.pillRow}>
                  {n.foods.map((f, fi) => (
                    <View key={fi} style={styles.pill}>
                      <Text style={styles.pillText}>{f}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))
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
    gap: 10,
    paddingBottom: 24,
  },
  sectionBorder: {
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
    gap: 6,
    marginTop: 2,
  },
  pill: {
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: {
    fontSize: 12,
    color: '#8a8578',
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
