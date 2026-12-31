import React, { useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS, ThemeTokens } from '../utils/theme';
import {
  formatCountdown,
  formatStopwatch,
  LapRecord,
  LapView,
} from '../utils/timeFormat';
import {
  copyLapsToClipboard,
  exportLapsCsv,
  shareLapsText,
} from '../utils/exportLaps';
import {
  CopyIcon,
  DownloadIcon,
  FlagIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  ShareIcon,
  SlidersIcon,
  TagIcon,
} from '../components/Icons';
import { BottomSheet } from '../components/BottomSheet';

interface StopwatchScreenProps {
  theme: ThemeTokens;
  swRunning: boolean;
  elapsedMs: number;
  liveLapMs: number;
  laps: LapRecord[];
  lapView: LapView;
  setLapView: (v: LapView) => void;
  targetPaceSec: number;
  setTargetPaceSec: (sec: number) => void;
  preStartEnabled: boolean;
  setPreStartEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  preStartCount: number;
  onToggleStopwatch: () => void;
  onRecordLap: () => void;
  onResetStopwatch: () => void;
  onUpdateLapNote: (id: string, note: string) => void;
  showToast: (msg: string) => void;
}

const PACE_GOALS = [0, 30, 45, 60, 90, 120];
const QUICK_TAGS = ['Sprint', 'Set', 'Kick'];

export function StopwatchScreen(props: StopwatchScreenProps) {
  const { theme, laps, elapsedMs, liveLapMs, targetPaceSec } = props;
  const [sheet, setSheet] = useState<'none' | 'settings' | 'export'>('none');
  const [editingLapId, setEditingLapId] = useState<string | null>(null);

  const swDisplay = formatStopwatch(elapsedMs);
  const targetPaceMs = targetPaceSec * 1000;
  const isBehindTarget = targetPaceMs > 0 && liveLapMs > targetPaceMs;

  const { bestId, worstId, avgLapMs } = useMemo(() => {
    if (laps.length === 0) return { bestId: null, worstId: null, avgLapMs: 0 };
    const sum = laps.reduce((acc, l) => acc + l.lapMs, 0);
    const avg = Math.round(sum / laps.length);
    if (laps.length < 2) return { bestId: laps[0].id, worstId: null, avgLapMs: avg };
    let best = laps[0];
    let worst = laps[0];
    for (const l of laps) {
      if (l.lapMs < best.lapMs) best = l;
      if (l.lapMs > worst.lapMs) worst = l;
    }
    return { bestId: best.id, worstId: worst.id, avgLapMs: avg };
  }, [laps]);

  const sparklineLaps = useMemo(() => [...laps].reverse().slice(-16), [laps]);
  const maxSparkMs = useMemo(
    () => Math.max(...laps.map((x) => x.lapMs), targetPaceMs || 1),
    [laps, targetPaceMs]
  );

  const renderLapItem = ({ item: l }: { item: LapRecord }) => {
    const isBest = l.id === bestId;
    const isWorst = l.id === worstId;
    const deltaSign = l.deltaMs >= 0 ? '+' : '-';
    const deltaFormatted = formatStopwatch(Math.abs(l.deltaMs)).full;
    const isEditingNote = editingLapId === l.id;

    return (
      <View
        style={[
          styles.lapItem,
          { backgroundColor: theme.bgTile, borderColor: theme.borderTile },
        ]}
      >
        <View style={styles.lapTopRow}>
          <View style={styles.lapLeft}>
            <Text style={[styles.lapNum, { color: theme.textPrimary }]}>
              Lap {String(l.num).padStart(2, '0')}
            </Text>

            {isBest && (
              <View style={styles.badgeBest}>
                <Text style={styles.badgeBestText}>Best</Text>
              </View>
            )}
            {isWorst && (
              <View style={styles.badgeWorst}>
                <Text style={styles.badgeWorstText}>Slowest</Text>
              </View>
            )}
            {targetPaceMs > 0 && l.lapMs <= targetPaceMs && (
              <View style={styles.badgeGoal}>
                <Text style={styles.badgeGoalText}>Goal</Text>
              </View>
            )}

            <TouchableOpacity
              onPress={() => setEditingLapId(isEditingNote ? null : l.id)}
              style={styles.tagBtn}
            >
              <TagIcon size={11} color={theme.accentText} />
              <Text style={[styles.tagBtnText, { color: theme.textPrimary }]}>
                {l.note || 'Add Tag'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.lapRight}>
            {laps.length > 1 && (
              <Text style={[styles.lapDelta, { color: theme.textSub }]}>
                {deltaSign}
                {deltaFormatted}
              </Text>
            )}
            {(props.lapView === 'both' || props.lapView === 'lap') && (
              <Text style={[styles.lapTime, { color: theme.textPrimary }]}>
                {formatStopwatch(l.lapMs).full}
              </Text>
            )}
            {(props.lapView === 'both' || props.lapView === 'split') && (
              <Text style={[styles.lapSplit, { color: theme.textSub }]}>
                {formatStopwatch(l.splitMs).full}
              </Text>
            )}
          </View>
        </View>

        {isEditingNote && (
          <View style={styles.noteRow}>
            <TextInput
              value={l.note}
              onChangeText={(txt) => props.onUpdateLapNote(l.id, txt)}
              placeholder="e.g., Sprint, Warmup, Set 1"
              placeholderTextColor={theme.textSub}
              style={[
                styles.noteInput,
                {
                  backgroundColor: theme.bgCard,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
            />
            {QUICK_TAGS.map((tag) => (
              <TouchableOpacity
                key={tag}
                onPress={() => {
                  props.onUpdateLapNote(l.id, tag);
                  setEditingLapId(null);
                }}
                style={styles.quickTagChip}
              >
                <Text style={[styles.quickTagText, { color: theme.accentText }]}>{tag}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    );
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContainer}
    >
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: theme.swHeroBg,
            borderColor: theme.swHeroBorder,
            shadowColor: theme.darkMode ? '#000' : '#64748B',
          },
        ]}
      >
        <View style={styles.heroHeader}>
          <Text style={[styles.heroEyebrow, { color: theme.accentText }]}>
            {props.preStartCount > 0 ? `GET READY • ${props.preStartCount}` : 'STOPWATCH CHRONOGRAPH'}
          </Text>
          {targetPaceSec > 0 && (
            <View
              style={[
                styles.paceBadge,
                {
                  backgroundColor: isBehindTarget
                    ? 'rgba(245,158,11,0.18)'
                    : 'rgba(16,185,129,0.18)',
                },
              ]}
            >
              <Text
                style={{
                  color: isBehindTarget ? COLORS.amber : COLORS.emeraldLight,
                  fontSize: 12,
                  fontWeight: '800',
                }}
              >
                {isBehindTarget ? 'Behind Pace' : 'On Pace'}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.readoutRow}>
          {props.preStartCount > 0 ? (
            <Text style={styles.preStartDigits}>{props.preStartCount}</Text>
          ) : (
            <>
              <Text style={[styles.mainDigits, { color: theme.swHeroText }]}>
                {swDisplay.main}
              </Text>
              <Text style={[styles.centisDigits, { color: theme.accentText }]}>
                .{swDisplay.centis}
              </Text>
            </>
          )}
        </View>

        <View style={[styles.heroFooter, { borderTopColor: theme.swHeroDivider }]}>
          <Text style={[styles.heroFooterText, { color: theme.swHeroSub }]}>
            Current Lap #{laps.length + 1}:{' '}
            <Text style={{ color: theme.accentText, fontWeight: '800' }}>
              {formatStopwatch(liveLapMs).full}
            </Text>
          </Text>
          {targetPaceSec > 0 && (
            <Text style={[styles.heroFooterGoal, { color: theme.textSub }]}>
              Goal {formatCountdown(targetPaceSec)}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.transportRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={props.onToggleStopwatch}
          style={[
            styles.primaryBtn,
            {
              backgroundColor:
                props.preStartCount > 0
                  ? COLORS.roseDark
                  : props.swRunning
                  ? COLORS.amberDark
                  : COLORS.emerald,
            },
          ]}
        >
          {props.preStartCount > 0 ? (
            <Text style={styles.primaryBtnText}>Cancel ({props.preStartCount})</Text>
          ) : props.swRunning ? (
            <>
              <PauseIcon size={22} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Pause</Text>
            </>
          ) : (
            <>
              <PlayIcon size={22} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {elapsedMs > 0 ? 'Resume' : 'Start'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {props.swRunning ? (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={props.onRecordLap}
            style={[
              styles.secondaryBtn,
              { backgroundColor: theme.bgCard, borderColor: theme.border },
            ]}
          >
            <FlagIcon size={18} color={theme.accentText} />
            <Text style={[styles.secondaryBtnText, { color: theme.textPrimary }]}>Lap</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={elapsedMs === 0 && laps.length === 0}
            onPress={props.onResetStopwatch}
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: theme.bgCard,
                borderColor: theme.border,
                opacity: elapsedMs === 0 && laps.length === 0 ? 0.4 : 1,
              },
            ]}
          >
            <ResetIcon size={18} color={theme.textPrimary} />
            <Text style={[styles.secondaryBtnText, { color: theme.textPrimary }]}>Reset</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.drawerBar}>
        <TouchableOpacity
          onPress={() => setSheet('settings')}
          style={[
            styles.drawerBtn,
            { backgroundColor: theme.bgCard, borderColor: theme.border },
          ]}
          activeOpacity={0.8}
        >
          <SlidersIcon size={15} color={theme.accentText} />
          <Text style={[styles.drawerBtnText, { color: theme.textPrimary }]}>
            Pace & Options
          </Text>
          {(props.preStartEnabled || targetPaceSec > 0) && <View style={styles.activeDot} />}
        </TouchableOpacity>

        <TouchableOpacity
          disabled={laps.length === 0 && elapsedMs === 0}
          onPress={() => setSheet('export')}
          style={[
            styles.drawerBtn,
            {
              backgroundColor: theme.bgCard,
              borderColor: theme.border,
              opacity: laps.length === 0 && elapsedMs === 0 ? 0.4 : 1,
            },
          ]}
          activeOpacity={0.8}
        >
          <ShareIcon size={15} color={theme.accentText} />
          <Text style={[styles.drawerBtnText, { color: theme.textPrimary }]}>
            Export Laps
          </Text>
        </TouchableOpacity>
      </View>

      {laps.length > 0 && (
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: theme.bgCard, borderColor: theme.border },
          ]}
        >
          <View style={styles.summaryRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.summaryLabel, { color: theme.textSub }]}>TOTAL LAPS</Text>
              <Text style={[styles.summaryVal, { color: theme.textPrimary }]}>
                {laps.length}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.summaryLabel, { color: theme.textSub }]}>AVERAGE LAP</Text>
              <Text style={[styles.summaryVal, { color: theme.textPrimary }]}>
                {formatStopwatch(avgLapMs).full}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.summaryLabel, { color: theme.textSub }]}>FASTEST</Text>
              <Text style={[styles.summaryVal, { color: theme.accentText }]}>
                {formatStopwatch(laps.find((l) => l.id === bestId)?.lapMs || 0).full}
              </Text>
            </View>
          </View>

          {laps.length > 1 && (
            <View style={[styles.sparklineWrap, { borderTopColor: theme.border }]}>
              {sparklineLaps.map((l) => {
                const pct = Math.max(18, Math.min(100, Math.round((l.lapMs / maxSparkMs) * 100)));
                const overGoal = targetPaceMs > 0 && l.lapMs > targetPaceMs;
                const barColor =
                  l.id === bestId
                    ? COLORS.emeraldLight
                    : overGoal
                    ? COLORS.amber
                    : l.id === worstId
                    ? COLORS.rose
                    : 'rgba(148,163,184,0.6)';
                return (
                  <View
                    key={l.id}
                    style={[
                      styles.sparkBar,
                      { height: `${pct}%`, backgroundColor: barColor },
                    ]}
                  />
                );
              })}
            </View>
          )}
        </View>
      )}

      {laps.length > 0 && (
        <View
          style={[
            styles.lapsCard,
            { backgroundColor: theme.bgCard, borderColor: theme.border },
          ]}
        >
          <FlatList
            data={laps}
            keyExtractor={(item) => item.id}
            renderItem={renderLapItem}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            scrollEnabled={false}
          />
        </View>
      )}

      <BottomSheet
        open={sheet === 'settings'}
        onClose={() => setSheet('none')}
        title="Stopwatch Pace & Options"
        theme={theme}
      >
        <TouchableOpacity
          onPress={() => props.setPreStartEnabled((v) => !v)}
          style={[
            styles.toggleFullBtn,
            {
              backgroundColor: props.preStartEnabled ? COLORS.emerald : theme.bgTile,
              borderColor: props.preStartEnabled ? COLORS.emerald : theme.borderTile,
            },
          ]}
        >
          <Text
            style={{
              color: props.preStartEnabled ? '#FFFFFF' : theme.textPrimary,
              fontWeight: '700',
              fontSize: 13,
            }}
          >
            3-2-1 Ready-Set-Go Countdown
          </Text>
          <Text
            style={{
              color: props.preStartEnabled ? '#FFFFFF' : theme.textSub,
              fontWeight: '800',
              fontSize: 12,
            }}
          >
            {props.preStartEnabled ? 'ON' : 'OFF'}
          </Text>
        </TouchableOpacity>

        <Text style={[styles.sheetLabel, { color: theme.textSub }]}>Target Lap Pace Goal</Text>
        <View style={styles.goalGrid}>
          {PACE_GOALS.map((sec) => {
            const active = targetPaceSec === sec;
            return (
              <TouchableOpacity
                key={sec}
                onPress={() => props.setTargetPaceSec(sec)}
                style={[
                  styles.goalChip,
                  {
                    backgroundColor: active ? COLORS.emerald : theme.bgTile,
                    borderColor: active ? COLORS.emerald : theme.borderTile,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : theme.textPrimary,
                    fontWeight: '700',
                    fontSize: 13,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {sec === 0 ? 'Off' : formatCountdown(sec)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.sheetLabel, { color: theme.textSub }]}>Lap List Display Columns</Text>
        <View style={styles.grid3}>
          {[
            { id: 'both' as LapView, label: 'Lap & Split' },
            { id: 'lap' as LapView, label: 'Lap Only' },
            { id: 'split' as LapView, label: 'Split Only' },
          ].map((v) => {
            const active = props.lapView === v.id;
            return (
              <TouchableOpacity
                key={v.id}
                onPress={() => props.setLapView(v.id)}
                style={[
                  styles.colBtn,
                  {
                    backgroundColor: active ? COLORS.emerald : theme.bgTile,
                    borderColor: active ? COLORS.emerald : theme.borderTile,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : theme.textPrimary,
                    fontWeight: '700',
                    fontSize: 13,
                  }}
                >
                  {v.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </BottomSheet>

      <BottomSheet
        open={sheet === 'export'}
        onClose={() => setSheet('none')}
        title="Export Lap Splits"
        theme={theme}
      >
        <View style={styles.grid3}>
          <TouchableOpacity
            onPress={() => {
              copyLapsToClipboard(laps, elapsedMs, props.showToast);
              setSheet('none');
            }}
            style={[
              styles.exportTile,
              { backgroundColor: theme.bgTile, borderColor: theme.borderTile },
            ]}
          >
            <CopyIcon size={22} color={theme.accentText} />
            <Text style={[styles.exportTileText, { color: theme.textPrimary }]}>
              Copy Text
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              exportLapsCsv(laps, elapsedMs, props.showToast);
              setSheet('none');
            }}
            style={[
              styles.exportTile,
              { backgroundColor: theme.bgTile, borderColor: theme.borderTile },
            ]}
          >
            <DownloadIcon size={22} color={theme.accentText} />
            <Text style={[styles.exportTileText, { color: theme.textPrimary }]}>
              Export CSV
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              shareLapsText(laps, elapsedMs, props.showToast);
              setSheet('none');
            }}
            style={[
              styles.exportTile,
              { backgroundColor: theme.bgTile, borderColor: theme.borderTile },
            ]}
          >
            <ShareIcon size={22} color={theme.accentText} />
            <Text style={[styles.exportTileText, { color: theme.textPrimary }]}>
              Share
            </Text>
          </TouchableOpacity>
        </View>
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    paddingBottom: 24,
    gap: 14,
  },
  heroCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 20,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  heroEyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  paceBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  readoutRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginVertical: 12,
  },
  preStartDigits: {
    fontSize: 64,
    fontWeight: '800',
    color: COLORS.amber,
    fontVariant: ['tabular-nums'],
  },
  mainDigits: {
    fontSize: 52,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  centisDigits: {
    fontSize: 26,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginLeft: 4,
  },
  heroFooter: {
    borderTopWidth: 1,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroFooterText: { fontSize: 12, fontVariant: ['tabular-nums'], fontWeight: '600' },
  heroFooterGoal: { fontSize: 12, fontVariant: ['tabular-nums'], fontWeight: '600' },
  transportRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 18,
    shadowColor: COLORS.emerald,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '800' },
  drawerBar: { flexDirection: 'row', gap: 8 },
  drawerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  drawerBtnText: { fontSize: 12, fontWeight: '700' },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.emerald },
  summaryCard: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 8 },
  summaryRow: { flexDirection: 'row' },
  summaryLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  summaryVal: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'], marginTop: 3 },
  sparklineWrap: {
    borderTopWidth: 1,
    paddingTop: 8,
    height: 36,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  sparkBar: { flex: 1, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  lapsCard: { borderRadius: 18, borderWidth: 1, padding: 12 },
  lapItem: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, gap: 6 },
  lapTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  lapLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1 },
  lapNum: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  badgeBest: { backgroundColor: 'rgba(16,185,129,0.16)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeBestText: { color: COLORS.emerald, fontSize: 10, fontWeight: '800' },
  badgeWorst: { backgroundColor: 'rgba(244,63,94,0.16)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeWorstText: { color: COLORS.rose, fontSize: 10, fontWeight: '800' },
  badgeGoal: { backgroundColor: 'rgba(2,132,199,0.16)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeGoalText: { color: COLORS.sky, fontSize: 10, fontWeight: '800' },
  tagBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(100,116,139,0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagBtnText: { fontSize: 10, fontWeight: '700' },
  lapRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lapDelta: { fontSize: 11, fontVariant: ['tabular-nums'], fontWeight: '600' },
  lapTime: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  lapSplit: { fontSize: 11, fontVariant: ['tabular-nums'], fontWeight: '600' },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 4 },
  noteInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 11,
  },
  quickTagChip: {
    backgroundColor: 'rgba(100,116,139,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  quickTagText: { fontSize: 10, fontWeight: '800' },
  toggleFullBtn: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetLabel: { fontSize: 12, fontWeight: '800', marginTop: 4, letterSpacing: 0.5 },
  goalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  goalChip: { width: '31%', paddingVertical: 10, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  grid3: { flexDirection: 'row', gap: 8 },
  colBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  exportTile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  exportTileText: { fontSize: 12, fontWeight: '800' },
});
