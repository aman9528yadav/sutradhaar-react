import React, { useEffect, useState } from 'react';
import {
  Platform,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { SecuritySubPage } from './SecuritySubPage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import {
  Sun,
  Moon,
  Check,
  CheckCircle2,
  X,
  Download,
  Pause,
  Play,
  RefreshCw,
  Wifi,
  ChevronDown,
  Lock,
  Laptop,
  LogOut,
  HardDrive,
  Upload,
  Trash2,
  RotateCcw,
  SlidersHorizontal,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Columns2,
  Rows3
} from 'lucide-react-native';
import {
  ACCENT_OPTIONS,
  SettingsState,
  ThemeColors
} from './constants';
import { DEFAULT_WIDGET_CONFIG, type WidgetConfigItem } from '../dashboard/logic/toolsData';

const DASHBOARD_STORAGE_KEY = 'sutradhaar_dashboard_v1';
import {
  SubPageSectionCard,
  SettingToggleRow,
  OptionChip
} from './components';

interface SubPageContentProps {
  categoryId: string;
  settings: SettingsState;
  updateSetting: (key: keyof SettingsState, value: any, msg?: string) => void;
  toggleColorMode: () => void;
  theme: ThemeColors;
  installedVersion: string;
  installedBuild: string;
  targetUpdate: { version: string; build: string; sizeMB: number; summary: string };
  isUpdateAvailable: boolean;
  updateStatus: string;
  downloadProgress: number;
  downloadSpeed: number;
  lastChecked: string;
  allReleasesExpanded: boolean;
  setAllReleasesExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  expandedReleaseVersion: string | null;
  toggleReleaseItem: (version: string) => void;
  releaseFilter: string;
  setReleaseFilter: (chip: string) => void;
  visibleReleases: Array<{
    version: string;
    tag: string;
    date: string;
    size: string;
    highlights: string[];
  }>;
  showWhatsNewBanner: boolean;
  setShowWhatsNewBanner: (val: boolean) => void;
  handleCheckForUpdates: () => void;
  handleDownloadAndInstall: () => void;
  handleTogglePauseDownload: () => void;
  handleCancelDownload: () => void;
  devices: Array<{ id: string; name: string; location: string; current: boolean }>;
  handleRevokeDevice: (id: string, name: string) => void;
  cacheClearedConfirm: boolean;
  handleClearCache: () => void;
  confirmResetModal: boolean;
  setConfirmResetModal: (val: boolean) => void;
  handleResetAllSettings: () => void;
  showToast: (msg: string) => void;
  dashboardStore?: any;
}

export function SubPageContent({
  categoryId,
  settings,
  updateSetting,
  toggleColorMode,
  theme,
  installedVersion,
  installedBuild,
  targetUpdate,
  isUpdateAvailable,
  updateStatus,
  downloadProgress,
  downloadSpeed,
  lastChecked,
  allReleasesExpanded,
  setAllReleasesExpanded,
  expandedReleaseVersion,
  toggleReleaseItem,
  releaseFilter,
  setReleaseFilter,
  visibleReleases,
  showWhatsNewBanner,
  setShowWhatsNewBanner,
  handleCheckForUpdates,
  handleDownloadAndInstall,
  handleTogglePauseDownload,
  handleCancelDownload,
  devices,
  handleRevokeDevice,
  cacheClearedConfirm,
  handleClearCache,
  confirmResetModal,
  setConfirmResetModal,
  handleResetAllSettings,
  showToast,
  dashboardStore
}: SubPageContentProps) {
  const [dashWidgetConfig, setDashWidgetConfig] = useState<WidgetConfigItem[]>(DEFAULT_WIDGET_CONFIG);
  const [dashCompact, setDashCompact] = useState(false);

  useEffect(() => {
    if (categoryId !== 'general') return;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(DASHBOARD_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.widgetConfig)) setDashWidgetConfig(parsed.widgetConfig);
        if (typeof parsed.isCompactDensity === 'boolean') setDashCompact(parsed.isCompactDensity);
      } catch {}
    })();
  }, [categoryId]);

  const persistDashboard = async (patch: { widgetConfig?: WidgetConfigItem[]; isCompactDensity?: boolean }) => {
    try {
      const raw = await AsyncStorage.getItem(DASHBOARD_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      await AsyncStorage.setItem(DASHBOARD_STORAGE_KEY, JSON.stringify({ ...parsed, ...patch }));
    } catch {}
  };

  const widgetConfig: WidgetConfigItem[] = dashboardStore?.widgetConfig ?? dashWidgetConfig;
  const compactMode: boolean = dashboardStore?.isCompactDensity ?? dashCompact;

  const toggleDashWidget = (id: string) => {
    if (dashboardStore?.toggleWidgetVisibility) { dashboardStore.toggleWidgetVisibility(id); return; }
    setDashWidgetConfig((prev) => {
      const next = prev.map((w: WidgetConfigItem) => (w.id === id ? { ...w, visible: !w.visible } : w));
      persistDashboard({ widgetConfig: next });
      return next;
    });
  };

  const moveDashWidget = (index: number, dir: -1 | 1) => {
    if (dashboardStore?.moveWidgetOrder) { dashboardStore.moveWidgetOrder(index, dir); return; }
    setDashWidgetConfig((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      persistDashboard({ widgetConfig: next });
      return next;
    });
  };

  const resetDashLayout = () => {
    if (dashboardStore?.resetDashboardLayout) { dashboardStore.resetDashboardLayout(); showToast('Dashboard layout reset'); return; }
    setDashWidgetConfig(DEFAULT_WIDGET_CONFIG);
    setDashCompact(false);
    persistDashboard({ widgetConfig: DEFAULT_WIDGET_CONFIG, isCompactDensity: false });
    showToast('Dashboard layout reset');
  };

  const setCompact = (next: boolean) => {
    if (dashboardStore?.setIsCompactDensity) dashboardStore.setIsCompactDensity(next);
    setDashCompact(next);
    persistDashboard({ isCompactDensity: next });
  };

  // 1. GENERAL
  if (categoryId === 'general') {
    return (
      <>
        <SubPageSectionCard title="Dashboard" theme={theme}>
          <View style={styles.inlineLabelRow}>
            <SlidersHorizontal size={14} color={theme.accentText} />
            <Text style={[styles.inlineLabel, { color: theme.label }]}>Header & Layout</Text>
          </View>
          <Text style={{ fontSize: 12, color: theme.subtext, marginBottom: 10 }}>
            Customize dashboard widgets, order, and density. Changes apply next time you open Dashboard.
          </Text>

          <View style={styles.rowGap}>
            <OptionChip
              label={compactMode ? 'Compact' : 'Comfy'}
              active={compactMode}
              onPress={() => {
                const next = !compactMode;
                setCompact(next);
                showToast(next ? 'Dashboard: Compact' : 'Dashboard: Comfy');
              }}
              theme={theme}
            />
            <TouchableOpacity onPress={resetDashLayout} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 }}>
              <RotateCcw size={13} color={theme.subtext} />
              <Text style={{ fontSize: 12, color: theme.subtext, fontWeight: '600' }}>Reset layout</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.divider }]} />

          {widgetConfig.map((w, idx) => (
            <View key={w.id} style={[styles.dashRow, { borderBottomColor: theme.divider }]}>
              <TouchableOpacity onPress={() => toggleDashWidget(w.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                {w.visible ? <Eye size={16} color={theme.accentText} /> : <EyeOff size={16} color={theme.subtext} />}
                <Text style={{ fontSize: 13, color: w.visible ? theme.heading : theme.subtext, textDecorationLine: w.visible ? 'none' : 'line-through', fontWeight: '600' }}>
                  {w.label}
                </Text>
              </TouchableOpacity>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity disabled={idx === 0} onPress={() => moveDashWidget(idx, -1)} style={[styles.orderBtn, { opacity: idx === 0 ? 0.35 : 1, backgroundColor: theme.segmentedTrack }]}>
                  <ArrowUp size={14} color={theme.heading} />
                </TouchableOpacity>
                <TouchableOpacity disabled={idx === widgetConfig.length - 1} onPress={() => moveDashWidget(idx, 1)} style={[styles.orderBtn, { opacity: idx === widgetConfig.length - 1 ? 0.35 : 1, backgroundColor: theme.segmentedTrack }]}>
                  <ArrowDown size={14} color={theme.heading} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </SubPageSectionCard>
      </>
    );
  }

  // 2. APPEARANCE & THEME
  if (categoryId === 'appearance') {
    const surfaceOptions = theme.isDark
      ? [
          { id: 'midnight', label: 'Midnight', dot: '#0B0F17', border: '#475569' },
          { id: 'oled', label: 'Pure OLED', dot: '#000000', border: '#64748B' },
          { id: 'deepIndigo', label: 'Deep Indigo', dot: '#0D1021', border: '#818CF8' }
        ]
      : [
          { id: 'crisp', label: 'Crisp Light', dot: '#F8F9FA', border: '#CBD5E1' },
          { id: 'paper', label: 'Soft Paper', dot: '#F7F4EF', border: '#D6D3D1' },
          { id: 'contrast', label: 'Contrast', dot: '#FFFFFF', border: '#0F172A' }
        ];

    return (
      <>
        <SubPageSectionCard title="Color Mode" theme={theme}>
          <View style={styles.rowGap}>
            {[
              { id: 'light', label: 'Light Mode', icon: Sun },
              { id: 'dark', label: 'Dark Mode', icon: Moon }
            ].map((mode) => {
              const active = settings.colorMode === mode.id;
              const ModeIcon = mode.icon;
              return (
                <TouchableOpacity
                  key={mode.id}
                  activeOpacity={0.78}
                  onPress={() => toggleColorMode()}
                  style={[
                    styles.modeCard,
                    {
                      borderColor: active ? theme.accent : theme.subtleBorder,
                      backgroundColor: active ? theme.accentSoft : theme.subtleBox
                    }
                  ]}
                >
                  <ModeIcon size={16} color={active ? theme.accentText : theme.label} />
                  <Text
                    style={[
                      styles.modeText,
                      { color: active ? theme.accentText : theme.label }
                    ]}
                  >
                    {mode.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </SubPageSectionCard>

        <SubPageSectionCard
          title={theme.isDark ? 'Dark Surface Presets' : 'Light Surface Presets'}
          theme={theme}
        >
          <View style={styles.rowGap}>
            {surfaceOptions.map((item) => {
              const key: keyof SettingsState = theme.isDark ? 'darkSurfaceTheme' : 'surfaceTheme';
              const active = settings[key] === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.78}
                  onPress={() => updateSetting(key, item.id, `Surface: ${item.label}`)}
                  style={[
                    styles.surfaceCard,
                    {
                      borderColor: active ? theme.accent : theme.subtleBorder,
                      backgroundColor: active ? theme.accentSoft : theme.subtleBox
                    }
                  ]}
                >
                  <View style={styles.surfaceCardTop}>
                    <View
                      style={[
                        styles.surfaceDot,
                        { backgroundColor: item.dot, borderColor: item.border }
                      ]}
                    />
                    {active ? <Check size={14} color={theme.accentText} strokeWidth={2.5} /> : null}
                  </View>
                  <Text style={[styles.surfaceLabel, { color: theme.heading }]}>{item.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </SubPageSectionCard>

        <SubPageSectionCard title="Brand Accent Color" theme={theme}>
          <View style={styles.rowGap}>
            {Object.entries(ACCENT_OPTIONS).map(([key, item]) => {
              const selected = settings.accentColor === key;
              return (
                <TouchableOpacity
                  key={key}
                  activeOpacity={0.78}
                  onPress={() => updateSetting('accentColor', key, `Accent: ${item.name}`)}
                  style={[
                    styles.accentChip,
                    {
                      borderColor: selected ? item.hex : theme.subtleBorder,
                      backgroundColor: selected
                        ? theme.isDark
                          ? item.softDark
                          : item.softLight
                        : theme.subtleBox
                    }
                  ]}
                >
                  <View style={[styles.accentDot, { backgroundColor: item.hex }]}>
                    {selected ? <Check size={10} color="#FFFFFF" strokeWidth={3} /> : null}
                  </View>
                  <Text style={[styles.accentLabel, { color: theme.label }]}>{item.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </SubPageSectionCard>

        <SubPageSectionCard title="Text Size & Density" theme={theme}>
          <Text style={[styles.inlineLabel, { color: theme.label }]}>Text Size</Text>
          <View style={[styles.segmentedTrack, { backgroundColor: theme.segmentedTrack }]}>
            {[
              { id: 'small', label: 'Small' },
              { id: 'default', label: 'Default' },
              { id: 'large', label: 'Large' }
            ].map((sz) => {
              const active = settings.textSize === sz.id;
              return (
                <TouchableOpacity
                  key={sz.id}
                  activeOpacity={0.78}
                  onPress={() => updateSetting('textSize', sz.id, `Text size: ${sz.label}`)}
                  style={[
                    styles.segmentedBtn,
                    active && { backgroundColor: theme.segmentedActive }
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentedText,
                      { color: active ? theme.heading : theme.subtext }
                    ]}
                  >
                    {sz.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <SettingToggleRow
            label="Compact Card Density"
            description="Reduce vertical padding for dense information lists"
            enabled={settings.compactDensity}
            onChange={(val) => updateSetting('compactDensity', val)}
            theme={theme}
          />
        </SubPageSectionCard>
      </>
    );
  }

  // 3. APP UPDATE
  if (categoryId === 'updates') {
    const isBusy =
      updateStatus === 'downloading' ||
      updateStatus === 'paused' ||
      updateStatus === 'installing';

    return (
      <>
        {showWhatsNewBanner ? (
          <View
            style={[
              styles.bannerCard,
              {
                backgroundColor: theme.isDark ? 'rgba(6, 78, 59, 0.4)' : '#ECFDF5',
                borderColor: theme.isDark ? '#065F46' : '#A7F3D0'
              }
            ]}
          >
            <View style={{ flex: 1 }}>
              <View style={styles.inlineLabelRow}>
                <CheckCircle2 size={15} color={theme.isDark ? '#6EE7B7' : '#059669'} />
                <Text
                  style={[
                    styles.bannerTitle,
                    { color: theme.isDark ? '#6EE7B7' : '#065F46' }
                  ]}
                >
                  What&apos;s new in {installedVersion}
                </Text>
              </View>
              <Text
                style={[
                  styles.bannerDesc,
                  { color: theme.isDark ? '#A7F3D0' : '#047857' }
                ]}
              >
                You&apos;re running the latest build. Expand All Releases below for full notes.
              </Text>
            </View>
            <TouchableOpacity onPress={() => setShowWhatsNewBanner(false)} hitSlop={8}>
              <X size={16} color={theme.isDark ? '#6EE7B7' : '#047857'} />
            </TouchableOpacity>
          </View>
        ) : null}

        <SubPageSectionCard title="Version Status" theme={theme}>
          <View style={styles.spaceBetweenRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.versionHeading, { color: theme.heading }]}>
                Sutradhaar {installedVersion}
              </Text>
              <Text style={[styles.smallMeta, { color: theme.subtext }]}>
                {installedBuild} • {lastChecked}
              </Text>
            </View>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor:
                    isUpdateAvailable || isBusy
                      ? theme.isDark
                        ? 'rgba(120, 53, 15, 0.55)'
                        : '#FFFBEB'
                      : theme.isDark
                      ? 'rgba(6, 78, 59, 0.55)'
                      : '#ECFDF5',
                  borderColor:
                    isUpdateAvailable || isBusy
                      ? theme.isDark
                        ? '#92400E'
                        : '#FDE68A'
                      : theme.isDark
                      ? '#065F46'
                      : '#A7F3D0'
                }
              ]}
            >
              <Text
                style={[
                  styles.statusPillText,
                  {
                    color:
                      isUpdateAvailable || isBusy
                        ? theme.isDark
                          ? '#FCD34D'
                          : '#B45309'
                        : theme.isDark
                        ? '#6EE7B7'
                        : '#047857'
                  }
                ]}
              >
                {updateStatus === 'downloading'
                  ? 'Downloading'
                  : updateStatus === 'paused'
                  ? 'Paused'
                  : updateStatus === 'installing'
                  ? 'Installing'
                  : isUpdateAvailable
                  ? 'Update available'
                  : updateStatus === 'checking'
                  ? 'Checking...'
                  : 'Up to date'}
              </Text>
            </View>
          </View>

          {isUpdateAvailable && !isBusy ? (
            <View
              style={[
                styles.innerBox,
                { backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }
              ]}
            >
              <View style={styles.spaceBetweenRow}>
                <Text style={[styles.innerBoxTitle, { color: theme.heading }]}>
                  New Version: {targetUpdate.version}
                </Text>
                <Text style={[styles.smallMeta, { color: theme.subtext }]}>
                  {targetUpdate.sizeMB.toFixed(1)} MB
                </Text>
              </View>
              <Text style={[styles.innerBoxDesc, { color: theme.subtext }]}>
                {targetUpdate.summary}
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleDownloadAndInstall}
                style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
              >
                <Download size={15} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>Download & Install</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {updateStatus === 'downloading' || updateStatus === 'paused' ? (
            <View
              style={[
                styles.innerBox,
                { backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }
              ]}
            >
              <View style={styles.spaceBetweenRow}>
                <Text style={[styles.innerBoxTitle, { color: theme.heading }]}>
                  {updateStatus === 'paused'
                    ? `Paused: ${targetUpdate.version}`
                    : `Downloading ${targetUpdate.version}...`}
                </Text>
                <Text style={[styles.innerBoxTitle, { color: theme.accentText }]}>
                  {downloadProgress}%
                </Text>
              </View>

              <View
                style={[
                  styles.progressTrack,
                  { backgroundColor: theme.isDark ? '#1E293B' : '#E2E8F0' }
                ]}
              >
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${downloadProgress}%`,
                      backgroundColor: updateStatus === 'paused' ? '#F59E0B' : theme.accent
                    }
                  ]}
                />
              </View>

              <View style={styles.spaceBetweenRow}>
                <Text style={[styles.smallMeta, { color: theme.subtext }]}>
                  {((downloadProgress / 100) * targetUpdate.sizeMB).toFixed(1)} MB /{' '}
                  {targetUpdate.sizeMB.toFixed(1)} MB
                </Text>
                <Text style={[styles.smallMeta, { color: theme.subtext }]}>
                  {updateStatus === 'paused'
                    ? 'Paused'
                    : `${downloadSpeed.toFixed(1)} MB/s • ~${Math.max(
                        1,
                        Math.ceil(
                          ((1 - downloadProgress / 100) * targetUpdate.sizeMB) / downloadSpeed
                        )
                      )}s left`}
                </Text>
              </View>

              <View style={styles.rowGap}>
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={handleTogglePauseDownload}
                  style={[
                    styles.secondaryBtn,
                    {
                      flex: 1,
                      borderColor: theme.subtleBorder,
                      backgroundColor: theme.card
                    }
                  ]}
                >
                  {updateStatus === 'paused' ? (
                    <Play size={14} color={theme.label} />
                  ) : (
                    <Pause size={14} color={theme.label} />
                  )}
                  <Text style={[styles.secondaryBtnText, { color: theme.label }]}>
                    {updateStatus === 'paused' ? 'Resume' : 'Pause'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={handleCancelDownload}
                  style={[
                    styles.secondaryBtn,
                    {
                      flex: 1,
                      borderColor: theme.subtleBorder,
                      backgroundColor: theme.card
                    }
                  ]}
                >
                  <Text style={[styles.secondaryBtnText, { color: theme.label }]}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {updateStatus === 'installing' ? (
            <View
              style={[
                styles.innerBox,
                { backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }
              ]}
            >
              <View style={styles.inlineLabelRow}>
                <ActivityIndicator size="small" color={theme.accentText} />
                <Text style={[styles.innerBoxTitle, { color: theme.heading }]}>
                  Verifying & installing {targetUpdate.version}...
                </Text>
              </View>
              <Text style={[styles.smallMeta, { color: theme.subtext }]}>
                Please keep Sutradhaar open while the update finishes.
              </Text>
            </View>
          ) : null}

          <TouchableOpacity
            activeOpacity={0.78}
            disabled={updateStatus === 'checking' || isBusy}
            onPress={handleCheckForUpdates}
            style={[
              styles.secondaryBtn,
              {
                borderColor: theme.subtleBorder,
                backgroundColor: theme.isDark ? '#1E293B' : '#FFFFFF',
                opacity: updateStatus === 'checking' || isBusy ? 0.6 : 1
              }
            ]}
          >
            <RefreshCw size={14} color={theme.label} />
            <Text style={[styles.secondaryBtnText, { color: theme.label }]}>
              {updateStatus === 'checking' ? 'Checking for Updates...' : 'Check for Updates'}
            </Text>
          </TouchableOpacity>
        </SubPageSectionCard>

        <SubPageSectionCard title="Update Preferences" theme={theme}>
          <SettingToggleRow
            label="Auto-Download Updates"
            description="Automatically download new releases over Wi-Fi"
            enabled={settings.autoDownloadUpdates}
            onChange={(val) => updateSetting('autoDownloadUpdates', val)}
            theme={theme}
          />
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <SettingToggleRow
            label="Beta Release Channel"
            description="Get early access to v2.6.0-beta.1 before general release"
            enabled={settings.betaReleaseChannel}
            onChange={(val) =>
              updateSetting(
                'betaReleaseChannel',
                val,
                val ? 'Joined Beta channel (v2.6.0-beta.1)' : 'Switched to Stable channel'
              )
            }
            theme={theme}
          />
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <View style={styles.inlineLabelRow}>
            <Wifi size={14} color={theme.accentText} />
            <Text style={[styles.inlineLabel, { color: theme.label }]}>Download Network</Text>
          </View>
          <View style={[styles.segmentedTrack, { backgroundColor: theme.segmentedTrack }]}>
            {['Wi-Fi Only', 'Any Network'].map((net) => {
              const active = settings.downloadNetwork === net;
              return (
                <TouchableOpacity
                  key={net}
                  activeOpacity={0.78}
                  onPress={() => updateSetting('downloadNetwork', net, `Network: ${net}`)}
                  style={[
                    styles.segmentedBtn,
                    active && { backgroundColor: theme.segmentedActive }
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentedText,
                      { color: active ? theme.heading : theme.subtext }
                    ]}
                  >
                    {net}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </SubPageSectionCard>

        <SubPageSectionCard theme={theme}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setAllReleasesExpanded((prev) => !prev)}
            style={styles.spaceBetweenRow}
          >
            <View>
              <Text style={[styles.collapseTitle, { color: theme.heading }]}>All Releases</Text>
              <Text style={[styles.smallMeta, { color: theme.subtext }]}>
                {visibleReleases.length} versions • Tap to{' '}
                {allReleasesExpanded ? 'collapse' : 'view release history'}
              </Text>
            </View>
            <View
              style={{
                transform: [{ rotate: allReleasesExpanded ? '180deg' : '0deg' }]
              }}
            >
              <ChevronDown size={18} color={theme.subtext} />
            </View>
          </TouchableOpacity>

          {allReleasesExpanded ? (
            <View style={[styles.releasesWrap, { borderTopColor: theme.divider }]}>
              <View style={styles.filterRow}>
                {['All', 'Major', 'Feature', 'Patch'].map((chip) => {
                  const active = releaseFilter === chip;
                  return (
                    <TouchableOpacity
                      key={chip}
                      activeOpacity={0.78}
                      onPress={() => setReleaseFilter(chip)}
                      style={[
                        styles.filterChip,
                        {
                          borderColor: active ? theme.accent : theme.subtleBorder,
                          backgroundColor: active ? theme.accentSoft : theme.subtleBox
                        }
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          { color: active ? theme.accentText : theme.subtext }
                        ]}
                      >
                        {chip}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {visibleReleases.map((rel) => {
                const isExpanded = expandedReleaseVersion === rel.version;
                const isCurrent = installedVersion === rel.version;
                return (
                  <View
                    key={rel.version}
                    style={[
                      styles.releaseItem,
                      { backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }
                    ]}
                  >
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => toggleReleaseItem(rel.version)}
                      style={styles.releaseHeader}
                    >
                      <View>
                        <View style={styles.inlineLabelRow}>
                          <Text style={[styles.innerBoxTitle, { color: theme.heading }]}>
                            {rel.version}
                          </Text>
                          <View
                            style={[
                              styles.releaseTag,
                              {
                                backgroundColor: isCurrent
                                  ? theme.isDark
                                    ? 'rgba(6, 78, 59, 0.55)'
                                    : '#ECFDF5'
                                  : theme.isDark
                                  ? '#1E293B'
                                  : '#FFFFFF',
                                borderColor: isCurrent
                                  ? theme.isDark
                                    ? '#065F46'
                                    : '#A7F3D0'
                                  : theme.subtleBorder
                              }
                            ]}
                          >
                            <Text
                              style={[
                                styles.releaseTagText,
                                {
                                  color: isCurrent
                                    ? theme.isDark
                                      ? '#6EE7B7'
                                      : '#047857'
                                    : theme.subtext
                                }
                              ]}
                            >
                              {isCurrent ? 'Current' : rel.tag}
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.smallMeta, { color: theme.subtext }]}>
                          {rel.date} • {rel.size}
                        </Text>
                      </View>
                      <View
                        style={{
                          transform: [{ rotate: isExpanded ? '180deg' : '0deg' }]
                        }}
                      >
                        <ChevronDown size={16} color={theme.subtext} />
                      </View>
                    </TouchableOpacity>
                    {isExpanded ? (
                      <View style={[styles.releaseNotes, { borderTopColor: theme.divider }]}>
                        {rel.highlights.map((note, idx) => (
                          <Text key={idx} style={[styles.releaseNoteText, { color: theme.subtext }]}>
                            • {note}
                          </Text>
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : null}
        </SubPageSectionCard>
      </>
    );
  }

  // 4. NOTIFICATIONS & ALERTS
  if (categoryId === 'notifications') {
    return (
      <>
        <SubPageSectionCard title="Alert Channels" theme={theme}>
          <SettingToggleRow
            label="Push Notifications"
            description="Instant mobile alerts for workspace updates"
            enabled={settings.pushNotifications}
            onChange={(val) => updateSetting('pushNotifications', val)}
            theme={theme}
          />
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <SettingToggleRow
            label="Thread Replies"
            description="Notify when teammates reply or @mention you"
            enabled={settings.threadReplies}
            onChange={(val) => updateSetting('threadReplies', val)}
            theme={theme}
          />
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <SettingToggleRow
            label="AI Task Completions"
            description="Alert when Sutradhaar AI finishes syntheses"
            enabled={settings.aiTaskCompletions}
            onChange={(val) => updateSetting('aiTaskCompletions', val)}
            theme={theme}
          />
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <SettingToggleRow
            label="Daily Digest"
            description="Morning summary of woven threads & tasks"
            enabled={settings.dailyDigest}
            onChange={(val) => updateSetting('dailyDigest', val)}
            theme={theme}
          />
        </SubPageSectionCard>

        <SubPageSectionCard title="Quiet Hours" theme={theme}>
          <SettingToggleRow
            label="Scheduled Quiet Hours"
            description="Mute non-urgent push notifications overnight"
            enabled={settings.quietHoursEnabled}
            onChange={(val) => updateSetting('quietHoursEnabled', val)}
            theme={theme}
          />
          {settings.quietHoursEnabled ? (
            <>
              <View style={[styles.divider, { backgroundColor: theme.divider }]} />
              <View style={styles.inlineLabelRow}>
                <Moon size={14} color="#F59E0B" />
                <Text style={[styles.inlineLabel, { color: theme.label }]}>Mute Schedule</Text>
              </View>
              <View style={styles.rowGap}>
                {['10:00 PM – 7:00 AM', '11:00 PM – 8:00 AM'].map((slot) => (
                  <OptionChip
                    key={slot}
                    label={slot}
                    active={settings.quietHoursRange === slot}
                    onPress={() => updateSetting('quietHoursRange', slot, `Quiet hours: ${slot}`)}
                    theme={theme}
                  />
                ))}
              </View>
            </>
          ) : null}
        </SubPageSectionCard>
      </>
    );
  }

  // 5. PRIVACY & SECURITY
  const [activeSessionInfo, setActiveSessionInfo] = useState<{
    email?: string;
    device?: string;
    signedInAt?: string;
  } | null>(null);
  const [loginHistory, setLoginHistory] = useState<
    { id: string; email?: string; device: string; timestamp: string }[]
  >([]);

  useEffect(() => {
    if (categoryId !== 'privacy') return;
    Promise.all([
      AsyncStorage.getItem('@sutradhaar_last_session'),
      AsyncStorage.getItem('@sutradhaar_login_history'),
    ])
      .then(([sessionRaw, histRaw]) => {
        if (sessionRaw) {
          const s = JSON.parse(sessionRaw);
          if (s?.email) {
            setActiveSessionInfo({
              email: s.email,
              device:
                Constants.deviceName ||
                (Platform.OS === 'android'
                  ? 'Android Device'
                  : Platform.OS === 'ios'
                    ? 'iPhone / iPad'
                    : 'Web Browser'),
              signedInAt: s.signedInAt,
            });
          } else {
            setActiveSessionInfo(null);
          }
        } else {
          setActiveSessionInfo(null);
        }
        if (histRaw) {
          const h = JSON.parse(histRaw);
          setLoginHistory(Array.isArray(h) ? h.slice(0, 4) : []);
        } else {
          setLoginHistory([]);
        }
      })
      .catch(() => {});
  }, [categoryId]);

  if (categoryId === 'privacy') {
    const formatLoginTime = (iso?: string) => {
      if (!iso) return 'Unknown time';
      try {
        return new Date(iso).toLocaleString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        });
      } catch {
        return iso;
      }
    };
    return (
      <>
        <SubPageSectionCard title="Account Protection" theme={theme}>
          <SettingToggleRow
            label="Two-Factor Authentication (2FA)"
            description="Require authenticator code on new devices"
            badge="Recommended"
            enabled={settings.twoFactorAuth}
            onChange={(val) => updateSetting('twoFactorAuth', val)}
            theme={theme}
          />
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <SettingToggleRow
            label="Biometric App Lock"
            description="Unlock Sutradhaar using Fingerprint or Face ID"
            enabled={settings.biometricLock}
            onChange={(val) => updateSetting('biometricLock', val)}
            theme={theme}
          />
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <SettingToggleRow
            label="Usage Analytics"
            description="Share anonymous diagnostics to improve stability"
            enabled={settings.analyticsTelemetry}
            onChange={(val) => updateSetting('analyticsTelemetry', val)}
            theme={theme}
          />
        </SubPageSectionCard>

        <SubPageSectionCard title="Active Sessions" theme={theme}>
          {activeSessionInfo ? (
            <View
              style={[
                styles.deviceRow,
                { backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }
              ]}
            >
              <View
                style={[
                  styles.deviceIconBox,
                  { backgroundColor: theme.card, borderColor: theme.subtleBorder }
                ]}
              >
                <Lock size={15} color="#10B981" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.deviceName, { color: theme.heading }]} numberOfLines={1}>
                  {activeSessionInfo.device}
                </Text>
                <Text style={[styles.smallMeta, { color: theme.subtext }]} numberOfLines={1}>
                  {activeSessionInfo.email} • {formatLoginTime(activeSessionInfo.signedInAt)}
                </Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: theme.isDark ? 'rgba(6, 78, 59, 0.55)' : '#ECFDF5',
                    borderColor: theme.isDark ? '#065F46' : '#A7F3D0'
                  }
                ]}
              >
                <Text
                  style={[
                    styles.statusPillText,
                    { color: theme.isDark ? '#6EE7B7' : '#047857' }
                  ]}
                >
                  Active
                </Text>
              </View>
            </View>
          ) : (
            <Text style={[styles.smallMeta, { color: theme.subtext, paddingVertical: 8 }]}>
              No active signed-in session. Sign in from Profile to see your live session.
            </Text>
          )}
        </SubPageSectionCard>

        <SubPageSectionCard title="Last 4 Logins" theme={theme}>
          {loginHistory.length > 0 ? (
            loginHistory.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.deviceRow,
                  { backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }
                ]}
              >
                <View
                  style={[
                    styles.deviceIconBox,
                    { backgroundColor: theme.card, borderColor: theme.subtleBorder }
                  ]}
                >
                  <Laptop size={15} color={theme.subtext} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.deviceName, { color: theme.heading }]} numberOfLines={1}>
                    {item.device}
                  </Text>
                  <Text style={[styles.smallMeta, { color: theme.subtext }]} numberOfLines={1}>
                    {item.email ? `${item.email} • ` : ''}
                    {formatLoginTime(item.timestamp)}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={[styles.smallMeta, { color: theme.subtext, paddingVertical: 8 }]}>
              No recent login history yet.
            </Text>
          )}
        </SubPageSectionCard>
      </>
    );
  }

  // 5b. SECURITY (PIN, Biometrics & Per-Tool App Lock)
  if (categoryId === 'security') {
    return <SecuritySubPage theme={theme} showToast={showToast} />;
  }

  // 6. SUTRADHAAR AI & WORKSPACE
  if (categoryId === 'ai') {
    return (
      <>
        <SubPageSectionCard title="Default AI Engine" theme={theme}>
          <View style={styles.rowGap}>
            {['Sutradhaar Pro', 'Fast', 'Balanced'].map((model) => (
              <OptionChip
                key={model}
                label={model.replace('Sutradhaar ', '')}
                active={settings.defaultAiModel === model}
                onPress={() => updateSetting('defaultAiModel', model, `AI Engine: ${model}`)}
                theme={theme}
              />
            ))}
          </View>
        </SubPageSectionCard>

        <SubPageSectionCard title="Intelligence & Workspace View" theme={theme}>
          <SettingToggleRow
            label="Auto-Summarize Threads"
            description="Generate executive TL;DR cards on long discussions"
            enabled={settings.autoSummarizeThreads}
            onChange={(val) => updateSetting('autoSummarizeThreads', val)}
            theme={theme}
          />
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <SettingToggleRow
            label="Smart Citations"
            description="Attach inline references to workspace docs & notes"
            enabled={settings.smartCitations}
            onChange={(val) => updateSetting('smartCitations', val)}
            theme={theme}
          />
          <View style={[styles.divider, { backgroundColor: theme.divider }]} />
          <Text style={[styles.inlineLabel, { color: theme.label }]}>Workspace Default View</Text>
          <View style={[styles.segmentedTrack, { backgroundColor: theme.segmentedTrack }]}>
            {['Canvas', 'Outline', 'Board'].map((view) => {
              const active = settings.workspaceDefaultView === view;
              return (
                <TouchableOpacity
                  key={view}
                  activeOpacity={0.78}
                  onPress={() => updateSetting('workspaceDefaultView', view, `Default view: ${view}`)}
                  style={[
                    styles.segmentedBtn,
                    active && { backgroundColor: theme.segmentedActive }
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentedText,
                      { color: active ? theme.heading : theme.subtext }
                    ]}
                  >
                    {view}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </SubPageSectionCard>
      </>
    );
  }

  const [storageInfo, setStorageInfo] = useState<{ bytes: number; keys: number }>({
    bytes: 0,
    keys: 0,
  });
  const [backupBusy, setBackupBusy] = useState(false);

  const measureStorage = async () => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      if (!keys.length) {
        setStorageInfo({ bytes: 0, keys: 0 });
        return;
      }
      const pairs = await AsyncStorage.multiGet(keys);
      const totalBytes = pairs.reduce(
        (sum, [k, v]) => sum + (k ? k.length : 0) + (v ? v.length : 0),
        0
      );
      setStorageInfo({ bytes: totalBytes, keys: keys.length });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (categoryId === 'storage') {
      measureStorage();
    }
  }, [categoryId]);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleExportFullBackup = async () => {
    if (backupBusy) return;
    setBackupBusy(true);
    try {
      const keys = await AsyncStorage.getAllKeys();
      const pairs = await AsyncStorage.multiGet(keys);
      const data: Record<string, string | null> = {};
      pairs.forEach(([k, v]) => {
        data[k] = v;
      });
      const payload = JSON.stringify(
        {
          app: 'sutradhaar',
          version: 1,
          exportedAt: new Date().toISOString(),
          keyCount: keys.length,
          data,
        },
        null,
        2
      );
      const fileName = `sutradhaar-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const uri = `${FileSystem.cacheDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(uri, payload, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: 'Save Sutradhaar Backup',
        });
        showToast(`Backup ready (${keys.length} keys)`);
      } else {
        showToast(`Saved ${fileName}`);
      }
    } catch {
      showToast('Failed to export backup');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportFullBackup = async () => {
    if (backupBusy) return;
    setBackupBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', '*/*'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.[0]?.uri) {
        setBackupBusy(false);
        return;
      }
      const raw = await FileSystem.readAsStringAsync(result.assets[0].uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const parsed = JSON.parse(raw);
      const dataObj = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
      if (!dataObj || typeof dataObj !== 'object') {
        showToast('Invalid backup file');
        return;
      }
      const entries: [string, string][] = Object.entries(dataObj)
        .filter(([, v]) => typeof v === 'string')
        .map(([k, v]) => [k, v as string]);
      if (!entries.length) {
        showToast('Backup file has no data');
        return;
      }
      await AsyncStorage.multiSet(entries);
      await measureStorage();
      showToast(`Restored ${entries.length} records`);
    } catch {
      showToast('Failed to restore backup');
    } finally {
      setBackupBusy(false);
    }
  };

  // 7. STORAGE, DATA & SUPPORT
  return (
    <>
      <SubPageSectionCard title="Storage Usage" theme={theme}>
        <View style={styles.spaceBetweenRow}>
          <View style={styles.inlineLabelRow}>
            <HardDrive size={15} color={theme.label} />
            <Text style={[styles.inlineLabel, { color: theme.heading }]}>
              App Data (Real Usage)
            </Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: theme.accentSoft, borderColor: 'transparent' }]}>
            <Text style={[styles.statusPillText, { color: theme.accentText }]}>
              {formatBytes(storageInfo.bytes)}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.progressTrack,
            { flexDirection: 'row', backgroundColor: theme.isDark ? '#1E293B' : '#F1F5F9' }
          ]}
        >
          <View
            style={{
              width: `${Math.min(100, Math.max(4, Math.round((storageInfo.bytes / (5 * 1024 * 1024)) * 100)))}%`,
              height: '100%',
              backgroundColor: theme.accent,
            }}
          />
        </View>

        <View style={styles.rowGap}>
          <View
            style={[
              styles.storageStatCard,
              { backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }
            ]}
          >
            <Text style={[styles.smallMeta, { color: theme.subtext }]}>Stored Data</Text>
            <Text style={[styles.storageStatVal, { color: theme.heading }]}>
              {formatBytes(storageInfo.bytes)}
            </Text>
          </View>
          <View
            style={[
              styles.storageStatCard,
              { backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }
            ]}
          >
            <Text style={[styles.smallMeta, { color: theme.subtext }]}>Saved Keys</Text>
            <Text style={[styles.storageStatVal, { color: theme.heading }]}>
              {storageInfo.keys}
            </Text>
          </View>
        </View>
      </SubPageSectionCard>

      <SubPageSectionCard title="Backup & Data Actions" theme={theme}>
        <SettingToggleRow
          label="Auto-Backup"
          description="Encrypted daily snapshots of your Sutradhaar workspace"
          enabled={settings.cloudAutoBackup}
          onChange={(val) => updateSetting('cloudAutoBackup', val)}
          theme={theme}
        />
        <View style={[styles.divider, { backgroundColor: theme.divider }]} />
        <View style={styles.rowGap}>
          <TouchableOpacity
            activeOpacity={0.78}
            disabled={backupBusy}
            onPress={handleExportFullBackup}
            style={[
              styles.secondaryBtn,
              { flex: 1, backgroundColor: theme.accentSoft, borderColor: 'transparent', opacity: backupBusy ? 0.6 : 1 }
            ]}
          >
            <Download size={14} color={theme.accentText} />
            <Text style={[styles.secondaryBtnText, { color: theme.accentText }]}>
              {backupBusy ? 'Working...' : 'Export Backup'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.78}
            disabled={backupBusy}
            onPress={handleImportFullBackup}
            style={[
              styles.secondaryBtn,
              { flex: 1, borderColor: theme.subtleBorder, backgroundColor: theme.card, opacity: backupBusy ? 0.6 : 1 }
            ]}
          >
            <Upload size={14} color={theme.subtext} />
            <Text style={[styles.secondaryBtnText, { color: theme.label }]}>Restore Backup</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.78}
          disabled={settings.cacheMB === 0}
          onPress={handleClearCache}
          style={[
            styles.secondaryBtn,
            {
              borderColor:
                cacheClearedConfirm || settings.cacheMB === 0
                  ? theme.isDark
                    ? '#065F46'
                    : '#A7F3D0'
                  : theme.subtleBorder,
              backgroundColor:
                cacheClearedConfirm || settings.cacheMB === 0
                  ? theme.isDark
                    ? 'rgba(6, 78, 59, 0.45)'
                    : '#ECFDF5'
                  : theme.card
            }
          ]}
        >
          {cacheClearedConfirm || settings.cacheMB === 0 ? (
            <>
              <Check size={14} color={theme.isDark ? '#6EE7B7' : '#047857'} />
              <Text
                style={[
                  styles.secondaryBtnText,
                  { color: theme.isDark ? '#6EE7B7' : '#047857' }
                ]}
              >
                Local Cache Cleared (0 MB)
              </Text>
            </>
          ) : (
            <>
              <Trash2 size={14} color={theme.subtext} />
              <Text style={[styles.secondaryBtnText, { color: theme.label }]}>
                Clear Cache ({settings.cacheMB} MB)
              </Text>
            </>
          )}
        </TouchableOpacity>
      </SubPageSectionCard>

      <SubPageSectionCard title="Help & Reset" theme={theme}>
        {!confirmResetModal ? (
          <TouchableOpacity
            activeOpacity={0.78}
            onPress={() => setConfirmResetModal(true)}
            style={[
              styles.secondaryBtn,
              {
                borderColor: theme.isDark ? '#9F1239' : '#FECDD3',
                backgroundColor: theme.isDark ? 'rgba(136, 19, 55, 0.35)' : '#FFF1F2'
              }
            ]}
          >
            <RotateCcw size={14} color={theme.isDark ? '#FDA4AF' : '#E11D48'} />
            <Text
              style={[
                styles.secondaryBtnText,
                { color: theme.isDark ? '#FDA4AF' : '#E11D48' }
              ]}
            >
              Reset All Settings
            </Text>
          </TouchableOpacity>
        ) : (
          <View
            style={[
              styles.innerBox,
              {
                borderColor: theme.isDark ? '#9F1239' : '#FECDD3',
                backgroundColor: theme.isDark ? 'rgba(136, 19, 55, 0.35)' : '#FFF1F2'
              }
            ]}
          >
            <Text
              style={[
                styles.innerBoxDesc,
                { color: theme.isDark ? '#FFE4E6' : '#9F1239' }
              ]}
            >
              Reset all Sutradhaar preferences, theme, and AI settings to default?
            </Text>
            <View style={styles.rowGap}>
              <TouchableOpacity
                activeOpacity={0.78}
                onPress={() => setConfirmResetModal(false)}
                style={[
                  styles.secondaryBtn,
                  { flex: 1, borderColor: theme.subtleBorder, backgroundColor: theme.card }
                ]}
              >
                <Text style={[styles.secondaryBtnText, { color: theme.label }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleResetAllSettings}
                style={[styles.primaryBtn, { flex: 1, backgroundColor: '#E11D48' }]}
              >
                <Text style={styles.primaryBtnText}>Confirm Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        <Text style={[styles.versionFooter, { color: theme.subtext }]}>
          Sutradhaar Help Center • Version {installedVersion}
        </Text>
      </SubPageSectionCard>
    </>
  );
}

const styles = StyleSheet.create({
  rowGap: { flexDirection: 'row', gap: 8 },
  spaceBetweenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  inlineLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  inlineLabel: { fontSize: 12.5, fontWeight: '600' },
  divider: { height: 1, marginVertical: 2 },
  segmentedTrack: { flexDirection: 'row', borderRadius: 12, padding: 3, gap: 4 },
  segmentedBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    alignItems: 'center'
  },
  segmentedText: { fontSize: 12, fontWeight: '600' },
  modeCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1
  },
  modeText: { fontSize: 12.5, fontWeight: '600' },
  surfaceCard: {
    flex: 1,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8
  },
  surfaceCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  surfaceDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1 },
  surfaceLabel: { fontSize: 11.5, fontWeight: '600' },
  accentChip: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1
  },
  accentDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center'
  },
  accentLabel: { fontSize: 11, fontWeight: '600' },
  dashRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  orderBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12
  },
  bannerTitle: { fontSize: 12.5, fontWeight: '700' },
  bannerDesc: { fontSize: 11.5, marginTop: 4, lineHeight: 16 },
  versionHeading: { fontSize: 18, fontWeight: '700' },
  smallMeta: { fontSize: 11, marginTop: 2 },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1
  },
  statusPillText: { fontSize: 10.5, fontWeight: '700' },
  innerBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8
  },
  innerBoxTitle: { fontSize: 12.5, fontWeight: '700' },
  innerBoxDesc: { fontSize: 12, lineHeight: 17 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1
  },
  secondaryBtnText: { fontSize: 12.5, fontWeight: '600' },
  progressTrack: {
    width: '100%',
    height: 10,
    borderRadius: 999,
    overflow: 'hidden'
  },
  progressFill: { height: '100%', borderRadius: 999 },
  collapseTitle: { fontSize: 14.5, fontWeight: '700' },
  releasesWrap: { borderTopWidth: 1, paddingTop: 12, gap: 10 },
  filterRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1
  },
  filterChipText: { fontSize: 11, fontWeight: '600' },
  releaseItem: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  releaseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 11
  },
  releaseTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1
  },
  releaseTagText: { fontSize: 10, fontWeight: '600' },
  releaseNotes: { borderTopWidth: 1, padding: 11, gap: 4 },
  releaseNoteText: { fontSize: 11.5, lineHeight: 16 },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1
  },
  deviceIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  deviceName: { fontSize: 12.5, fontWeight: '600' },
  revokeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1
  },
  revokeText: { fontSize: 11, fontWeight: '600' },
  storageStatCard: {
    flex: 1,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1
  },
  storageStatVal: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  versionFooter: { fontSize: 11, textAlign: 'center', marginTop: 4 }
});