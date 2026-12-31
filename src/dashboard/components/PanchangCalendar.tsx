import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import {
  Calendar as CalendarIcon,
  ChevronRight,
  Sunrise,
  Sunset,
} from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { FONTS, monoText } from '../theme/tokens';
import { BentoCard } from '../theme/surfaces';
import { AppStore } from '../logic/useAppStore';
import {
  CUSTOM_EVENTS_STORAGE_KEY,
  DEFAULT_CUSTOM_EVENTS,
  INDIAN_FESTIVALS,
  getPanchangForDate,
} from '../../calendar/calendar';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function todayISOKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatISODate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTH_SHORT[m - 1] || ''} ${y}`;
}

// Today's panchang / festivals / custom events from the Calendar tool's own data
// (src/calendar) — replaces the dashboard's previous built-in calendar data.
export function useTodayCalendar() {
  const todayISO = todayISOKey();
  const panchang = useMemo(() => getPanchangForDate(todayISO), [todayISO]);
  const festivalsToday = useMemo(
    () => INDIAN_FESTIVALS.filter((f: any) => f.date === todayISO),
    [todayISO]
  );
  const nextFestival = useMemo(() => {
    let next: any = null;
    for (const f of INDIAN_FESTIVALS as any[]) {
      if (f.date >= todayISO && (!next || f.date < next.date)) next = f;
    }
    return next;
  }, [todayISO]);
  const [customToday, setCustomToday] = useState<any[]>([]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        try {
          const raw = await AsyncStorage.getItem(CUSTOM_EVENTS_STORAGE_KEY);
          if (!cancelled) {
            const parsed = raw ? JSON.parse(raw) : DEFAULT_CUSTOM_EVENTS;
            if (Array.isArray(parsed)) {
              // shortcut: drop legacy seeded dummy events by id, remove when old installs are gone
              setCustomToday(parsed.filter((e: any) => e.date === todayISO && !['evt-1', 'evt-2', 'evt-3', 'evt-4'].includes(e?.id)));
            }
          }
        } catch {
          // Keep empty on read failure
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [todayISO])
  );

  return {
    todayISO,
    panchang,
    festivalsToday,
    customToday,
    nextFestival,
    eventCount: festivalsToday.length + customToday.length,
  };
}

export const PanchangCalendar: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme } = useTheme();
  const compact = store.isCompactDensity;
  const { todayISO, panchang, festivalsToday, customToday, nextFestival } = useTodayCalendar();

  const d = new Date(`${todayISO}T00:00:00`);
  const full = `${DAY_SHORT[d.getDay()]}, ${d.getDate()} ${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
  const todayEvents = [
    ...festivalsToday.map((f: any) => ({ id: f.id, title: f.title, meta: f.festivalType, festival: true })),
    ...customToday.map((e: any) => ({ id: e.id, title: e.title, meta: e.startTime, festival: false })),
  ];

  return (
    <Pressable onPress={() => store.launchToolById('calendar')}>
      <BentoCard contentStyle={{ padding: compact ? 12 : 14, gap: compact ? 8 : 10 }}>
        <View style={styles.header}>
          <View style={styles.titleBtn}>
            <CalendarIcon size={16} color={theme.skyText} />
            <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>
              {full}
            </Text>
          </View>
          <View style={[styles.openPill, { backgroundColor: theme.skyBg, borderColor: theme.skyBorder }]}>
            <Text style={monoText({ fontSize: 9.5, color: theme.skyText })}>Calendar</Text>
            <ChevronRight size={12} color={theme.skyText} />
          </View>
        </View>

        <Text style={[styles.panchangLine, { color: theme.text }]}>
          {panchang.moonEmoji} {panchang.maas} {panchang.paksha} {panchang.tithiName} • {panchang.nakshatra}
        </Text>
        <Text style={[styles.metaLine, { color: theme.textMuted }]}>
          योग {panchang.yoga} • करण {panchang.karana}
        </Text>

        <View style={styles.chipsRow}>
          <View style={[styles.chip, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}>
            <Sunrise size={12} color={theme.amberText} />
            <Text style={[styles.chipText, { color: theme.textMuted }]}>{panchang.sunrise}</Text>
          </View>
          <View style={[styles.chip, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}>
            <Sunset size={12} color={theme.orangeText} />
            <Text style={[styles.chipText, { color: theme.textMuted }]}>{panchang.sunset}</Text>
          </View>
          <View style={[styles.chip, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}>
            <Text style={[styles.chipText, { color: theme.roseText }]}>राहुकाल {panchang.rahuKaal}</Text>
          </View>
        </View>

        {panchang.vrats?.length > 0 && (
          <View style={styles.chipsRow}>
            {panchang.vrats.map((v: any) => (
              <View key={v.id} style={[styles.vratPill, { backgroundColor: theme.orangeBg, borderColor: theme.orangeBorder }]}>
                <Text style={[styles.vratText, { color: theme.orangeText }]}>{v.label}</Text>
              </View>
            ))}
          </View>
        )}

        {todayEvents.length === 0 ? (
          <Text style={[styles.metaLine, { color: theme.textMuted }]}>
            No events today
            {nextFestival ? ` • Next: ${nextFestival.title} • ${formatISODate(nextFestival.date)}` : ''}
          </Text>
        ) : (
          <View style={{ gap: 4 }}>
            {todayEvents.slice(0, 3).map((ev) => (
              <Text key={ev.id} numberOfLines={1} style={[styles.eventLine, { color: theme.text }]}>
                {ev.festival ? '🪔' : '•'} {ev.title}
                {ev.meta ? <Text style={{ color: theme.textMuted }}> • {ev.meta}</Text> : null}
              </Text>
            ))}
            {todayEvents.length > 3 && (
              <Text style={[styles.metaLine, { color: theme.textMuted }]}>+{todayEvents.length - 3} more today</Text>
            )}
          </View>
        )}
      </BentoCard>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  title: { fontFamily: FONTS.sansExtraBold, fontSize: 14 },
  openPill: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  panchangLine: { fontFamily: FONTS.sansBold, fontSize: 12.5 },
  metaLine: { fontSize: 11 },
  chipsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 10, fontFamily: FONTS.sansSemiBold },
  vratPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  vratText: { fontSize: 10, fontFamily: FONTS.sansSemiBold },
  eventLine: { fontSize: 12, fontFamily: FONTS.sansMedium },
});
