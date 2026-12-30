import React, { useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Sunrise,
  Sunset,
} from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { FONTS, monoText } from '../theme/tokens';
import { BentoCard, LimeButton3D } from '../theme/surfaces';
import { AppStore } from '../logic/useAppStore';
import { EventCategory, TimelineDay } from '../logic/panchangData';

const ITEM_WIDTH = 66;
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const PanchangCalendar: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme, isDark } = useTheme();
  const listRef = useRef<FlatList<TimelineDay>>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('07:00 PM');
  const [category, setCategory] = useState<EventCategory>('Personal');

  const day = store.activeTimelineDay;
  const compact = store.isCompactDensity;

  const todayParts = store.TODAY_ISO.split('-');
  const todayNum = String(Number(todayParts[2]));
  const todayMonth = MONTH_SHORT[Number(todayParts[1]) - 1] || '';

  const jumpToToday = () => {
    store.setSelectedDateIso(store.TODAY_ISO);
    listRef.current?.scrollToIndex({
      index: store.todayIndex,
      animated: true,
      viewPosition: 0.5,
    });
  };

  const scrollBy = (delta: number) => {
    const currentIdx = store.timelineDays.findIndex((d) => d.iso === store.selectedDateIso);
    const nextIdx = Math.max(0, Math.min(store.timelineDays.length - 1, currentIdx + delta));
    const target = store.timelineDays[nextIdx];
    store.setSelectedDateIso(target.iso);
    listRef.current?.scrollToIndex({ index: nextIdx, animated: true, viewPosition: 0.5 });
  };

  const submitEvent = () => {
    if (!title.trim()) return;
    store.addEvent(title, time, category);
    setTitle('');
    setShowAdd(false);
  };

  const catColor = (cat: EventCategory) => {
    if (cat === 'Work') return { bg: theme.skyBg, fg: theme.skyText, bd: theme.skyBorder };
    if (cat === 'Festival') return { bg: theme.orangeBg, fg: theme.orangeText, bd: theme.orangeBorder };
    if (cat === 'Reminder') return { bg: theme.roseBg, fg: theme.roseText, bd: theme.roseBorder };
    return { bg: theme.limeBg, fg: theme.limeText, bd: theme.limeBorder };
  };

  return (
    <BentoCard contentStyle={{ padding: compact ? 12 : 14, gap: compact ? 8 : 12 }}>
      <View style={styles.header}>
        <Pressable onPress={() => store.launchToolById('calendar')} style={styles.titleBtn}>
          <CalendarIcon size={16} color={theme.skyText} />
          <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>
            {day.full}
          </Text>
        </Pressable>

        <View style={styles.controls}>
          <Pressable
            onPress={jumpToToday}
            style={[
              styles.todayBtn,
              {
                backgroundColor:
                  store.selectedDateIso !== store.TODAY_ISO ? '#A3E635' : theme.limeBg,
                borderColor: theme.limeBorder,
              },
            ]}
          >
            <Text
              style={monoText({
                fontSize: 9.5,
                color: store.selectedDateIso !== store.TODAY_ISO ? '#090B10' : theme.limeText,
              })}
              >Today • {todayNum} {todayMonth}</Text>
          </Pressable>

          <Pressable
            onPress={() => scrollBy(-3)}
            style={[styles.arrowBtn, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
          >
            <ChevronLeft size={14} color={theme.textMuted} />
          </Pressable>
          <Pressable
            onPress={() => scrollBy(3)}
            style={[styles.arrowBtn, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
          >
            <ChevronRight size={14} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={store.timelineDays}
        keyExtractor={(item) => item.iso}
        horizontal
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={store.todayIndex}
        getItemLayout={(_, index) => ({
          length: ITEM_WIDTH,
          offset: ITEM_WIDTH * index,
          index,
        })}
        snapToInterval={ITEM_WIDTH}
        decelerationRate="fast"
        contentContainerStyle={{ gap: 6 }}
        renderItem={({ item }) => {
          const active = store.selectedDateIso === item.iso;
          const evCount =
            item.events.length + (store.extraEvents[item.iso]?.length || 0);
          return (
            <Pressable
              onPress={() => store.setSelectedDateIso(item.iso)}
              style={[
                styles.dayCard,
                {
                  backgroundColor: active
                    ? '#A3E635'
                    : item.isToday
                    ? theme.limeBg
                    : theme.surfaceSubtle,
                  borderColor: active
                    ? '#84CC16'
                    : item.isToday
                    ? theme.limeBorder
                    : 'transparent',
                },
              ]}
            >
              {Boolean(item.festival) && (
                <View
                  style={[
                    styles.festDot,
                    { backgroundColor: active ? '#090B10' : '#F59E0B' },
                  ]}
                />
              )}
              <Text
                style={[
                  styles.dayLabel,
                  { color: active ? '#090B10' : theme.textMuted },
                ]}
              >
                {item.label}
              </Text>
              <Text
                style={monoText({
                  fontSize: 14,
                  fontFamily: FONTS.monoExtraBold,
                  color: active ? '#090B10' : theme.text,
                })}
              >
                {item.num}
              </Text>
              <Text
                style={monoText({
                  fontSize: 8,
                  color: active ? 'rgba(9,11,16,0.8)' : theme.textMuted,
                })}
              >
                {item.month.toUpperCase()}
              </Text>
              <View
                style={[
                  styles.evBadge,
                  {
                    backgroundColor: active
                      ? 'rgba(9,11,16,0.14)'
                      : evCount > 0
                      ? theme.skyBg
                      : theme.cardBorder,
                  },
                ]}
              >
                <Text
                  style={monoText({
                    fontSize: 7.5,
                    color: active ? '#090B10' : evCount > 0 ? theme.skyText : theme.textMuted,
                  })}
                >
                  {evCount} ev
                </Text>
              </View>
            </Pressable>
          );
        }}
      />

      <View style={[styles.panchangBox, { backgroundColor: theme.amberBg, borderColor: theme.amberBorder }]}>
        <View style={styles.panchangTop}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <Text style={{ fontSize: 14 }}>🕉️</Text>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={[styles.tithi, { color: theme.amberText }]}>
                {day.panchang.tithi}
              </Text>
              <Text numberOfLines={1} style={[styles.nak, { color: theme.textMuted }]}>
                Nakshatra: <Text style={{ color: theme.text }}>{day.panchang.nakshatra}</Text>
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => store.setPanchangExpanded((e) => !e)}
            style={[styles.panchangToggle, { borderColor: theme.amberBorder }]}
          >
            <Text style={monoText({ fontSize: 9, color: theme.amberText })}>PANCHANG</Text>
            {store.panchangExpanded ? (
              <ChevronUp size={12} color={theme.amberText} />
            ) : (
              <ChevronDown size={12} color={theme.amberText} />
            )}
          </Pressable>
        </View>

        <View style={[styles.panchangGrid, { borderTopColor: theme.amberBorder }]}>
          <View style={{ flex: 1 }}>
            <Text style={monoText({ fontSize: 8.5, color: theme.textMuted })}>ABHIJIT MUHURAT</Text>
            <Text style={monoText({ fontSize: 9.5, color: theme.limeText })}>{day.panchang.muhurat}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={monoText({ fontSize: 8.5, color: theme.textMuted })}>RAHU KAAL</Text>
            <Text style={monoText({ fontSize: 9.5, color: theme.roseText })}>{day.panchang.rahuKaal}</Text>
          </View>
        </View>

        {store.panchangExpanded && (
          <View style={[styles.panchangGrid, { borderTopColor: theme.amberBorder }]}>
            <View style={{ flex: 1 }}>
              <Text style={monoText({ fontSize: 8, color: theme.textMuted })}>PAKSHA</Text>
              <Text style={monoText({ fontSize: 9.5, color: theme.amberText })}>{day.panchang.paksha}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Sunrise size={10} color={theme.amberText} />
                <Text style={monoText({ fontSize: 8, color: theme.textMuted })}>SUNRISE</Text>
              </View>
              <Text style={monoText({ fontSize: 9.5, color: theme.text })}>{day.panchang.sunrise}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Sunset size={10} color={theme.orangeText} />
                <Text style={monoText({ fontSize: 8, color: theme.textMuted })}>SUNSET</Text>
              </View>
              <Text style={monoText({ fontSize: 9.5, color: theme.text })}>{day.panchang.sunset}</Text>
            </View>
          </View>
        )}
      </View>

      {day.festival ? (
        <View style={[styles.festBanner, { backgroundColor: theme.orangeBg, borderColor: theme.orangeBorder }]}>
          <Text style={{ fontSize: 16 }}>🪔</Text>
          <View style={{ flex: 1 }}>
            <View style={styles.festBannerTop}>
              <Text numberOfLines={1} style={[styles.festName, { color: theme.orangeText }]}>
                {day.festival.name}
              </Text>
              <Text style={[styles.festBadge, monoText({ color: theme.orangeText, fontSize: 8 })]}>
                {day.festival.badge}
              </Text>
            </View>
            <Text style={[styles.festNote, { color: theme.textMuted }]}>{day.festival.note}</Text>
          </View>
        </View>
      ) : (
        <View style={[styles.noFest, { backgroundColor: theme.surfaceSubtle }]}>
          <Text style={{ fontSize: 10, color: theme.textMuted }}>
            🪔 No major festival on {day.full}
          </Text>
          <Text style={monoText({ fontSize: 9, color: theme.amberText })}>Regular Tithi</Text>
        </View>
      )}

      <View style={styles.evHeader}>
        <Text style={monoText({ fontSize: 9.5, color: theme.textMuted })}>
          EVENTS ({store.activeDayEvents.length}/{store.allDayEvents.length})
        </Text>
        <Pressable onPress={() => setShowAdd((s) => !s)}>
          <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 10.5, color: theme.skyText }}>
            {showAdd ? 'Cancel' : '+ Add Event'}
          </Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 5 }}>
        {(['All', 'Work', 'Personal', 'Festival', 'Reminder'] as const).map((cat) => {
          const active = store.eventCategoryFilter === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => store.setEventCategoryFilter(cat)}
              style={[
                styles.catPill,
                {
                  backgroundColor: active ? theme.skyBg : theme.surfaceSubtle,
                  borderColor: active ? theme.skyBorder : 'transparent',
                },
              ]}
            >
              <Text style={monoText({ fontSize: 9, color: active ? theme.skyText : theme.textMuted })}>
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {showAdd && (
        <View style={[styles.composer, { backgroundColor: theme.inputBg, borderColor: theme.skyBorder }]}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={`Event on ${day.num} ${day.month}...`}
            placeholderTextColor={theme.textSubtle}
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
          <View style={styles.composerRow}>
            <TextInput
              value={time}
              onChangeText={setTime}
              style={[styles.timeInput, monoText({ color: theme.text }), { borderColor: theme.border }]}
            />
            <Pressable
              onPress={() => {
                const order: EventCategory[] = ['Personal', 'Work', 'Festival', 'Reminder'];
                setCategory(order[(order.indexOf(category) + 1) % order.length]);
              }}
              style={[styles.catSwitch, { borderColor: theme.border }]}
            >
              <Text style={{ fontFamily: FONTS.sansBold, fontSize: 10, color: theme.text }}>
                {category}
              </Text>
            </Pressable>
            <LimeButton3D onPress={submitEvent} contentStyle={{ paddingHorizontal: 12, paddingVertical: 6 }} radius={9}>
              <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 10.5, color: '#090B10' }}>
                Save
              </Text>
            </LimeButton3D>
          </View>
        </View>
      )}

      {store.activeDayEvents.length === 0 ? (
        <Text style={{ fontSize: 10.5, color: theme.textMuted, textAlign: 'center', paddingVertical: 6 }}>
          No events on this date.
        </Text>
      ) : (
        store.activeDayEvents.map((ev) => {
          const done = Boolean(store.completedEventIds[ev.id]);
          const badge = catColor(ev.category);
          return (
            <Pressable
              key={ev.id}
              onPress={() => store.toggleEventDone(ev)}
              style={[styles.evRow, { backgroundColor: theme.surfaceSubtle }]}
            >
              <View style={styles.evLeft}>
                <View
                  style={[
                    styles.check,
                    {
                      backgroundColor: done ? '#84CC16' : 'transparent',
                      borderColor: done ? '#84CC16' : isDark ? '#64748B' : '#94A3B8',
                    },
                  ]}
                >
                  {done && <Check size={10} color="#FFFFFF" strokeWidth={3} />}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.evTitle,
                    {
                      color: done ? theme.textSubtle : theme.text,
                      textDecorationLine: done ? 'line-through' : 'none',
                    },
                  ]}
                >
                  {ev.title}
                </Text>
              </View>
              <View style={styles.evRight}>
                <Text style={monoText({ fontSize: 9, color: theme.textMuted })}>{ev.time}</Text>
                <View style={[styles.evCat, { backgroundColor: badge.bg, borderColor: badge.bd }]}>
                  <Text style={monoText({ fontSize: 8, color: badge.fg })}>{ev.category}</Text>
                </View>
              </View>
            </Pressable>
          );
        })
      )}
    </BentoCard>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  titleBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  title: { fontFamily: FONTS.sansExtraBold, fontSize: 12 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  todayBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  arrowBtn: { padding: 4, borderRadius: 8, borderWidth: 1 },
  dayCard: { width: 60, borderRadius: 12, borderWidth: 1, paddingVertical: 8, alignItems: 'center' },
  festDot: { position: 'absolute', top: 6, right: 6, width: 6, height: 6, borderRadius: 3 },
  dayLabel: { fontFamily: FONTS.sansExtraBold, fontSize: 8, letterSpacing: 0.4 },
  evBadge: { paddingHorizontal: 6, borderRadius: 999, marginTop: 3 },
  panchangBox: { borderRadius: 16, borderWidth: 1, padding: 10, gap: 8 },
  panchangTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  tithi: { fontFamily: FONTS.sansExtraBold, fontSize: 11 },
  nak: { fontSize: 10 },
  panchangToggle: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 7, borderWidth: 1 },
  panchangGrid: { flexDirection: 'row', gap: 8, borderTopWidth: 1, paddingTop: 7 },
  festBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 10, borderRadius: 14, borderWidth: 1 },
  festBannerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  festName: { fontFamily: FONTS.sansExtraBold, fontSize: 12, flex: 1 },
  festBadge: { paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5, overflow: 'hidden' },
  festNote: { fontSize: 10, marginTop: 2 },
  noFest: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12 },
  evHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  catPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  composer: { borderRadius: 14, borderWidth: 1, padding: 10, gap: 8 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, fontSize: 11 },
  composerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeInput: { width: 82, borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, fontSize: 10 },
  catSwitch: { flex: 1, borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, alignItems: 'center' },
  evRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  evLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  check: { width: 16, height: 16, borderRadius: 5, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  evTitle: { fontFamily: FONTS.sansBold, fontSize: 11, flex: 1 },
  evRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  evCat: { paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5, borderWidth: 1 },
});
