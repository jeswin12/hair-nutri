import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePurchase } from './context/PurchaseContext';

// ── Constants ────────────────────────────────────────────────────────────────

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const ITEM_HEIGHT = 48;

const PREFS = [
  {
    key: 'morning',
    label: 'Morning Hair Nudge 🌿',
    description: 'Daily food reminder',
    defaultHour: 8,
    defaultMinute: 0,
    storageHourKey: 'pref_morning_hour',
    storageMinuteKey: 'pref_morning_minute',
  },
  {
    key: 'evening',
    label: 'Evening Hair Check-in 🌙',
    description: 'Daily evening reminder',
    defaultHour: 18,
    defaultMinute: 0,
    storageHourKey: 'pref_evening_hour',
    storageMinuteKey: 'pref_evening_minute',
  },
  {
    key: 'grocery_fri',
    label: 'Weekly Grocery Reminder 🛒 (Fri)',
    description: 'Plan your weekend shop',
    defaultHour: 18,
    defaultMinute: 0,
    storageHourKey: 'pref_grocery_fri_hour',
    storageMinuteKey: 'pref_grocery_fri_minute',
  },
  {
    key: 'grocery_sat',
    label: 'Weekly Grocery Reminder 🛒 (Sat)',
    description: 'Weekend shopping reminder',
    defaultHour: 10,
    defaultMinute: 0,
    storageHourKey: 'pref_grocery_sat_hour',
    storageMinuteKey: 'pref_grocery_sat_minute',
  },
  {
    key: 'grocery_sun',
    label: 'Weekly Grocery Reminder 🛒 (Sun)',
    description: 'Last chance to stock up',
    defaultHour: 9,
    defaultMinute: 0,
    storageHourKey: 'pref_grocery_sun_hour',
    storageMinuteKey: 'pref_grocery_sun_minute',
  },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

// 24h hour → { displayHour (1-12), period ('AM'|'PM') }
function from24(hour24) {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const displayHour = hour24 % 12 || 12;
  return { displayHour, period };
}

// displayHour (1-12) + period → 24h hour
function to24(displayHour, period) {
  if (period === 'AM') return displayHour === 12 ? 0 : displayHour;
  return displayHour === 12 ? 12 : displayHour + 12;
}

function formatTime(hour24, minute) {
  const { displayHour, period } = from24(hour24);
  return `${displayHour}:${String(minute).padStart(2, '0')} ${period}`;
}

// ── Column scroll picker ──────────────────────────────────────────────────────

function PickerColumn({ items, selectedIndex, onSelect, renderLabel }) {
  const scrollRef = useRef(null);

  function handleScroll(e) {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.round(y / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(idx, items.length - 1));
    if (clamped !== selectedIndex) onSelect(clamped);
  }

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.column}
      contentContainerStyle={{ paddingVertical: ITEM_HEIGHT }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_HEIGHT}
      decelerationRate="fast"
      onMomentumScrollEnd={handleScroll}
      onScrollEndDrag={handleScroll}
      contentOffset={{ x: 0, y: selectedIndex * ITEM_HEIGHT }}
    >
      {items.map((item, idx) => {
        const isSelected = idx === selectedIndex;
        return (
          <TouchableOpacity
            key={idx}
            style={[styles.columnItem, isSelected && styles.columnItemSelected]}
            onPress={() => {
              onSelect(idx);
              scrollRef.current?.scrollTo({ y: idx * ITEM_HEIGHT, animated: true });
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.columnItemText, isSelected && styles.columnItemTextSelected]}>
              {renderLabel ? renderLabel(item) : String(item)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

// ── Time picker modal ─────────────────────────────────────────────────────────

function TimePickerModal({ visible, hour24, minute, onConfirm, onDismiss }) {
  const { displayHour, period: initPeriod } = from24(hour24);

  const [selHourIdx, setSelHourIdx] = useState(HOURS.indexOf(displayHour) === -1 ? 0 : HOURS.indexOf(displayHour));
  const [selMinIdx, setSelMinIdx] = useState(MINUTES.indexOf(minute) === -1 ? 0 : MINUTES.indexOf(minute));
  const [period, setPeriod] = useState(initPeriod);

  // Re-sync when modal opens for a different pref
  React.useEffect(() => {
    if (visible) {
      const { displayHour: dh, period: p } = from24(hour24);
      setSelHourIdx(Math.max(0, HOURS.indexOf(dh)));
      setSelMinIdx(Math.max(0, MINUTES.indexOf(minute)));
      setPeriod(p);
    }
  }, [visible, hour24, minute]);

  function confirm() {
    const h24 = to24(HOURS[selHourIdx], period);
    onConfirm(h24, MINUTES[selMinIdx]);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onDismiss}>
        <TouchableOpacity activeOpacity={1} style={styles.modalCard}>
          <Text style={styles.modalTitle}>Set Time</Text>

          {/* ── Columns ── */}
          <View style={styles.columnsRow}>
            {/* Hours */}
            <View style={styles.columnWrap}>
              <Text style={styles.columnLabel}>Hour</Text>
              <PickerColumn
                items={HOURS}
                selectedIndex={selHourIdx}
                onSelect={setSelHourIdx}
              />
            </View>

            <Text style={styles.columnSep}>:</Text>

            {/* Minutes */}
            <View style={styles.columnWrap}>
              <Text style={styles.columnLabel}>Min</Text>
              <PickerColumn
                items={MINUTES}
                selectedIndex={selMinIdx}
                onSelect={setSelMinIdx}
                renderLabel={(m) => String(m).padStart(2, '0')}
              />
            </View>

            {/* AM / PM */}
            <View style={styles.periodWrap}>
              <Text style={styles.columnLabel}>  </Text>
              <View style={styles.periodToggle}>
                {['AM', 'PM'].map((p) => (
                  <TouchableOpacity
                    key={p}
                    style={[styles.periodBtn, period === p && styles.periodBtnActive]}
                    onPress={() => setPeriod(p)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.periodBtnText, period === p && styles.periodBtnTextActive]}>
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* ── Selection highlight bar ── */}
          <View style={styles.selectionBar} pointerEvents="none" />

          {/* ── Actions ── */}
          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onDismiss} activeOpacity={0.7}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.confirmBtn} onPress={confirm} activeOpacity={0.85}>
              <Text style={styles.confirmBtnText}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// ── Screen ───────────────────────────────────────────────────────────────────

export default function NotificationPreferencesScreen() {
  const router = useRouter();
  const { isPremium, isLoadingPurchase } = usePurchase();
  // 'from=quiz' is set by quiz.tsx; absence means we arrived from Profile
  const { from } = useLocalSearchParams();
  const fromQuiz = from === 'quiz';

  const [times, setTimes] = useState(() =>
    Object.fromEntries(PREFS.map((p) => [p.key, { hour: p.defaultHour, minute: p.defaultMinute }]))
  );
  const [openPicker, setOpenPicker] = useState(null); // key string or null

  const activePref = PREFS.find((p) => p.key === openPicker);

  function handleConfirm(hour, minute) {
    setTimes((prev) => ({ ...prev, [openPicker]: { hour, minute } }));
    setOpenPicker(null);
  }

  async function saveAndNavigate(useDefaults = false) {
    const toSave = useDefaults
      ? Object.fromEntries(PREFS.map((p) => [p.key, { hour: p.defaultHour, minute: p.defaultMinute }]))
      : times;

    const pairs = PREFS.flatMap((p) => [
      [p.storageHourKey, String(toSave[p.key].hour)],
      [p.storageMinuteKey, String(toSave[p.key].minute)],
    ]);

    // Clear scheduling flags so notifications reschedule with new times
    await Promise.all([
      ...pairs.map(([k, v]) => AsyncStorage.setItem(k, v)),
      AsyncStorage.removeItem('notifications_scheduled'),
      AsyncStorage.removeItem('grocery_notification_scheduled'),
    ]);

    if (fromQuiz) {
      router.replace('/plan-results');
    } else {
      router.back();
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Set Your Reminders ⏰</Text>
        <Text style={styles.subtitle}>
          {isPremium
            ? 'We\'ll remind you to eat your hair foods at the right time'
            : 'Upgrade to Pro to customize your reminders'}
        </Text>

        {PREFS.map((pref) => {
          const { hour, minute } = times[pref.key];
          return (
            <View key={pref.key} style={[styles.card, !isPremium && styles.cardLocked]}>
              <View style={styles.cardHeader}>
                <View style={styles.cardText}>
                  <Text style={[styles.cardLabel, !isPremium && styles.cardLabelLocked]}>{pref.label}</Text>
                  <Text style={styles.cardDescription}>{pref.description}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.timePill, !isPremium && styles.timePillLocked]}
                  onPress={() => isPremium ? setOpenPicker(pref.key) : router.push('/paywall')}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.timePillText, !isPremium && styles.timePillTextLocked]}>
                    {isPremium ? formatTime(hour, minute) : '🔒'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        <TouchableOpacity
          style={styles.saveBtn}
          onPress={() => saveAndNavigate(false)}
          activeOpacity={0.85}
        >
          <Text style={styles.saveBtnText}>Save & See My Plan →</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.skipBtn}
          onPress={() => saveAndNavigate(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.skipBtnText}>Skip, use defaults →</Text>
        </TouchableOpacity>

        <Text style={styles.settingsNote}>You can change these anytime in your Profile</Text>
      </ScrollView>

      {/* ── Time picker modal ── */}
      <TimePickerModal
        visible={openPicker !== null}
        hour24={activePref ? times[activePref.key].hour : 8}
        minute={activePref ? times[activePref.key].minute : 0}
        onConfirm={handleConfirm}
        onDismiss={() => setOpenPicker(null)}
      />
    </SafeAreaView>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a0a0a' },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 48,
    gap: 16,
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#c87941',
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#8a8578',
    lineHeight: 20,
    marginBottom: 8,
  },

  // ── Cards
  card: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 14,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardText: { flex: 1, gap: 3 },
  cardLabel: { fontSize: 15, fontWeight: '600', color: '#e8e4de' },
  cardLocked: { opacity: 0.5 },
  cardLabelLocked: { color: '#8a8578' },
  cardDescription: { fontSize: 12, color: '#8a8578' },

  timePillLocked: { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: '#3a3a3a' },
  timePillTextLocked: { color: '#5a5549', fontSize: 16 },
  timePill: {
    backgroundColor: 'rgba(200,121,65,0.15)',
    borderWidth: 1.5,
    borderColor: '#c87941',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  timePillText: { fontSize: 14, fontWeight: '700', color: '#c87941' },

  // ── Buttons
  saveBtn: {
    backgroundColor: '#c87941',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: '#0a0a0a', letterSpacing: 0.3 },
  skipBtn: { alignItems: 'center', paddingVertical: 8 },
  skipBtnText: { fontSize: 14, color: '#8a8578', fontWeight: '500' },
  settingsNote: { fontSize: 11, color: '#5a5549', textAlign: 'center', marginTop: -4 },

  // ── Modal overlay
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: 320,
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 20,
    padding: 24,
    gap: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#e8e4de',
    textAlign: 'center',
  },

  // ── Columns row
  columnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: ITEM_HEIGHT * 3,
  },
  columnWrap: { alignItems: 'center', gap: 4 },
  columnLabel: { fontSize: 11, color: '#8a8578', fontWeight: '600', letterSpacing: 0.5 },
  column: {
    width: 72,
    height: ITEM_HEIGHT * 3,
  },
  columnItem: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  columnItemSelected: {
    backgroundColor: 'rgba(200,121,65,0.18)',
  },
  columnItemText: {
    fontSize: 22,
    color: '#4a4540',
    fontWeight: '500',
  },
  columnItemTextSelected: {
    color: '#c87941',
    fontWeight: '700',
  },
  columnSep: {
    fontSize: 24,
    color: '#c87941',
    fontWeight: '700',
    marginTop: 16,
    paddingHorizontal: 2,
  },

  // ── AM/PM toggle
  periodWrap: { alignItems: 'center', gap: 4, marginLeft: 8 },
  periodToggle: {
    gap: 8,
    justifyContent: 'center',
    height: ITEM_HEIGHT * 3,
  },
  periodBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#2a2a2a',
  },
  periodBtnActive: {
    backgroundColor: 'rgba(200,121,65,0.18)',
    borderColor: '#c87941',
  },
  periodBtnText: { fontSize: 14, color: '#4a4540', fontWeight: '600' },
  periodBtnTextActive: { color: '#c87941' },

  // ── Selection highlight (decorative center bar)
  selectionBar: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: 24 + 20 + 20 + 16 + ITEM_HEIGHT, // modalTitle + gap + label + gap + one item
    height: ITEM_HEIGHT,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(200,121,65,0.25)',
    pointerEvents: 'none',
  },

  // ── Modal actions
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  cancelBtnText: { fontSize: 15, color: '#8a8578', fontWeight: '600' },
  confirmBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#c87941',
  },
  confirmBtnText: { fontSize: 15, color: '#0a0a0a', fontWeight: '700' },
});
