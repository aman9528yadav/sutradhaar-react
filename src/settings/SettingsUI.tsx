import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet
} from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { ChevronRight } from 'lucide-react-native';
import { ThemeColors } from './constants';

/**
 * Custom Sutradhaar Brand Emblem (SVG)
 */
export const SutradhaarEmblem = ({ size = 20, color = '#4F46E5' }) => (
  <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
    <Path
      d="M14 2.5L23.959 8.25V19.75L14 25.5L4.041 19.75V8.25L14 2.5Z"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <Path
      d="M8.5 11.5C11.5 9.5 16.5 9.5 19.5 11.5M8.5 16.5C11.5 18.5 16.5 18.5 19.5 16.5"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
    />
    <Circle cx={14} cy={14} r={2.2} fill={color} />
  </Svg>
);

/**
 * Tactile Toggle Switch Row
 */
export const SettingToggleRow = ({
  label,
  description,
  enabled,
  onChange,
  theme,
  badge
}: {
  label: string;
  description?: string;
  enabled: boolean;
  onChange: (val: boolean) => void;
  theme: ThemeColors;
  badge?: string;
}) => (
  <Pressable
    onPress={() => onChange(!enabled)}
    style={({ pressed }) => [styles.toggleRow, pressed && { opacity: 0.72 }]}
  >
    <View style={styles.toggleTextWrap}>
      <View style={styles.toggleTitleRow}>
        <Text style={[styles.toggleLabel, { color: theme.heading }]}>{label}</Text>
        {badge ? (
          <View
            style={[
              styles.badgePill,
              {
                backgroundColor: theme.isDark ? 'rgba(49, 46, 129, 0.55)' : '#EEF2FF',
                borderColor: theme.isDark ? '#3730A3' : '#E0E7FF'
              }
            ]}
          >
            <Text style={[styles.badgeText, { color: theme.accentText }]}>{badge}</Text>
          </View>
        ) : null}
      </View>
      {description ? (
        <Text style={[styles.toggleDesc, { color: theme.subtext }]}>{description}</Text>
      ) : null}
    </View>

    <View
      style={[
        styles.switchTrack,
        { backgroundColor: enabled ? theme.accent : theme.isDark ? '#334155' : '#E2E8F0' }
      ]}
    >
      <View
        style={[
          styles.switchThumb,
          { transform: [{ translateX: enabled ? 18 : 0 }] }
        ]}
      />
    </View>
  </Pressable>
);

/**
 * Single-Row Navigation Card for the Main Settings Screen
 */
export const SettingsNavigationCard = ({
  title,
  subtitle,
  icon: Icon,
  tileBg,
  tileIconColor,
  onPress,
  theme,
  badgeText,
  showDot
}: {
  title: string;
  subtitle: string;
  icon: any;
  tileBg: string;
  tileIconColor: string;
  onPress: () => void;
  theme: ThemeColors;
  badgeText?: string;
  showDot?: boolean;
}) => (
  <TouchableOpacity
    activeOpacity={0.78}
    onPress={onPress}
    style={[
      styles.navCard,
      {
        backgroundColor: theme.card,
        borderColor: theme.cardBorder
      }
    ]}
  >
    <View style={[styles.navIconTile, { backgroundColor: tileBg }]}>
      <Icon size={20} color={tileIconColor} strokeWidth={2} />
      {showDot ? (
        <View style={[styles.dotIndicator, { borderColor: theme.card }]} />
      ) : null}
    </View>

    <View style={styles.navTextWrap}>
      <View style={styles.navTitleRow}>
        <Text style={[styles.navTitle, { color: theme.heading }]} numberOfLines={1}>
          {title}
        </Text>
        {badgeText ? (
          <View
            style={[
              styles.updateBadge,
              {
                backgroundColor: theme.isDark ? 'rgba(120, 53, 15, 0.55)' : '#FFFBEB',
                borderColor: theme.isDark ? '#92400E' : '#FDE68A'
              }
            ]}
          >
            <Text
              style={[
                styles.updateBadgeText,
                { color: theme.isDark ? '#FCD34D' : '#B45309' }
              ]}
            >
              {badgeText}
            </Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.navSubtitle, { color: theme.subtext }]} numberOfLines={1}>
        {subtitle}
      </Text>
    </View>

    <ChevronRight size={18} color={theme.isDark ? '#64748B' : '#94A3B8'} />
  </TouchableOpacity>
);

/**
 * Rounded Section Container for Sub-Pages
 */
export const SubPageSectionCard = ({
  title,
  children,
  theme
}: {
  title?: string;
  children: React.ReactNode;
  theme: ThemeColors;
}) => (
  <View
    style={[
      styles.sectionCard,
      { backgroundColor: theme.card, borderColor: theme.cardBorder }
    ]}
  >
    {title ? (
      <Text style={[styles.sectionTitle, { color: theme.subtext }]}>{title}</Text>
    ) : null}
    {children}
  </View>
);

/**
 * Selectable Pill / Grid Option Chip
 */
export const OptionChip = ({
  label,
  active,
  onPress,
  theme,
  style
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  theme: ThemeColors;
  style?: any;
}) => (
  <TouchableOpacity
    activeOpacity={0.78}
    onPress={onPress}
    style={[
      styles.optionChip,
      {
        borderColor: active ? theme.accent : theme.subtleBorder,
        backgroundColor: active ? theme.accentSoft : theme.isDark ? '#0F172A' : '#FFFFFF'
      },
      style
    ]}
  >
    <Text
      style={[
        styles.optionChipText,
        { color: active ? theme.accentText : theme.label }
      ]}
      numberOfLines={1}
    >
      {label}
    </Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6
  },
  toggleTextWrap: { flex: 1 },
  toggleTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  toggleLabel: { fontSize: 13.5, fontWeight: '600' },
  toggleDesc: { fontSize: 11.5, marginTop: 2, lineHeight: 16 },
  badgePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1
  },
  badgeText: { fontSize: 10, fontWeight: '600' },
  switchTrack: {
    width: 42,
    height: 24,
    borderRadius: 12,
    padding: 2,
    justifyContent: 'center'
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF'
  },
  navCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 18,
    borderWidth: 1,
    width: '100%'
  },
  navIconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  dotIndicator: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#F59E0B',
    borderWidth: 2
  },
  navTextWrap: { flex: 1 },
  navTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  navTitle: { fontSize: 14.5, fontWeight: '700', flexShrink: 1 },
  navSubtitle: { fontSize: 12, marginTop: 2 },
  updateBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1
  },
  updateBadgeText: { fontSize: 10, fontWeight: '700' },
  sectionCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 10
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase'
  },
  optionChip: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  optionChipText: { fontSize: 12, fontWeight: '600' }
});