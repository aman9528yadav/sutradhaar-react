import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { BlurView } from 'expo-blur';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Clock,
  Columns2,
  Copy,
  Eye,
  EyeOff,
  FileText,
  ListTodo,
  Lock,
  Percent,
  Pin,
  QrCode,
  Receipt,
  RotateCcw,
  Rows3,
  SlidersHorizontal,
  Timer,
  TrendingUp,
  Wallet,
  Watch,
  Wifi,
  Zap,
} from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { FONTS, RADII, TOOL_GRADIENTS, monoText } from '../theme/tokens';
import { BentoCard, LimeButton3D, MiniRing, SquircleIcon } from '../theme/surfaces';
import { AppStore } from '../logic/useAppStore';
import { ALL_TOOLS } from '../logic/toolsData';
import { formatMoney } from '../../budget/budgetData';
import { STORAGE_KEYS, isTaskVisibleOnDate } from '../../todo/todo';

function formatINRCompact(value: number): string {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(1)}Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}

export const WidgetCustomizer: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme } = useTheme();
  return (
    <BentoCard contentStyle={{ padding: 14, gap: 10 }}>
      <View style={styles.rowBetween}>
        <View style={styles.rowCenterGap}>
          <SlidersHorizontal size={16} color={theme.limeText} />
          <Text style={[styles.cardHeading, { color: theme.text }]}>Customize Dashboard</Text>
        </View>
        <View style={styles.rowCenterGap}>
          <Pressable
            onPress={() => store.setIsCompactDensity((d) => !d)}
            style={[styles.miniPill, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
          >
            {store.isCompactDensity ? <Rows3 size={11} color={theme.skyText} /> : <Columns2 size={11} color={theme.textMuted} />}
            <Text style={monoText({ fontSize: 9, color: store.isCompactDensity ? theme.skyText : theme.textMuted })}>
              {store.isCompactDensity ? 'Compact' : 'Comfy'}
            </Text>
          </Pressable>
          <Pressable onPress={store.resetDashboardLayout}>
            <Text style={monoText({ fontSize: 9, color: theme.amberText })}>Reset</Text>
          </Pressable>
          <LimeButton3D onPress={() => store.setIsCustomizingDashboard(false)} contentStyle={{ paddingHorizontal: 8, paddingVertical: 4 }} radius={8}>
            <Text style={monoText({ fontSize: 9, color: '#090B10' })}>Done</Text>
          </LimeButton3D>
        </View>
      </View>

      <View style={{ gap: 6 }}>
        {store.widgetConfig.map((w, idx) => (
          <View key={w.id} style={[styles.customRow, { backgroundColor: theme.surfaceSubtle }]}>
            <Pressable onPress={() => store.toggleWidgetVisibility(w.id)} style={[styles.rowCenterGap, { flex: 1 }]}>
              {w.visible ? <Eye size={14} color={theme.limeText} /> : <EyeOff size={14} color={theme.textSubtle} />}
              <Text style={[styles.customLabel, { color: w.visible ? theme.text : theme.textSubtle, textDecorationLine: w.visible ? 'none' : 'line-through' }]}>
                {w.label}
              </Text>
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              <Pressable disabled={idx === 0} onPress={() => store.moveWidgetOrder(idx, -1)} style={[styles.orderBtn, { opacity: idx === 0 ? 0.3 : 1, backgroundColor: theme.surfaceHover }]}>
                <ArrowUp size={12} color={theme.text} />
              </Pressable>
              <Pressable
                disabled={idx === store.widgetConfig.length - 1}
                onPress={() => store.moveWidgetOrder(idx, 1)}
                style={[styles.orderBtn, { opacity: idx === store.widgetConfig.length - 1 ? 0.3 : 1, backgroundColor: theme.surfaceHover }]}
              >
                <ArrowDown size={12} color={theme.text} />
              </Pressable>
            </View>
          </View>
        ))}
      </View>
    </BentoCard>
  );
};

export const QuickAppsWidget: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme } = useTheme();
  const compact = store.isCompactDensity;
  return (
    <BentoCard contentStyle={{ padding: compact ? 10 : 14, gap: 10 }}>
      <View style={styles.rowBetween}>
        <View style={styles.rowCenterGap}>
          <Zap size={16} color={theme.limeText} />
          <Text style={[styles.cardHeading, { color: theme.text }]}>Quick Apps</Text>
          <Text style={monoText({ fontSize: 9.5, color: theme.textMuted })}>{store.pinnedTools.length}/8</Text>
        </View>
        <View style={styles.rowCenterGap}>
          <Pressable
            onPress={() => store.setIsCustomizingQuickApps((c) => !c)}
            style={[
              styles.miniPill,
              {
                backgroundColor: store.isCustomizingQuickApps ? '#A3E635' : theme.surfaceSubtle,
                borderColor: store.isCustomizingQuickApps ? '#84CC16' : theme.border,
              },
            ]}
          >
            <SlidersHorizontal size={10} color={store.isCustomizingQuickApps ? '#090B10' : theme.textMuted} />
            <Text style={monoText({ fontSize: 9.5, color: store.isCustomizingQuickApps ? '#090B10' : theme.textMuted })}>
              {store.isCustomizingQuickApps ? 'Done' : 'Customize'}
            </Text>
          </Pressable>
          <Pressable onPress={() => store.setActiveTab('tools')} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 11, color: theme.limeText }}>
              All {ALL_TOOLS.length}
            </Text>
            <ChevronRight size={14} color={theme.limeText} />
          </Pressable>
        </View>
      </View>

      <View style={styles.grid4}>
        {store.pinnedTools.map((tool, idx) => {
          const Icon = tool.icon;
          return (
            <View key={tool.id} style={styles.grid4Item}>
              <Pressable
                onPress={() =>
                  store.isCustomizingQuickApps ? store.togglePinTool(tool.id) : store.launchToolById(tool.id)
                }
                style={{ alignItems: 'center', paddingVertical: compact ? 4 : 6 }}
              >
                <SquircleIcon
                  colors={TOOL_GRADIENTS[tool.id]}
                  size={compact ? 36 : 44}
                  radius={compact ? 12 : 16}
                >
                  <Icon size={compact ? 16 : 20} color="#FFFFFF" />
                </SquircleIcon>
                <Text numberOfLines={2} style={[styles.appName, { color: theme.text, textAlign: 'center', lineHeight: 12 }]}>
                  {tool.name}
                </Text>
              </Pressable>
              {store.isCustomizingQuickApps && (
                <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
                  <Pressable disabled={idx === 0} onPress={() => store.movePinnedTool(idx, -1)}>
                    <Text style={monoText({ fontSize: 9, color: theme.textMuted })}>◀</Text>
                  </Pressable>
                  <Pressable onPress={() => store.togglePinTool(tool.id)}>
                    <Text style={monoText({ fontSize: 9, color: theme.roseText })}>×</Text>
                  </Pressable>
                  <Pressable disabled={idx === store.pinnedTools.length - 1} onPress={() => store.movePinnedTool(idx, 1)}>
                    <Text style={monoText({ fontSize: 9, color: theme.textMuted })}>▶</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        })}
      </View>

      {store.isCustomizingQuickApps && (
        <View style={{ borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 10, gap: 8 }}>
          <View style={styles.rowBetween}>
            <Text style={monoText({ fontSize: 9, color: theme.textMuted })}>TAP TO PIN / UNPIN (MAX 8)</Text>
            <Pressable onPress={store.resetPinnedTools} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <RotateCcw size={10} color={theme.skyText} />
              <Text style={monoText({ fontSize: 9, color: theme.skyText })}>Reset</Text>
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {ALL_TOOLS.map((t) => {
              const pinned = store.pinnedIds.includes(t.id);
              return (
                <Pressable
                  key={t.id}
                  onPress={() => store.togglePinTool(t.id)}
                  style={[
                    styles.pinChip,
                    {
                      backgroundColor: pinned ? theme.limeBg : theme.surfaceSubtle,
                      borderColor: pinned ? theme.limeBorder : theme.border,
                    },
                  ]}
                >
                  <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 10, color: pinned ? theme.limeText : theme.textMuted }}>
                    {pinned ? '✓ ' : '+ '}
                    {t.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </BentoCard>
  );
};

const TODO_PRIORITY_COLORS: Record<string, string> = {
  high: '#f43f5e',
  medium: '#f59e0b',
  low: '#059669',
};

// Today's Todo tasks (list view, latest 2) — replaces the Live FX & Mandi ticker widget.
export const TodoTodayWidget: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme } = useTheme();
  const [todayTasks, setTodayTasks] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const loadTasks = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.tasks);
      const parsed = raw ? JSON.parse(raw) : [];
      const list: any[] = Array.isArray(parsed) ? parsed : [];
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const visible = list.filter(
        (t: any) =>
          t &&
          (isTaskVisibleOnDate(t, today) || (t.dueDate && t.dueDate < today && !t.completed))
      );
      setTotalCount(visible.length);
      setTodayTasks(visible.slice(0, 2));
    } catch {
      setTodayTasks([]);
      setTotalCount(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [loadTasks])
  );

  const openTodo = () => store.launchToolById('todo');

  return (
    <BentoCard contentStyle={{ padding: 14, gap: 10 }}>
      <View style={styles.rowBetween}>
        <View style={styles.rowCenterGap}>
          <ListTodo size={16} color="#6366F1" />
          <Text style={[styles.cardHeading, { color: theme.text }]}>Today&apos;s Todo</Text>
          <View style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 5 }}>
            <Text style={monoText({ fontSize: 9, color: '#4F46E5' })}>{totalCount}</Text>
          </View>
        </View>
        <Pressable onPress={openTodo}>
          <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 11, color: '#6366F1' }}>Open ›</Text>
        </Pressable>
      </View>

      {todayTasks.length === 0 ? (
        <Pressable
          onPress={openTodo}
          style={[styles.noteCard, styles.emptyNoteCard, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
        >
          <View style={[styles.emptyNoteIcon, { backgroundColor: '#EEF2FF' }]}>
            <ListTodo size={18} color="#6366F1" />
          </View>
          <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 12, color: theme.text, marginTop: 8 }}>
            No tasks for today
          </Text>
          <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 2 }}>
            Tap to add your first task
          </Text>
        </Pressable>
      ) : (
        <View style={{ gap: 8 }}>
          {todayTasks.map((task: any) => (
            <Pressable key={task.id} onPress={openTodo} style={styles.rowBetween}>
              <View style={[styles.rowCenterGap, { flex: 1, paddingRight: 8 }]}>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: TODO_PRIORITY_COLORS[task.priority] || TODO_PRIORITY_COLORS.medium,
                  }}
                />
                <Text
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    fontFamily: FONTS.sansMedium,
                    fontSize: 12,
                    color: task.completed ? theme.textMuted : theme.text,
                    textDecorationLine: task.completed ? 'line-through' : 'none',
                  }}
                >
                  {task.title}
                </Text>
              </View>
              {!!task.dueTime && (
                <Text style={monoText({ fontSize: 9.5, color: theme.textMuted })}>{task.dueTime}</Text>
              )}
            </Pressable>
          ))}
          {totalCount > 2 && (
            <Pressable onPress={openTodo}>
              <Text style={{ fontSize: 10, color: theme.textMuted }}>+{totalCount - 2} more today</Text>
            </Pressable>
          )}
        </View>
      )}
    </BentoCard>
  );
};

export const FinanceBentoWidget: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme } = useTheme();
  const compact = store.isCompactDensity;
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.rowGap10}>
        <BentoCard onPress={() => store.launchToolById('budget')} radius={RADII.cardSm} style={{ flex: 1 }} contentStyle={{ padding: compact ? 10 : 14 }}>
          <View style={styles.rowBetween}>
            <SquircleIcon colors={TOOL_GRADIENTS.budget} size={32} radius={12}>
              <Wallet size={16} color="#FFFFFF" />
            </SquircleIcon>
            <ArrowUpRight size={16} color={theme.textMuted} />
          </View>
          <Text style={[styles.cardSub, { color: theme.textMuted, marginTop: 8 }]}>Budget Tracker</Text>
          <Text
            numberOfLines={1}
            style={monoText({
              fontSize: 18,
              fontFamily: FONTS.monoExtraBold,
              color: store.budgetSummary.balance < 0 ? theme.roseText : theme.limeText,
            })}
          >
            {formatMoney(store.budgetSummary.balance, store.budgetSummary.currency, true)}
          </Text>
          {!compact && (
            <Text numberOfLines={1} style={monoText({ fontSize: 10, color: theme.textMuted })}>
              {formatMoney(store.budgetSummary.spent, store.budgetSummary.currency, true)} Spent • Tap to open
            </Text>
          )}
        </BentoCard>

        <BentoCard onPress={() => store.launchToolById('khata')} radius={RADII.cardSm} style={{ flex: 1 }} contentStyle={{ padding: compact ? 10 : 14 }}>
          <View style={styles.rowBetween}>
            <SquircleIcon colors={TOOL_GRADIENTS.khata} size={32} radius={12}>
              <BookOpen size={16} color="#FFFFFF" />
            </SquircleIcon>
            <ArrowUpRight size={16} color={theme.textMuted} />
          </View>
          <Text style={[styles.cardSub, { color: theme.textMuted, marginTop: 8 }]}>Khata Ledger</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Text numberOfLines={1} style={monoText({ fontSize: 14, fontFamily: FONTS.monoExtraBold, color: theme.emeraldText })}>
              +{formatINRCompact(store.khataSummary.toReceive)}
            </Text>
            <Text numberOfLines={1} style={monoText({ fontSize: 12, color: theme.roseText })}>
              -{formatINRCompact(store.khataSummary.toPay)}
            </Text>
          </View>
          {!compact && (
            <Text numberOfLines={1} style={monoText({ fontSize: 10, color: theme.textMuted })}>
              {store.khataSummary.overdueCount > 0
                ? `${store.khataSummary.overdueCount} overdue • Tap to open`
                : 'To receive / To pay • Tap to open'}
            </Text>
          )}
        </BentoCard>
      </View>

      <View style={styles.rowGap10}>
        <BentoCard onPress={() => store.launchToolById('emi', 'Opened Loan EMI Calculator')} radius={RADII.cardSm} style={{ flex: 1 }} contentStyle={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <SquircleIcon colors={TOOL_GRADIENTS.emi} size={36} radius={12}>
            <Percent size={16} color="#FFFFFF" />
          </SquircleIcon>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardHeading, { color: theme.text }]}>Loan EMI</Text>
            <Text style={monoText({ fontSize: 9.5, color: theme.skyText })}>Next • 10 Dec</Text>
          </View>
        </BentoCard>

        <BentoCard onPress={() => store.launchToolById('split', 'Opened Split Bill')} radius={RADII.cardSm} style={{ flex: 1 }} contentStyle={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <SquircleIcon colors={TOOL_GRADIENTS.split} size={36} radius={12}>
            <Receipt size={16} color="#FFFFFF" />
          </SquircleIcon>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardHeading, { color: theme.text }]}>Split Bill</Text>
            <Text style={monoText({ fontSize: 9.5, color: '#14B8A6' })}>2 unsettled</Text>
          </View>
        </BentoCard>
      </View>
    </View>
  );
};

export const FocusRadarWidget: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme } = useTheme();
  const [habitRailWidth, setHabitRailWidth] = React.useState(0);
  const habitTileWidth = habitRailWidth > 0 ? (habitRailWidth - 6) / 2 : 90;
  return (
    <View style={styles.rowGap10}>
      <BentoCard style={{ flex: 7 }} contentStyle={{ padding: 14, flex: 1, gap: 10 }}>
        <View>
          <View style={[styles.rowBetween, { marginBottom: 8 }]}>
            <Pressable
              onPress={() => store.launchToolById('habit', 'Opened Habit Hub')}
              style={styles.rowCenterGap}
            >
              <Text style={[styles.cardHeading, { color: theme.text }]}>Daily Focus</Text>
              <ChevronRight size={13} color={theme.textMuted} />
            </Pressable>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={monoText({ fontSize: 10, color: theme.limeText })}>
                {store.completedHabitsCount}/{store.habits.length}
              </Text>
              {store.habits.length > 2 && (
                <Text style={monoText({ fontSize: 8, color: theme.textMuted })}>SWIPE ›</Text>
              )}
            </View>
          </View>
          {store.habits.length === 0 ? (
            <Pressable
              onPress={() => store.launchToolById('habit', 'Opened Habit Hub')}
              style={[styles.habitEmpty, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
            >
              <Text style={{ fontFamily: FONTS.sansBold, fontSize: 10, color: theme.textMuted }}>
                No habits scheduled today
              </Text>
              <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 10, color: theme.limeText, marginTop: 2 }}>
                Open Habit Hub ›
              </Text>
            </Pressable>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              onLayout={(e) => setHabitRailWidth(e.nativeEvent.layout.width)}
              contentContainerStyle={{ gap: 6, paddingRight: 2 }}
            >
              {store.habits.map((h) => (
                <Pressable
                  key={h.id}
                  onPress={() => store.toggleHabit(h.id)}
                  style={[
                    styles.habitTile,
                    {
                      width: habitTileWidth,
                      backgroundColor: theme.surfaceSubtle,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <MiniRing done={h.done} color={h.color} emoji={h.emoji} />
                  <Text numberOfLines={1} style={{ fontFamily: FONTS.sansExtraBold, fontSize: 10, color: theme.text, marginTop: 4 }}>
                    {h.label}
                  </Text>
                  <Text numberOfLines={1} style={monoText({ fontSize: 8.5, color: theme.textMuted })}>
                    {h.meta}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>

        <View
          style={{
            flex: 1,
            minHeight: 52,
            flexDirection: 'row',
            gap: 6,
            borderTopWidth: 1,
            borderTopColor: theme.border,
            paddingTop: 8,
          }}
        >
          <Pressable onPress={() => store.launchToolById('timer')} style={[styles.focusBtn, { backgroundColor: theme.roseBg }]}>
            <Timer size={16} color={theme.roseText} />
            <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 12, color: theme.roseText }}>Timer</Text>
          </Pressable>
          <Pressable onPress={() => store.launchToolById('stopwatch')} style={[styles.focusBtn, { backgroundColor: theme.roseBg }]}>
            <Watch size={16} color="#A78BFA" />
            <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 12, color: '#A78BFA' }}>Watch</Text>
          </Pressable>
        </View>
      </BentoCard>

      <View style={{ flex: 5, gap: 10 }}>
        {(() => {
          const w = store.warrantySummary;
          const alertCount = w.expiring + w.expired;
          const title = w.nearest
            ? `${w.nearest.name} • ${w.nearest.days === 0 ? 'Today' : `${w.nearest.days}d left`}`
            : w.expired > 0
              ? `${w.expired} expired`
              : w.total > 0
                ? `${w.total} active`
                : 'No warranties yet';
          const subtitle = w.expired > 0
            ? `${w.expiring} expiring • ${w.expired} expired`
            : w.total > 0
              ? `${w.total} item${w.total === 1 ? '' : 's'} tracked`
              : 'Add items in Warranty Vault';
          return (
            <Pressable
              onPress={() => store.launchToolById('warranty', 'Checked Smart Warranty & Reminders')}
              style={[styles.alertCard, { backgroundColor: theme.amberBg, borderColor: theme.amberBorder }]}
            >
              <View style={styles.rowBetween}>
                <View style={[styles.alertIcon, { backgroundColor: theme.amberBorder }]}>
                  <AlertTriangle size={15} color={theme.amberText} />
                </View>
                <View
                  style={{
                    backgroundColor: alertCount > 0 ? theme.roseBg : theme.limeBg,
                    paddingHorizontal: 5,
                    paddingVertical: 2,
                    borderRadius: 5,
                  }}
                >
                  <Text style={monoText({ fontSize: 8, color: alertCount > 0 ? theme.roseText : theme.limeText })}>
                    {alertCount > 0 ? `${alertCount} ALERT${alertCount === 1 ? '' : 'S'}` : 'ALL SAFE'}
                  </Text>
                </View>
              </View>
              <View style={{ gap: 2 }}>
                <Text numberOfLines={1} style={{ fontFamily: FONTS.sansExtraBold, fontSize: 11, color: theme.text }}>
                  {title}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 9.5, color: theme.textMuted }}>
                  {subtitle}
                </Text>
                <Text style={{ fontFamily: FONTS.sansBold, fontSize: 9.5, color: theme.amberText }}>Open Radar ›</Text>
              </View>
            </Pressable>
          );
        })()}

        <BentoCard radius={RADII.cardSm} style={{ flex: 1 }} contentStyle={{ padding: 12, justifyContent: 'space-between', gap: 6 }}>
          <View style={styles.rowBetween}>
            <Text style={monoText({ fontSize: 9.5, color: theme.textMuted })}>QUICK PAY</Text>
            <Pressable onPress={() => store.launchToolById('qr')} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <QrCode size={12} color={theme.skyText} />
              <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 10, color: theme.skyText }}>QR</Text>
            </Pressable>
          </View>

          <Pressable onPress={store.copyUpiId} style={[styles.upiBox, { backgroundColor: theme.surfaceSubtle }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 10, color: theme.text }}>
                {store.upiCopied ? 'Copied!' : 'Copy UPI'}
              </Text>
              <Text numberOfLines={1} style={monoText({ fontSize: 8, color: theme.textMuted })}>
                amanyadav@okaxis
              </Text>
            </View>
            <Copy size={12} color={theme.limeText} />
          </Pressable>

          <Pressable onPress={() => store.launchToolById('qr', 'Opened Sutradhaar_5G Wi-Fi QR')} style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Wifi size={12} color={theme.skyText} />
              <Text style={{ fontFamily: FONTS.sansBold, fontSize: 9.5, color: theme.textMuted }}>Sutradhaar_5G</Text>
            </View>
            <ChevronRight size={12} color={theme.textMuted} />
          </Pressable>
        </BentoCard>
      </View>
    </View>
  );
};

export const VaultMandiWidget: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.rowGap10}>
      <BentoCard onPress={() => store.launchToolById('vault')} radius={RADII.cardSm} style={{ flex: 1 }} contentStyle={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <SquircleIcon colors={TOOL_GRADIENTS.vault} size={36} radius={12}>
          <Lock size={16} color="#FFFFFF" />
        </SquircleIcon>
        <View style={{ flex: 1 }}>
          <Text style={[styles.cardHeading, { color: theme.text }]}>Vault</Text>
          <Text style={{ fontFamily: FONTS.sansBold, fontSize: 10, color: theme.amberText }}>PIN & Passwords</Text>
        </View>
      </BentoCard>

      <BentoCard onPress={() => store.launchToolById('mandi')} radius={RADII.cardSm} style={{ flex: 1 }} contentStyle={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <SquircleIcon colors={TOOL_GRADIENTS.mandi} size={36} radius={12}>
          <TrendingUp size={16} color="#FFFFFF" />
        </SquircleIcon>
        <View style={{ flex: 1 }}>
          <Text style={[styles.cardHeading, { color: theme.text }]}>Mandi Bhav</Text>
          <Text style={monoText({ fontSize: 10, color: theme.limeText })}>₹2,425/qtl</Text>
        </View>
      </BentoCard>
    </View>
  );
};

const NOTES_STORAGE_KEY = 'sutradhaar_notes_v1';

interface DashboardNote {
  id: string;
  title?: string;
  body?: string;
  contentHtml?: string;
  tag?: string;
  locked?: boolean;
  pinned?: boolean;
  trashed?: boolean;
  archived?: boolean;
  updatedMs?: number;
  updatedAt?: string;
}

function noteSnippet(note: DashboardNote): string {
  const raw = note.body || note.contentHtml || '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function noteWordCount(note: DashboardNote): number {
  const text = noteSnippet(note);
  return text ? text.split(' ').filter(Boolean).length : 0;
}

function formatNoteTime(ms?: number): string {
  if (!ms) return '';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  }
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export const PinnedNotesWidget: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme, isDark } = useTheme();
  const [notes, setNotes] = useState<DashboardNote[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const loadNotes = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(NOTES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const list: DashboardNote[] = Array.isArray(parsed) ? parsed : [];
      const active = list
        .filter((n) => n && !n.trashed && !n.archived)
        .sort((a, b) => (b.updatedMs || 0) - (a.updatedMs || 0));
      setTotalCount(active.length);
      setNotes(active.slice(0, 2));
    } catch {
      setNotes([]);
      setTotalCount(0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, [loadNotes])
  );

  const openNotes = (label = 'Opened Notes Editor') => store.launchToolById('notes', label);

  return (
    <BentoCard contentStyle={{ padding: 14, gap: 10 }}>
      <View style={styles.rowBetween}>
        <View style={styles.rowCenterGap}>
          <FileText size={16} color={theme.amberText} />
          <Text style={[styles.cardHeading, { color: theme.text }]}>Pinned Notes</Text>
          <View style={{ backgroundColor: theme.amberBg, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 5 }}>
            <Text style={monoText({ fontSize: 9, color: theme.amberText })}>{totalCount}</Text>
          </View>
        </View>
        <Pressable onPress={() => openNotes()}>
          <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 11, color: theme.amberText }}>+ New / All ›</Text>
        </Pressable>
      </View>

      {notes.length === 0 ? (
        <Pressable
          onPress={() => openNotes('Added a new note')}
          style={[styles.noteCard, styles.emptyNoteCard, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
        >
          <View style={[styles.emptyNoteIcon, { backgroundColor: theme.amberBg }]}>
            <FileText size={18} color={theme.amberText} />
          </View>
          <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 12, color: theme.text, marginTop: 8 }}>
            No notes yet
          </Text>
          <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 2 }}>
            Tap to add your first note
          </Text>
        </Pressable>
      ) : (
        <View style={styles.rowGap10}>
          {notes.map((note) => {
            const locked = Boolean(note.locked);
            const snippet = noteSnippet(note);
            const words = noteWordCount(note);
            return (
              <Pressable
                key={note.id}
                onPress={() => openNotes(locked ? 'Opened a locked note' : `Opened note "${note.title || 'Untitled Note'}"`)}
                style={[styles.noteCard, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.rowCenterGap}>
                    {note.tag ? (
                      <View style={{ backgroundColor: theme.skyBg, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5 }}>
                        <Text style={monoText({ fontSize: 8, color: theme.skyText })}>{note.tag}</Text>
                      </View>
                    ) : null}
                    {locked ? <Lock size={12} color={theme.amberText} /> : <Pin size={12} color={theme.roseText} />}
                  </View>
                </View>
                <Text numberOfLines={1} style={{ fontFamily: FONTS.sansExtraBold, fontSize: 11, color: theme.text, marginTop: 6 }}>
                  {note.title || 'Untitled Note'}
                </Text>
                {locked ? (
                  <View style={styles.lockedNoteContent}>
                    <Text numberOfLines={2} style={{ fontSize: 9.5, color: theme.textMuted, opacity: 0.5 }}>
                      Locked note content
                    </Text>
                    <BlurView
                      intensity={isDark ? 28 : 22}
                      tint={isDark ? 'dark' : 'light'}
                      style={StyleSheet.absoluteFill}
                    />
                  </View>
                ) : (
                  !store.isCompactDensity && (
                    <Text numberOfLines={2} style={{ fontSize: 9.5, color: theme.textMuted, marginTop: 2 }}>
                      {snippet || 'No content'}
                    </Text>
                  )
                )}
                <View style={[styles.rowBetween, { borderTopWidth: 1, borderTopColor: theme.border, marginTop: 8, paddingTop: 5 }]}>
                  <Text style={monoText({ fontSize: 8.5, color: theme.textMuted })}>{words}w</Text>
                  <Text style={monoText({ fontSize: 8.5, color: theme.textMuted })}>
                    {formatNoteTime(note.updatedMs) || note.updatedAt || ''}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </BentoCard>
  );
};

export const ActivityFeedWidget: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme } = useTheme();
  const list = store.activityFeed.slice(0, store.isCompactDensity ? 2 : 4);
  return (
    <BentoCard contentStyle={{ padding: 14, gap: 8 }}>
      <View style={styles.rowBetween}>
        <View style={styles.rowCenterGap}>
          <Activity size={16} color={theme.limeText} />
          <Text style={[styles.cardHeading, { color: theme.text }]}>Recent Tool Activity</Text>
        </View>
        <Pressable onPress={() => store.launchToolById('history', 'Opened Unified History')}>
          <Text style={monoText({ fontSize: 10, color: theme.limeText })}>History →</Text>
        </Pressable>
      </View>
      {list.map((item) => {
        const tool = ALL_TOOLS.find((t) => t.id === item.toolId) || ALL_TOOLS[0];
        const Icon = tool.icon;
        return (
          <Pressable
            key={item.id}
            onPress={() => store.launchToolById(tool.id)}
            style={[styles.actRow, { backgroundColor: theme.surfaceSubtle }]}
          >
            <SquircleIcon colors={TOOL_GRADIENTS[tool.id]} size={28} radius={9}>
              <Icon size={14} color="#FFFFFF" />
            </SquircleIcon>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: FONTS.sansExtraBold, fontSize: 11, color: theme.text }}>
                {item.label}
              </Text>
              <Text numberOfLines={1} style={{ fontSize: 9.5, color: theme.textMuted }}>{item.meta}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Clock size={10} color={theme.textMuted} />
              <Text style={monoText({ fontSize: 8.5, color: theme.textMuted })}>{item.time}</Text>
              <ChevronRight size={13} color={theme.textMuted} />
            </View>
          </Pressable>
        );
      })}
    </BentoCard>
  );
};

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  rowCenterGap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowGap10: { flexDirection: 'row', gap: 10 },
  cardHeading: { fontFamily: FONTS.sansExtraBold, fontSize: 12 },
  cardSub: { fontFamily: FONTS.sansBold, fontSize: 11 },
  miniPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  customRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
  customLabel: { fontFamily: FONTS.sansBold, fontSize: 11 },
  orderBtn: { padding: 5, borderRadius: 6 },
  grid4: { flexDirection: 'row', flexWrap: 'wrap' },
  grid4Item: { width: '25%' },
  appName: { fontFamily: FONTS.sansBold, fontSize: 10.5, marginTop: 6 },
  pinChip: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  habitTile: { borderRadius: 16, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 4, alignItems: 'center' },
  habitEmpty: { borderRadius: 16, borderWidth: 1, padding: 12, alignItems: 'center' },
  focusBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10, borderRadius: 12 },
  alertCard: { flex: 1, borderRadius: RADII.cardSm, borderWidth: 1, padding: 12, justifyContent: 'space-between' },
  alertIcon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  upiBox: { flexDirection: 'row', alignItems: 'center', padding: 8, borderRadius: 12, gap: 6 },
  noteCard: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 10 },
  emptyNoteCard: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 18 },
  emptyNoteIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  lockedNoteContent: { marginTop: 2, minHeight: 26, borderRadius: 6, overflow: 'hidden', justifyContent: 'center' },
  actRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 8 },
});
