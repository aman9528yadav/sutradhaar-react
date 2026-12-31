import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Line, Circle } from 'react-native-svg';
import {
  Calculator,
  ArrowLeftRight,
  Timer,
  Calendar,
  QrCode,
  Search,
  Trash2,
  Star,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  Grid,
  X,
  Wifi,
  Link as LinkIcon,
  User,
  Clock,
  Flag,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react-native';

export interface LapSplit {
  lap: number;
  split: string;
  total: string;
  isBest?: boolean;
}

export interface HistoryItem {
  id: string;
  type: 'calculator' | 'converter' | 'timer' | 'stopwatch' | 'datecalc' | 'qrcode';
  dateGroup: 'Today' | 'Yesterday' | 'Earlier this week';
  timestamp: string;
  starred?: boolean;
  // calculator
  label?: string;
  expression?: string;
  result?: string;
  subNote?: string;
  // converter
  category?: string;
  fromUnit?: string;
  toUnit?: string;
  fromValue?: string;
  toValue?: string;
  rateInfo?: string;
  // timer
  presetName?: string;
  duration?: string;
  status?: string;
  // stopwatch
  sessionName?: string;
  totalDuration?: string;
  lapsCount?: number;
  bestLap?: string;
  laps?: LapSplit[];
  // datecalc
  mode?: string;
  query?: string;
  breakdown?: string;
  // qrcode
  title?: string;
  qrType?: 'Wi-Fi' | 'URL' | 'Contact' | string;
  action?: string;
  payload?: string;
  displayValue?: string;
}

interface HistoryProps {
  initialItems?: HistoryItem[];
  onReuseInTool?: (item: HistoryItem) => void;
}

const StopwatchIcon = ({ color, size = 14 }: { color: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Line x1="10" y1="2" x2="14" y2="2" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Line x1="12" y1="14" x2="15" y2="11" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Circle cx="12" cy="14" r="8" stroke={color} strokeWidth={2} />
  </Svg>
);

const CATEGORIES = [
  { id: 'all', label: 'All', icon: Grid },
  { id: 'calculator', label: 'Calculator', icon: Calculator },
  { id: 'converter', label: 'Converter', icon: ArrowLeftRight },
  { id: 'timer', label: 'Timer', icon: Timer },
  { id: 'stopwatch', label: 'Stopwatch', icon: StopwatchIcon },
  { id: 'datecalc', label: 'Date Calc', icon: Calendar },
  { id: 'qrcode', label: 'QR Code', icon: QrCode },
] as const;

type CategoryId = (typeof CATEGORIES)[number]['id'];

const TOOL_COLORS: Record<
  CategoryId,
  {
    darkBg: string;
    lightBg: string;
    darkBorder: string;
    lightBorder: string;
    darkText: string;
    lightText: string;
    pillActive: string;
  }
> = {
  all: {
    darkBg: 'rgba(99,102,241,0.16)',
    lightBg: '#EEF2FF',
    darkBorder: 'rgba(99,102,241,0.3)',
    lightBorder: '#C7D2FE',
    darkText: '#A5B4FC',
    lightText: '#4338CA',
    pillActive: '#4F46E5',
  },
  calculator: {
    darkBg: 'rgba(59,130,246,0.16)',
    lightBg: '#EFF6FF',
    darkBorder: 'rgba(59,130,246,0.28)',
    lightBorder: '#BFDBFE',
    darkText: '#60A5FA',
    lightText: '#2563EB',
    pillActive: '#2563EB',
  },
  converter: {
    darkBg: 'rgba(16,185,129,0.16)',
    lightBg: '#ECFDF5',
    darkBorder: 'rgba(16,185,129,0.28)',
    lightBorder: '#A7F3D0',
    darkText: '#34D399',
    lightText: '#059669',
    pillActive: '#059669',
  },
  timer: {
    darkBg: 'rgba(245,158,11,0.16)',
    lightBg: '#FFFBEB',
    darkBorder: 'rgba(245,158,11,0.28)',
    lightBorder: '#FDE68A',
    darkText: '#FBBF24',
    lightText: '#D97706',
    pillActive: '#F59E0B',
  },
  stopwatch: {
    darkBg: 'rgba(244,63,94,0.16)',
    lightBg: '#FFF1F2',
    darkBorder: 'rgba(244,63,94,0.28)',
    lightBorder: '#FECDD3',
    darkText: '#FB7185',
    lightText: '#E11D48',
    pillActive: '#E11D48',
  },
  datecalc: {
    darkBg: 'rgba(139,92,246,0.16)',
    lightBg: '#F5F3FF',
    darkBorder: 'rgba(139,92,246,0.28)',
    lightBorder: '#DDD6FE',
    darkText: '#A78BFA',
    lightText: '#7C3AED',
    pillActive: '#7C3AED',
  },
  qrcode: {
    darkBg: 'rgba(6,182,212,0.16)',
    lightBg: '#ECFEFF',
    darkBorder: 'rgba(6,182,212,0.28)',
    lightBorder: '#A5F3FC',
    darkText: '#22D3EE',
    lightText: '#0891B2',
    pillActive: '#0891B2',
  },
};

const MiniQrPreview = ({ isDark }: { isDark: boolean }) => (
  <View
    style={[
      styles.qrBox,
      {
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#E2E8F0',
      },
    ]}
  >
    <Svg width={32} height={32} viewBox="0 0 36 36">
      <Path
        fill={isDark ? '#22D3EE' : '#1E293B'}
        d="M2 2h10v10H2V2zm2 2v6h6V4H4zm2 2h2v2H6V6zm18-4h10v10H24V2zm2 2v6h6V4h-6zm2 2h2v2h-2V6zM2 24h10v10H2V24zm2 2v6h6v-6H4zm2 2h2v2H6v-2zm10-26h2v4h-2V2zm4 2h2v4h-2V4zm-4 6h4v2h-4v-2zm-2 4h6v2h-6v-2zm8 0h4v4h-4v-4zm6 0h4v2h-4v-2zM2 14h4v2H2v-2zm6 0h4v4H8v-4zm-6 4h4v4H2v-4zm12 2h4v4h-4v-4zm6 2h4v2h-4v-2zm6 2h6v4h-6v-4zm-12 4h4v6h-4v-6zm6 2h4v4h-4v-4zm8 2h4v2h-4v-2z"
      />
    </Svg>
  </View>
);

async function copyToClipboardSafe(text: string) {
  try {
    const Clipboard = await import('expo-clipboard');
    await Clipboard.setStringAsync(text);
  } catch {
    // Fallback if expo-clipboard isn't installed
  }
}

export default function HistoryScreen({ initialItems = [], onReuseInTool }: HistoryProps) {
  const [isDark, setIsDark] = useState(false);
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>(initialItems);
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [expandedLaps, setExpandedLaps] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [selectedDetailItem, setSelectedDetailItem] = useState<HistoryItem | null>(null);

  const palette = useMemo(
    () => ({
      bg: isDark ? '#020617' : '#F8FAFC',
      surface: isDark ? '#0F172A' : '#FFFFFF',
      surfaceAlt: isDark ? '#1E293B' : '#F1F5F9',
      border: isDark ? '#1E293B' : '#E2E8F0',
      text: isDark ? '#F8FAFC' : '#0F172A',
      textMuted: isDark ? '#94A3B8' : '#64748B',
      textSubtle: isDark ? '#64748B' : '#94A3B8',
    }),
    [isDark]
  );

  const triggerToast = (message: string) => {
    setToast({ message, id: Date.now() });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  const categoryCounts = useMemo(() => {
    const base = onlyFavorites ? historyItems.filter((i) => i.starred) : historyItems;
    const counts: Record<string, number> = { all: base.length };
    CATEGORIES.forEach((cat) => {
      if (cat.id !== 'all') {
        counts[cat.id] = base.filter((i) => i.type === cat.id).length;
      }
    });
    return counts;
  }, [historyItems, onlyFavorites]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return historyItems.filter((item) => {
      if (onlyFavorites && !item.starred) return false;
      if (selectedCategory !== 'all' && item.type !== selectedCategory) return false;
      if (!q) return true;

      const haystack = [
        item.label,
        item.expression,
        item.result,
        item.subNote,
        item.category,
        item.fromUnit,
        item.toUnit,
        item.fromValue,
        item.toValue,
        item.presetName,
        item.duration,
        item.sessionName,
        item.totalDuration,
        item.query,
        item.breakdown,
        item.title,
        item.qrType,
        item.payload,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [historyItems, onlyFavorites, selectedCategory, searchQuery]);

  const groupedItems = useMemo(() => {
    const groups: HistoryItem['dateGroup'][] = ['Today', 'Yesterday', 'Earlier this week'];
    return groups
      .map((title) => ({
        title,
        items: filteredItems.filter((item) => item.dateGroup === title),
      }))
      .filter((g) => g.items.length > 0);
  }, [filteredItems]);

  const handleCopy = async (item: HistoryItem) => {
    let text = '';
    switch (item.type) {
      case 'calculator':
        text = `${item.expression ?? ''} = ${item.result ?? ''}`;
        break;
      case 'converter':
        text = `${item.fromValue ?? ''} ${item.fromUnit ?? ''} = ${item.toValue ?? ''} ${item.toUnit ?? ''}`;
        break;
      case 'timer':
        text = `${item.presetName ?? ''} (${item.duration ?? ''})`;
        break;
      case 'stopwatch':
        text = `${item.sessionName ?? ''}: ${item.totalDuration ?? ''}`;
        break;
      case 'datecalc':
        text = `${item.query ?? ''} -> ${item.result ?? ''}`;
        break;
      case 'qrcode':
        text = item.payload ?? '';
        break;
    }

    await copyToClipboardSafe(text);
    setCopiedId(item.id);
    triggerToast(`Copied: ${text.slice(0, 32)}${text.length > 32 ? '...' : ''}`);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleToggleStar = (id: string) => {
    setHistoryItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = !item.starred;
        triggerToast(next ? 'Saved to Favorites' : 'Removed from Favorites');
        return { ...item, starred: next };
      })
    );
  };

  const handleDeleteItem = (id: string) => {
    setHistoryItems((prev) => prev.filter((item) => item.id !== id));
    if (selectedDetailItem?.id === id) setSelectedDetailItem(null);
    triggerToast('History entry deleted');
  };

  const handleClearAll = () => {
    if (selectedCategory === 'all') {
      setHistoryItems([]);
      triggerToast('All history cleared');
    } else {
      const label = CATEGORIES.find((c) => c.id === selectedCategory)?.label ?? selectedCategory;
      setHistoryItems((prev) => prev.filter((i) => i.type !== selectedCategory));
      triggerToast(`Cleared ${label} history`);
    }
    setShowClearConfirm(false);
  };

  const handleReuse = (item: HistoryItem) => {
    setSelectedDetailItem(null);
    onReuseInTool?.(item);
    const toolNames: Record<HistoryItem['type'], string> = {
      calculator: 'Calculator',
      converter: 'Unit Converter',
      timer: 'Timer',
      stopwatch: 'Stopwatch',
      datecalc: 'Date Calculator',
      qrcode: 'QR Scanner & Studio',
    };
    triggerToast(`Loaded into ${toolNames[item.type]}`);
  };

  const renderCardBody = (item: HistoryItem) => {
    const theme = TOOL_COLORS[item.type];
    const accent = isDark ? theme.darkText : theme.lightText;

    switch (item.type) {
      case 'calculator':
        return (
          <View style={styles.cardBody}>
            {item.label ? <Text style={[styles.calcLabel, { color: palette.textMuted }]}>{item.label}</Text> : null}
            <Text numberOfLines={1} style={[styles.monoSm, { color: palette.textSubtle }]}>
              {item.expression}
            </Text>
            <View style={styles.rowBetween}>
              <Text style={[styles.calcResult, styles.mono, { color: palette.text }]}>= {item.result}</Text>
              {item.subNote ? (
                <Text numberOfLines={1} style={[styles.subNote, { color: palette.textSubtle }]}>
                  {item.subNote}
                </Text>
              ) : null}
            </View>
          </View>
        );

      case 'converter':
        return (
          <View style={styles.cardBody}>
            <View style={[styles.converterBox, { backgroundColor: palette.surfaceAlt, borderColor: palette.border }]}>
              <Text style={[styles.monoBold, { color: palette.text }]}>
                {item.fromValue} <Text style={{ color: accent, fontSize: 12 }}>{item.fromUnit}</Text>
              </Text>
              <View style={[styles.arrowBadge, { backgroundColor: isDark ? theme.darkBg : theme.lightBg }]}>
                <ArrowLeftRight size={14} color={accent} />
              </View>
              <Text style={[styles.monoBold, { color: palette.text }]}>
                {item.toValue} <Text style={{ color: accent, fontSize: 12 }}>{item.toUnit}</Text>
              </Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[styles.tinyText, { color: accent }]}>{item.category}</Text>
              <Text style={[styles.tinyText, { color: palette.textSubtle }]}>{item.rateInfo}</Text>
            </View>
          </View>
        );

      case 'timer':
        return (
          <View style={[styles.cardBody, styles.rowBetween]}>
            <View>
              <Text style={[styles.itemTitle, { color: palette.text }]}>{item.presetName}</Text>
              <View style={styles.inlineRow}>
                <CheckCircle2 size={12} color="#10B981" />
                <Text style={styles.statusText}>{item.status}</Text>
              </View>
            </View>
            <View style={[styles.timerPill, { backgroundColor: isDark ? theme.darkBg : theme.lightBg, borderColor: isDark ? theme.darkBorder : theme.lightBorder }]}>
              <Text style={[styles.timerText, styles.mono, { color: accent }]}>{item.duration}</Text>
            </View>
          </View>
        );

      case 'stopwatch': {
        const expanded = !!expandedLaps[item.id];
        return (
          <View style={styles.cardBody}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={[styles.itemTitle, { color: palette.text }]}>{item.sessionName}</Text>
                <View style={styles.inlineRow}>
                  <Text style={[styles.tinyText, { color: palette.textMuted }]}>{item.lapsCount ?? 0} Laps</Text>
                  <Text style={[styles.tinyText, { color: palette.textSubtle }]}>•</Text>
                  <Text style={[styles.tinyText, { color: '#FB7185' }]}>Best: {item.bestLap}</Text>
                </View>
              </View>
              <Text style={[styles.monoBoldLg, { color: palette.text }]}>{item.totalDuration}</Text>
            </View>

            <Pressable
              onPress={() => setExpandedLaps((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
              style={[styles.lapsBtn, { backgroundColor: palette.surfaceAlt }]}
            >
              <View style={styles.inlineRow}>
                <Flag size={12} color="#FB7185" />
                <Text style={[styles.lapsBtnText, { color: palette.textMuted }]}>
                  {expanded ? 'Hide Lap Splits' : `View ${item.lapsCount ?? item.laps?.length ?? 0} Lap Splits`}
                </Text>
              </View>
              {expanded ? <ChevronUp size={14} color={palette.textMuted} /> : <ChevronDown size={14} color={palette.textMuted} />}
            </Pressable>

            {expanded && item.laps && (
              <View style={[styles.lapsDrawer, { backgroundColor: palette.bg, borderColor: palette.border }]}>
                {item.laps.map((lap) => (
                  <View
                    key={lap.lap}
                    style={[
                      styles.lapRow,
                      lap.isBest && { backgroundColor: isDark ? 'rgba(244,63,94,0.16)' : '#FFE4E6' },
                    ]}
                  >
                    <Text style={[styles.monoSm, { color: lap.isBest ? '#E11D48' : palette.textMuted }]}>
                      Lap {lap.lap} {lap.isBest ? '★' : ''}
                    </Text>
                    <Text style={[styles.monoSm, { color: palette.textMuted }]}>+{lap.split}</Text>
                    <Text style={[styles.monoSm, { color: palette.text, fontWeight: '700' }]}>{lap.total}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      }

      case 'datecalc':
        return (
          <View style={styles.cardBody}>
            <View style={styles.rowBetween}>
              <View style={[styles.modeChip, { backgroundColor: isDark ? theme.darkBg : theme.lightBg }]}>
                <Text style={[styles.modeText, { color: accent }]}>{item.mode}</Text>
              </View>
              <Text style={[styles.tinyText, { color: palette.textMuted }]}>{item.query}</Text>
            </View>
            <View style={[styles.rowBetween, { marginTop: 8 }]}>
              <Text style={[styles.dateResult, { color: palette.text }]}>{item.result}</Text>
              <Text style={[styles.tinyText, { color: palette.textMuted }]}>{item.breakdown}</Text>
            </View>
          </View>
        );

      case 'qrcode': {
        const QrIcon = item.qrType === 'Wi-Fi' ? Wifi : item.qrType === 'URL' ? LinkIcon : User;
        return (
          <View style={[styles.cardBody, styles.qrRow]}>
            <MiniQrPreview isDark={isDark} />
            <View style={{ flex: 1 }}>
              <View style={styles.inlineRow}>
                <View style={[styles.qrBadge, { backgroundColor: isDark ? theme.darkBg : theme.lightBg }]}>
                  <QrIcon size={10} color={accent} />
                  <Text style={[styles.qrBadgeText, { color: accent }]}>{item.qrType}</Text>
                </View>
                <Text style={[styles.tinyText, { color: palette.textMuted }]}>• {item.action}</Text>
              </View>
              <Text numberOfLines={1} style={[styles.itemTitle, { color: palette.text, marginTop: 3 }]}>
                {item.title}
              </Text>
              <Text numberOfLines={1} style={[styles.monoSm, { color: palette.textMuted }]}>
                {item.displayValue}
              </Text>
            </View>
          </View>
        );
      }
    }
  };

  const clearLabel =
    selectedCategory === 'all'
      ? 'All History'
      : `${CATEGORIES.find((c) => c.id === selectedCategory)?.label ?? ''} History`;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: palette.border }]}>
        <View style={styles.rowBetween}>
          <View>
            <View style={styles.inlineRow}>
              <Text style={[styles.title, { color: palette.text }]}>
                {onlyFavorites ? 'Saved Items' : 'History'}
              </Text>
              <View style={[styles.countPill, { backgroundColor: isDark ? 'rgba(99,102,241,0.2)' : '#E0E7FF' }]}>
                <Text style={[styles.countText, { color: isDark ? '#A5B4FC' : '#4338CA' }]}>
                  {filteredItems.length}
                </Text>
              </View>
            </View>
            <Text style={[styles.subtitle, { color: palette.textMuted }]}>All-in-One Utility Activity Log</Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => setOnlyFavorites((v) => !v)}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: onlyFavorites ? 'rgba(245,158,11,0.2)' : palette.surface,
                  borderColor: onlyFavorites ? 'rgba(245,158,11,0.45)' : palette.border,
                },
              ]}
            >
              <Star size={16} color="#FBBF24" fill={onlyFavorites ? '#FBBF24' : 'transparent'} />
            </Pressable>

            <Pressable
              onPress={() => setIsDark((v) => !v)}
              style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
            >
              {isDark ? <Sun size={16} color="#FBBF24" /> : <Moon size={16} color="#334155" />}
            </Pressable>

            {historyItems.length > 0 && (
              <Pressable
                onPress={() => setShowClearConfirm(true)}
                style={[
                  styles.clearBtn,
                  {
                    backgroundColor: isDark ? 'rgba(244,63,94,0.12)' : '#FFF1F2',
                    borderColor: isDark ? 'rgba(244,63,94,0.28)' : '#FECDD3',
                  },
                ]}
              >
                <Trash2 size={14} color="#E11D48" />
                <Text style={styles.clearText}>Clear</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Search Input */}
        <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Search size={16} color={palette.textSubtle} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search calculations, units, QR codes, laps..."
            placeholderTextColor={palette.textSubtle}
            style={[styles.searchInput, { color: palette.text }]}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <X size={15} color={palette.textSubtle} />
            </Pressable>
          )}
        </View>

        {/* Category Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = selectedCategory === cat.id;
            const theme = TOOL_COLORS[cat.id];
            const count = categoryCounts[cat.id] ?? 0;

            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: active ? theme.pillActive : palette.surface,
                    borderColor: active ? theme.pillActive : palette.border,
                  },
                ]}
              >
                <Icon size={14} color={active ? '#FFFFFF' : palette.textMuted} />
                <Text style={[styles.pillText, { color: active ? '#FFFFFF' : palette.textMuted }]}>{cat.label}</Text>
                <View style={[styles.pillBadge, { backgroundColor: active ? 'rgba(255,255,255,0.25)' : palette.surfaceAlt }]}>
                  <Text style={[styles.pillBadgeText, { color: active ? '#FFFFFF' : palette.textMuted }]}>{count}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Feed */}
      <ScrollView contentContainerStyle={styles.feed} showsVerticalScrollIndicator={false}>
        {groupedItems.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: palette.surfaceAlt }]}>
              <Clock size={30} color={palette.textSubtle} />
            </View>
            <Text style={[styles.emptyTitle, { color: palette.text }]}>No history records found</Text>
            <Text style={[styles.emptyDesc, { color: palette.textMuted }]}>
              {searchQuery
                ? `No results match "${searchQuery}".`
                : onlyFavorites
                ? 'No starred items yet. Tap the star icon on any card to save it.'
                : 'Your calculations, conversions, timers, and QR scans will appear here.'}
            </Text>
          </View>
        ) : (
          groupedItems.map((group) => (
            <View key={group.title} style={styles.group}>
              <View style={styles.rowBetween}>
                <Text style={[styles.groupTitle, { color: palette.textMuted }]}>{group.title}</Text>
                <Text style={[styles.tinyText, { color: palette.textSubtle }]}>
                  {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                </Text>
              </View>

              {group.items.map((item) => {
                const catMeta = CATEGORIES.find((c) => c.id === item.type);
                const Icon = catMeta?.icon ?? Calculator;
                const theme = TOOL_COLORS[item.type];
                const accent = isDark ? theme.darkText : theme.lightText;
                const isCopied = copiedId === item.id;

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setSelectedDetailItem(item)}
                    style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
                  >
                    <View style={styles.rowBetween}>
                      <View style={styles.inlineRow}>
                        <View
                          style={[
                            styles.typeBadge,
                            {
                              backgroundColor: isDark ? theme.darkBg : theme.lightBg,
                              borderColor: isDark ? theme.darkBorder : theme.lightBorder,
                            },
                          ]}
                        >
                          <Icon size={12} color={accent} />
                          <Text style={[styles.typeBadgeText, { color: accent }]}>{catMeta?.label}</Text>
                        </View>
                        <Text style={[styles.tinyText, { color: palette.textSubtle }]}>{item.timestamp}</Text>
                      </View>

                      <View style={styles.inlineRow}>
                        <Pressable onPress={() => handleCopy(item)} style={styles.actionBtn}>
                          {isCopied ? <Check size={14} color="#10B981" /> : <Copy size={14} color={palette.textMuted} />}
                        </Pressable>
                        <Pressable onPress={() => handleToggleStar(item.id)} style={styles.actionBtn}>
                          <Star size={14} color="#FBBF24" fill={item.starred ? '#FBBF24' : 'transparent'} />
                        </Pressable>
                        <Pressable onPress={() => handleDeleteItem(item.id)} style={styles.actionBtn}>
                          <Trash2 size={14} color="#E11D48" />
                        </Pressable>
                      </View>
                    </View>

                    {renderCardBody(item)}
                  </Pressable>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      {/* Toast */}
      {toast && (
        <View pointerEvents="none" style={styles.toast}>
          <CheckCircle2 size={16} color="#34D399" />
          <Text numberOfLines={1} style={styles.toastText}>
            {toast.message}
          </Text>
        </View>
      )}

      {/* Detail Bottom Sheet Modal */}
      <Modal visible={!!selectedDetailItem} transparent animationType="slide" onRequestClose={() => setSelectedDetailItem(null)}>
        <Pressable style={styles.backdrop} onPress={() => setSelectedDetailItem(null)}>
          <Pressable style={[styles.sheet, { backgroundColor: palette.surface, borderColor: palette.border }]} onPress={() => {}}>
            <View style={styles.grabber} />
            {selectedDetailItem && (
              <>
                <View style={styles.rowBetween}>
                  <Text style={styles.sheetTitle}>
                    {CATEGORIES.find((c) => c.id === selectedDetailItem.type)?.label} Details
                  </Text>
                  <Pressable onPress={() => setSelectedDetailItem(null)}>
                    <X size={18} color={palette.textMuted} />
                  </Pressable>
                </View>

                {renderCardBody(selectedDetailItem)}

                <View style={styles.sheetActions}>
                  <Pressable
                    onPress={async () => {
                      await handleCopy(selectedDetailItem);
                      setSelectedDetailItem(null);
                    }}
                    style={[styles.secondaryBtn, { backgroundColor: palette.surfaceAlt }]}
                  >
                    <Copy size={15} color={palette.text} />
                    <Text style={[styles.secondaryBtnText, { color: palette.text }]}>Copy Result</Text>
                  </Pressable>

                  <Pressable onPress={() => handleReuse(selectedDetailItem)} style={styles.primaryBtn}>
                    <ExternalLink size={15} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>Reuse in Tool</Text>
                  </Pressable>
                </View>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Clear Confirmation Modal */}
      <Modal visible={showClearConfirm} transparent animationType="fade" onRequestClose={() => setShowClearConfirm(false)}>
        <Pressable style={styles.centerBackdrop} onPress={() => setShowClearConfirm(false)}>
          <Pressable style={[styles.dialog, { backgroundColor: palette.surface, borderColor: palette.border }]} onPress={() => {}}>
            <View style={styles.alertIcon}>
              <AlertCircle size={22} color="#E11D48" />
            </View>
            <Text style={[styles.dialogTitle, { color: palette.text }]}>Clear {clearLabel}?</Text>
            <Text style={[styles.dialogDesc, { color: palette.textMuted }]}>
              This will permanently remove these logs from your utility history.
            </Text>
            <View style={styles.sheetActions}>
              <Pressable
                onPress={() => setShowClearConfirm(false)}
                style={[styles.secondaryBtn, { backgroundColor: palette.surfaceAlt }]}
              >
                <Text style={[styles.secondaryBtnText, { color: palette.text }]}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleClearAll} style={styles.dangerBtn}>
                <Text style={styles.primaryBtnText}>Yes, Clear</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10, borderBottomWidth: 1, gap: 10 },
  title: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 12, marginTop: 2 },
  countPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  countText: { fontSize: 12, fontWeight: '700' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, height: 38, borderRadius: 14, borderWidth: 1 },
  clearText: { color: '#E11D48', fontSize: 12, fontWeight: '700' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, height: 42, borderRadius: 16, borderWidth: 1 },
  searchInput: { flex: 1, fontSize: 13 },
  pillsRow: { gap: 8, paddingVertical: 2 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 1 },
  pillText: { fontSize: 12, fontWeight: '600' },
  pillBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999 },
  pillBadgeText: { fontSize: 10, fontWeight: '700' },
  feed: { padding: 16, paddingBottom: 96, gap: 18 },
  group: { gap: 10 },
  groupTitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  card: { borderRadius: 24, borderWidth: 1, padding: 14, gap: 6 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  typeBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 12, borderWidth: 1 },
  typeBadgeText: { fontSize: 11, fontWeight: '700' },
  actionBtn: { padding: 6 },
  cardBody: { marginTop: 4, gap: 4 },
  calcLabel: { fontSize: 12, fontWeight: '600' },
  calcResult: { fontSize: 20, fontWeight: '800' },
  subNote: { fontSize: 11, maxWidth: '52%' },
  mono: { fontVariant: ['tabular-nums'] },
  monoSm: { fontSize: 12, fontVariant: ['tabular-nums'] },
  monoBold: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  monoBoldLg: { fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  converterBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: 14, borderWidth: 1 },
  arrowBadge: { padding: 6, borderRadius: 999 },
  tinyText: { fontSize: 11 },
  itemTitle: { fontSize: 14, fontWeight: '700' },
  statusText: { fontSize: 11, fontWeight: '600', color: '#10B981' },
  timerPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 1 },
  timerText: { fontSize: 17, fontWeight: '800' },
  lapsBtn: { marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10 },
  lapsBtnText: { fontSize: 12, fontWeight: '600' },
  lapsDrawer: { marginTop: 6, borderRadius: 12, borderWidth: 1, padding: 6, gap: 4 },
  lapRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  modeChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  modeText: { fontSize: 11, fontWeight: '700' },
  dateResult: { fontSize: 17, fontWeight: '800' },
  qrRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qrBox: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  qrBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  qrBadgeText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  emptyState: { alignItems: 'center', paddingVertical: 64, paddingHorizontal: 24, gap: 8 },
  emptyIcon: { width: 64, height: 64, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptyDesc: { fontSize: 12, textAlign: 'center', maxWidth: 260 },
  toast: { position: 'absolute', bottom: 28, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#0F172A', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, maxWidth: '90%' },
  toastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end', padding: 12 },
  sheet: { borderRadius: 28, borderWidth: 1, padding: 20, gap: 14 },
  grabber: { width: 40, height: 4, borderRadius: 999, backgroundColor: 'rgba(148,163,184,0.4)', alignSelf: 'center' },
  sheetTitle: { fontSize: 13, fontWeight: '800', color: '#6366F1', textTransform: 'uppercase' },
  sheetActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  secondaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 13, borderRadius: 16 },
  secondaryBtnText: { fontSize: 13, fontWeight: '700' },
  primaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 13, borderRadius: 16, backgroundColor: '#4F46E5' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  centerBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  dialog: { width: '100%', maxWidth: 330, borderRadius: 28, borderWidth: 1, padding: 20, gap: 10 },
  alertIcon: { width: 44, height: 44, borderRadius: 16, backgroundColor: 'rgba(244,63,94,0.15)', alignItems: 'center', justifyContent: 'center' },
  dialogTitle: { fontSize: 16, fontWeight: '800' },
  dialogDesc: { fontSize: 12, lineHeight: 18 },
  dangerBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 16, backgroundColor: '#E11D48' },
});