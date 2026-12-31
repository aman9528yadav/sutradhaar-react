import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  CornerDownLeft,
  Flame,
  Sparkles,
  X,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useTheme } from '../theme/ThemeContext';
import { FONTS, monoText } from '../theme/tokens';
import { HeroSurface, LimeButton3D } from '../theme/surfaces';
import { AppStore } from '../logic/useAppStore';
import { useHistoryStore } from '../../history/HistoryStore';

interface Props {
  store: AppStore;
  onJumpCalendar?: () => void;
  onJumpFocus?: () => void;
}

export const HeroCommandDock: React.FC<Props> = ({ store, onJumpCalendar, onJumpFocus }) => {
  const { theme } = useTheme();
  const { items: historyItems } = useHistoryStore();
  const hasFestival = Boolean(store.activeTimelineDay.festival);

  return (
    <HeroSurface style={styles.wrap}>
      <View style={styles.metaRow}>
        <View style={styles.metaLeft}>
          <Text style={[styles.eyebrow, monoText({ color: theme.limeText })]}>
            GOOD DAY
          </Text>
          <Pressable
            onPress={() => router.push('/membership')}
            style={[styles.pill, { backgroundColor: theme.amberBg, borderColor: theme.amberBorder }]}
          >
            <Text style={[styles.pillText, monoText({ color: theme.amberText })]}>⚡ BASIC FREE</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={onJumpCalendar}
          style={[
            styles.festPill,
            {
              backgroundColor: hasFestival ? theme.orangeBg : theme.skyBg,
              borderColor: hasFestival ? theme.orangeBorder : theme.skyBorder,
            },
          ]}
        >
          <Text style={{ fontSize: 10 }}>{hasFestival ? '🪔' : '📅'}</Text>
          <Text
            numberOfLines={1}
            style={[
              styles.festText,
              monoText({ color: hasFestival ? theme.orangeText : theme.skyText }),
            ]}
          >
            {hasFestival ? store.activeTimelineDay.festival!.name : store.activeTimelineDay.label} •{' '}
            {store.allDayEvents.length} Ev
          </Text>
        </Pressable>
      </View>

      <View style={styles.greetRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.greeting, { color: theme.text }]}>{store.dynamicGreeting}</Text>
          <Text style={[styles.subGreet, { color: theme.textMuted }]}>
            Let&apos;s crush today&apos;s goals!{' '}
            <Text style={monoText({ color: theme.limeText, fontSize: 10 })}>
              • {store.liveFormattedTime}
            </Text>
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.cmdBox,
          { backgroundColor: theme.inputBg, borderColor: theme.borderStrong },
        ]}
      >
        <Sparkles size={16} color={theme.limeText} />
        <TextInput
          value={store.commandInput}
          onChangeText={store.setCommandInput}
          onSubmitEditing={store.handleCommandRun}
          placeholder='Ask or jump: "EMI", "Spent ₹200", "Khata"...'
          placeholderTextColor={theme.textSubtle}
          style={[styles.cmdInput, { color: theme.text }]}
          returnKeyType="go"
        />
        {Boolean(store.commandInput) && (
          <Pressable onPress={() => store.setCommandInput('')} hitSlop={8}>
            <X size={15} color={theme.textMuted} />
          </Pressable>
        )}
        <LimeButton3D onPress={store.handleCommandRun} contentStyle={styles.cmdBtn} radius={11}>
          {store.commandInput.trim() ? (
            <View style={styles.cmdBtnInner}>
              <CornerDownLeft size={12} color="#090B10" strokeWidth={2.5} />
              <Text style={styles.cmdBtnText}>
                {store.commandMatches[0] ? 'Launch' : 'Send'}
              </Text>
            </View>
          ) : (
            <ArrowUpRight size={16} color="#090B10" strokeWidth={2.5} />
          )}
        </LimeButton3D>
      </View>

      {store.commandMatches.length > 0 && (
        <View style={styles.chipsRow}>
          {store.commandMatches.map((m, idx) => {
            const Icon = m.icon;
            const isTop = idx === 0;
            return (
              <Pressable
                key={m.id}
                onPress={() => {
                  store.launchToolById(m.id);
                  store.setCommandInput('');
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isTop ? '#A3E635' : theme.limeBg,
                    borderColor: isTop ? '#84CC16' : theme.limeBorder,
                  },
                ]}
              >
                <Icon size={12} color={isTop ? '#090B10' : theme.limeText} />
                <Text style={[styles.chipText, { color: isTop ? '#090B10' : theme.limeText }]}>
                  {m.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.progressWrap}>
        <View style={styles.progressHeader}>
          <Text style={[monoText({ color: theme.textMuted, fontSize: 9.5 })]}>
            DAILY GOAL • {store.completedHabitsCount}/{store.habits.length} HABITS
          </Text>
          <Text style={[monoText({ color: theme.limeText, fontSize: 9.5, fontFamily: FONTS.monoExtraBold })]}>
            {store.dailyProgressPct}%
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: theme.surfaceHover }]}>
          <LinearGradient
            colors={['#A3E635', '#34D399', '#22D3EE']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.fill, { width: `${store.dailyProgressPct}%` }]}
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <Pressable
          onPress={onJumpCalendar}
          style={[styles.statPill, { backgroundColor: theme.amberBg, borderColor: theme.amberBorder }]}
        >
          <View style={styles.statTop}>
            <Flame size={14} color={theme.amberText} fill={theme.amberText} />
            <Text style={monoText({ color: theme.amberText, fontSize: 13, fontFamily: FONTS.monoExtraBold })}>
              4
            </Text>
          </View>
          <Text style={[styles.statLabel, { color: theme.textMuted }]}>Day Streak</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/history')}
          style={[styles.statPill, { backgroundColor: theme.roseBg, borderColor: theme.roseBorder }]}
        >
          <View style={styles.statTop}>
            <Clock size={14} color={theme.roseText} />
            <Text style={monoText({ color: theme.roseText, fontSize: 13, fontFamily: FONTS.monoExtraBold })}>
              {historyItems.length}
            </Text>
          </View>
          <Text style={[styles.statLabel, { color: theme.textMuted }]}>Total History</Text>
        </Pressable>

        <Pressable
          onPress={() => store.launchToolById('timer')}
          style={[styles.statPill, { backgroundColor: theme.roseBg, borderColor: theme.roseBorder }]}
        >
          <View style={styles.statTop}>
            <Clock size={14} color={theme.roseText} />
            <Text style={monoText({ color: theme.roseText, fontSize: 13, fontFamily: FONTS.monoExtraBold })}>
              {store.timerLaunchCount}
            </Text>
          </View>
          <Text style={[styles.statLabel, { color: theme.textMuted }]}>Timer Opens</Text>
        </Pressable>

        <Pressable
          onPress={onJumpFocus}
          style={[styles.statPill, { backgroundColor: theme.limeBg, borderColor: theme.limeBorder }]}
        >
          <View style={styles.statTop}>
            <CheckCircle2 size={14} color={theme.limeText} />
            <Text style={monoText({ color: theme.limeText, fontSize: 13, fontFamily: FONTS.monoExtraBold })}>
              {store.totalDoneCount}
            </Text>
          </View>
          <Text style={[styles.statLabel, { color: theme.textMuted }]}>Done</Text>
        </Pressable>
      </View>
    </HeroSurface>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  metaLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eyebrow: { fontSize: 9.5, letterSpacing: 0.4 },
  pill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  pillText: { fontSize: 8.5 },
  festPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1, maxWidth: 170 },
  festText: { fontSize: 9, flexShrink: 1 },
  greetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  greeting: { fontFamily: FONTS.sansExtraBold, fontSize: 20, letterSpacing: -0.4 },
  subGreet: { fontFamily: FONTS.sans, fontSize: 11, marginTop: 2 },
  cmdBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 16, paddingLeft: 12, paddingRight: 6, paddingVertical: 6 },
  cmdInput: { flex: 1, fontFamily: FONTS.sansMedium, fontSize: 12, paddingVertical: 2 },
  cmdBtn: { height: 32, paddingHorizontal: 10 },
  cmdBtnInner: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cmdBtnText: { fontFamily: FONTS.monoExtraBold, fontSize: 10, color: '#090B10' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1 },
  chipText: { fontFamily: FONTS.sansExtraBold, fontSize: 11 },
  progressWrap: { gap: 5 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  track: { height: 6, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statPill: { flex: 1, borderRadius: 16, borderWidth: 1, paddingVertical: 8, alignItems: 'center' },
  statTop: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statLabel: { fontFamily: FONTS.sansBold, fontSize: 9.5, marginTop: 2 },
});
