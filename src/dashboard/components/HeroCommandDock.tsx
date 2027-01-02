import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  CheckCircle2,
  Clock,
  Flame,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { STORAGE_KEY as MEMBERSHIP_STORAGE_KEY } from '../../membership/utils';
import { useTheme } from '../theme/ThemeContext';
import { FONTS, monoText } from '../theme/tokens';
import { HeroSurface } from '../theme/surfaces';
import { AppStore } from '../logic/useAppStore';
import { useHistoryStore } from '../../history/HistoryStore';
import { useTodayCalendar } from './PanchangCalendar';

interface Props {
  store: AppStore;
  onJumpCalendar?: () => void;
  onJumpFocus?: () => void;
}

const AnimatedFlame: React.FC = () => {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.18, { duration: 600, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.95, { duration: 550, easing: Easing.inOut(Easing.ease) }),
        withTiming(1.08, { duration: 450, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    rotate.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 500, easing: Easing.inOut(Easing.ease) }),
        withTiming(8, { duration: 500, easing: Easing.inOut(Easing.ease) }),
        withTiming(-4, { duration: 400, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 400, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [scale, rotate]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Flame size={16} color="#EA580C" fill="#FB923C" />
    </Animated.View>
  );
};

export const HeroCommandDock: React.FC<Props> = ({ store, onJumpCalendar, onJumpFocus }) => {
  const { theme } = useTheme();
  const { items: historyItems } = useHistoryStore();
  const { festivalsToday, eventCount } = useTodayCalendar();
  const festival = festivalsToday[0];
  const hasFestival = Boolean(festival);
  const [profileName, setProfileName] = useState<string>('');
  const [planId, setPlanId] = useState<'starter' | 'pro' | 'max'>('starter');

  useFocusEffect(
    useCallback(() => {
      Promise.all([
        AsyncStorage.getItem('@sutradhaar_last_session'),
        AsyncStorage.getItem(MEMBERSHIP_STORAGE_KEY),
      ])
        .then(([sessionRaw, membershipRaw]) => {
          if (sessionRaw) {
            const s = JSON.parse(sessionRaw);
            const rawName = String(s?.name || s?.email?.split('@')?.[0] || '').trim();
            setProfileName(rawName ? rawName.split(' ')[0] : '');
          } else {
            setProfileName('');
          }
          if (membershipRaw) {
            const m = JSON.parse(membershipRaw);
            const pid = String(m?.activePlanId || 'starter').toLowerCase();
            if (pid === 'max' || pid === 'pro' || pid === 'starter') {
              setPlanId(pid);
            }
          }
        })
        .catch(() => {});
    }, [])
  );

  const greetingText = profileName
    ? `${store.dynamicGreeting.split(',')[0]}, ${profileName}`
    : store.dynamicGreeting;
  const planLabel = planId === 'max' ? '⚡ MAX' : planId === 'pro' ? '⚡ PRO' : '⚡ STARTER';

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
            <Text style={[styles.pillText, monoText({ color: theme.amberText })]}>{planLabel}</Text>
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
            {hasFestival ? festival.title : 'Today'} • {eventCount} Ev
          </Text>
        </Pressable>
      </View>

      <View style={styles.greetRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.greeting, { color: theme.text }]}>{greetingText}</Text>
          <Text style={[styles.subGreet, { color: theme.textMuted }]}>
            Let&apos;s crush today&apos;s goals!{' '}
            <Text style={monoText({ color: theme.limeText, fontSize: 10 })}>
              • {store.liveFormattedTime}
            </Text>
          </Text>
        </View>
      </View>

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
            <AnimatedFlame />
            <Text style={monoText({ color: '#EA580C', fontSize: 13, fontFamily: FONTS.monoExtraBold })}>
              {store.dailyStreak}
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
  cmdBtn: { height: 32, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' },
  cmdBtnInner: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cmdBtnText: { fontFamily: FONTS.monoExtraBold, fontSize: 10, color: '#FFFFFF' },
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
