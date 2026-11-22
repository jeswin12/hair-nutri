import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function WeeklySummaryScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.screenTitle}>This Week's Hair Foods</Text>

        <View style={styles.card}>
          <Text style={styles.cardEmoji}>🛒</Text>
          <Text style={styles.cardText}>Your weekly grocery summary will appear here</Text>
        </View>

        <Text style={styles.footnote}>
          7 personalized foods per week based on your profile
        </Text>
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
  card: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  cardEmoji: {
    fontSize: 36,
  },
  cardText: {
    fontSize: 15,
    color: '#e8e4de',
    textAlign: 'center',
    lineHeight: 22,
  },
  footnote: {
    fontSize: 13,
    color: '#8a8578',
    textAlign: 'center',
    lineHeight: 20,
  },
});
