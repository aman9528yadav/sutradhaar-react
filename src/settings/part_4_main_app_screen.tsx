import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StatusBar,
  StyleSheet
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ArrowLeft,
  Sun,
  Moon,
  Search,
  X,
  CheckCircle2
} from 'lucide-react-native';
import {
  STORAGE_KEY,
  ACCENT_OPTIONS,
  INITIAL_DEVICES,
  ALL_RELEASES,
  CATEGORY_KEYWORDS,
  INITIAL_SETTINGS,
  SETTINGS_CATEGORIES,
  SettingsState,
  getThemeColors
} from './constants';
import {
  SutradhaarEmblem,
  SettingsNavigationCard
} from './components';
import { SubPageContent } from './part_3_inner_sub_pages';
import { useTheme } from '../dashboard/theme/ThemeContext';

export default function App() {
  const { isDark } = useTheme();
  const [settings, setSettings] = useState<SettingsState>(() => ({
    ...INITIAL_SETTINGS,
  }));
  const [devices, setDevices] = useState(INITIAL_DEVICES);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // App Update state machine
  const [installedVersion, setInstalledVersion] = useState('v2.4.0');
  const [installedBuild, setInstalledBuild] = useState('Build 2409');
  const [updateStatus, setUpdateStatus] = useState<
    'idle' | 'checking' | 'available' | 'downloading' | 'paused' | 'installing' | 'upToDate'
  >('available');
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadSpeed, setDownloadSpeed] = useState(6.2);
  const [lastChecked, setLastChecked] = useState('Just now');
  const [allReleasesExpanded, setAllReleasesExpanded] = useState(false);
  const [expandedReleaseVersion, setExpandedReleaseVersion] = useState<string | null>(null);
  const [releaseFilter, setReleaseFilter] = useState('All');
  const [showWhatsNewBanner, setShowWhatsNewBanner] = useState(false);

  const [cacheClearedConfirm, setCacheClearedConfirm] = useState(false);
  const [confirmResetModal, setConfirmResetModal] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const theme = useMemo(() => getThemeColors(settings, isDark), [settings, isDark]);

  const { toggleTheme: ctxToggleTheme } = useTheme();

  // Single source of truth: settings colorMode derives from dashboard theme context

  const showToast = useCallback((msg: string) => setToastMsg(msg), []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Hydration gate: wait for ThemeContext to hydrate + settings storage to load
  // before rendering, so there is no flash of the wrong theme.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.settings) {
            setSettings((prev) => ({ ...prev, ...parsed.settings }));
          }
          if (parsed.installedVersion) {
            setInstalledVersion(parsed.installedVersion);
            setInstalledBuild(
              parsed.installedVersion === 'v2.6.0-beta.1'
                ? 'Build 2601-beta'
                : parsed.installedVersion === 'v2.5.0'
                ? 'Build 2501'
                : 'Build 2409'
            );
            setUpdateStatus(parsed.installedVersion === 'v2.4.0' ? 'available' : 'upToDate');
          }
        }

        // Read the shared theme storage key so settings matches dashboard theme on first render
        const themeRaw = await AsyncStorage.getItem('sutradhaar_theme_is_dark');
        if (themeRaw !== null) {
          const isDark = themeRaw === 'true';
          setSettings((prev) => ({ ...prev, colorMode: isDark ? 'dark' : 'light' }));
        }
      } catch {
        // Ignore storage read errors
      }

      if (!cancelled) {
        setHydrated(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Save settings (colorMode persists but theme derives from ctxIsDark)
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ settings, installedVersion })
    ).catch(() => {});
  }, [settings, installedVersion, hydrated]);

  const targetUpdate = useMemo(() => {
    if (settings.betaReleaseChannel && installedVersion !== 'v2.6.0-beta.1') {
      return {
        version: 'v2.6.0-beta.1',
        build: 'Build 2601-beta',
        sizeMB: 44.5,
        summary: 'Beta preview with voice dictation, AI tone presets, and split-screen canvas.'
      };
    }
    return {
      version: 'v2.5.0',
      build: 'Build 2501',
      sizeMB: 42.0,
      summary: 'Enhanced AI thread synthesis, smoother dark-mode transitions, and stability fixes.'
    };
  }, [settings.betaReleaseChannel, installedVersion]);

  const isUpdateAvailable =
    updateStatus === 'available' ||
    (settings.betaReleaseChannel &&
      installedVersion !== 'v2.6.0-beta.1' &&
      updateStatus !== 'downloading' &&
      updateStatus !== 'paused' &&
      updateStatus !== 'installing');

  // Smooth download simulation loop
  useEffect(() => {
    if (updateStatus !== 'downloading') return;
    const interval = setInterval(() => {
      setDownloadSpeed(Number((4.8 + Math.random() * 3.4).toFixed(1)));
      setDownloadProgress((prev) => {
        const next = Math.min(100, prev + Math.floor(Math.random() * 7) + 5);
        if (next >= 100) {
          clearInterval(interval);
          setUpdateStatus('installing');
          return 100;
        }
        return next;
      });
    }, 200);
    return () => clearInterval(interval);
  }, [updateStatus]);

  // Installing -> Up to date transition
  useEffect(() => {
    if (updateStatus !== 'installing') return;
    const timer = setTimeout(() => {
      setUpdateStatus('upToDate');
      setInstalledVersion(targetUpdate.version);
      setInstalledBuild(targetUpdate.build);
      setLastChecked('Updated just now');
      setDownloadProgress(0);
      setShowWhatsNewBanner(true);
      showToast(`Sutradhaar ${targetUpdate.version} installed`);
    }, 1200);
    return () => clearTimeout(timer);
  }, [updateStatus, targetUpdate, showToast]);

  const updateSetting = useCallback((key: keyof SettingsState, value: any, msg?: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    if (msg) showToast(msg);
  }, [showToast]);

  const toggleColorMode = () => {
    ctxToggleTheme();
  };

  const handleCheckForUpdates = () => {
    if (updateStatus === 'checking') return;
    setUpdateStatus('checking');
    setTimeout(() => {
      setLastChecked('Checked just now');
      if (installedVersion !== targetUpdate.version) {
        setUpdateStatus('available');
        showToast(`Update ${targetUpdate.version} is available`);
      } else {
        setUpdateStatus('upToDate');
        showToast('Sutradhaar is up to date');
      }
    }, 950);
  };

  const handleDownloadAndInstall = () => {
    setDownloadProgress(0);
    setUpdateStatus('downloading');
  };

  const handleTogglePauseDownload = () => {
    setUpdateStatus((prev) => (prev === 'downloading' ? 'paused' : 'downloading'));
  };

  const handleCancelDownload = () => {
    setUpdateStatus('available');
    setDownloadProgress(0);
    showToast('Update download cancelled');
  };

  const toggleReleaseItem = (version: string) => {
    setExpandedReleaseVersion((prev) => (prev === version ? null : version));
  };

  const handleRevokeDevice = (id: string, name: string) => {
    setDevices((prev) => prev.filter((d) => d.id !== id));
    showToast(`Signed out ${name.split('•')[0].trim()}`);
  };

  const handleClearCache = () => {
    if (settings.cacheMB === 0) return;
    const freed = settings.cacheMB;
    updateSetting('cacheMB', 0);
    setCacheClearedConfirm(true);
    showToast(`Cleared ${freed} MB local cache`);
    setTimeout(() => setCacheClearedConfirm(false), 3000);
  };

  const handleResetAllSettings = () => {
    setSettings(INITIAL_SETTINGS);
    setDevices(INITIAL_DEVICES);
    setInstalledVersion('v2.4.0');
    setInstalledBuild('Build 2409');
    setUpdateStatus('available');
    setDownloadProgress(0);
    setAllReleasesExpanded(false);
    setExpandedReleaseVersion(null);
    setReleaseFilter('All');
    setShowWhatsNewBanner(false);
    setConfirmResetModal(false);
    setCacheClearedConfirm(false);
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    showToast('All settings reset to defaults');
  };

  const getCategorySubtitle = (cat: (typeof SETTINGS_CATEGORIES)[0]) => {
    switch (cat.id) {
      case 'general':
        return `${settings.language.split(' ')[0]} • ${settings.startupScreen}`;
      case 'appearance':
        return `${theme.isDark ? 'Dark' : 'Light'} • ${
          ACCENT_OPTIONS[settings.accentColor].name
        } • ${settings.textSize}`;
      case 'updates':
        return isUpdateAvailable
          ? `${installedVersion} • ${targetUpdate.version} ready`
          : `${installedVersion} • Up to date`;
      case 'notifications':
        return settings.pushNotifications ? 'Push alerts enabled' : 'Notifications paused';
      case 'privacy':
        return `${settings.twoFactorAuth ? '2FA On' : '2FA Off'} • ${devices.length} devices`;
      case 'ai':
        return `${settings.defaultAiModel.replace('Sutradhaar ', '')} • ${settings.workspaceDefaultView}`;
      case 'storage':
        return `${142 + settings.cacheMB} MB used • ${settings.cloudAutoBackup ? 'Backup on' : 'Backup off'}`;
      default:
        return cat.subtitle;
    }
  };

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SETTINGS_CATEGORIES;
    return SETTINGS_CATEGORIES.filter((cat) => {
      const hay = `${cat.title} ${cat.subtitle} ${CATEGORY_KEYWORDS[cat.id] || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [searchQuery]);

  const visibleReleases = useMemo(() => {
    const base = settings.betaReleaseChannel
      ? ALL_RELEASES
      : ALL_RELEASES.filter((r) => r.tag !== 'Beta');
    if (releaseFilter === 'All') return base;
    if (releaseFilter === 'Patch') return base.filter((r) => r.tag === 'Patch');
    if (releaseFilter === 'Feature')
      return base.filter((r) => r.tag === 'Feature' || r.tag === 'Latest');
    if (releaseFilter === 'Major')
      return base.filter((r) => r.tag === 'Major' || r.tag === 'Stable');
    return base;
  }, [releaseFilter, settings.betaReleaseChannel]);

  const activeCategoryMeta = SETTINGS_CATEGORIES.find((c) => c.id === selectedCategory);
  const ActiveIcon = activeCategoryMeta?.icon;

  // Block render until hydration completes to prevent theme flash/jerk
  if (!hydrated) return null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.canvas }]}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />

      {/* TOP BAR */}
      <View
        style={[
          styles.header,
          { backgroundColor: theme.headerBg, borderBottomColor: theme.divider }
        ]}
      >
        {activeCategoryMeta ? (
          <>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                setSelectedCategory(null);
                setConfirmResetModal(false);
              }}
              style={[
                styles.backBtn,
                {
                  backgroundColor: theme.isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: theme.subtleBorder
                }
              ]}
            >
              <ArrowLeft size={14} color={theme.heading} strokeWidth={2.2} />
              <Text style={[styles.backBtnText, { color: theme.heading }]}>Settings</Text>
            </TouchableOpacity>

            <Text style={[styles.headerTitle, { color: theme.heading }]} numberOfLines={1}>
              {activeCategoryMeta.title}
            </Text>

            <TouchableOpacity
              activeOpacity={0.78}
              onPress={toggleColorMode}
              style={[
                styles.iconCircleBtn,
                {
                  backgroundColor: theme.isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: theme.subtleBorder
                }
              ]}
            >
              {theme.isDark ? (
                <Sun size={16} color="#FCD34D" />
              ) : (
                <Moon size={16} color="#334155" />
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View style={styles.brandRow}>
              <View style={[styles.brandIconWrap, { backgroundColor: theme.accentSoft }]}>
                <SutradhaarEmblem size={19} color={theme.accentText} />
              </View>
              <View>
                <Text style={[styles.brandName, { color: theme.heading }]}>Sutradhaar</Text>
                <Text style={[styles.brandSub, { color: theme.subtext }]}>App Preferences</Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.78}
              onPress={toggleColorMode}
              style={[
                styles.themePillBtn,
                {
                  backgroundColor: theme.isDark ? '#0F172A' : theme.accentSoft,
                  borderColor: theme.isDark ? '#334155' : 'transparent'
                }
              ]}
            >
              {theme.isDark ? (
                <Sun size={14} color="#FCD34D" />
              ) : (
                <Moon size={14} color={theme.accentText} />
              )}
              <Text
                style={[
                  styles.themePillText,
                  { color: theme.isDark ? '#FCD34D' : theme.accentText }
                ]}
              >
                {theme.isDark ? 'Dark Mode' : 'Light Mode'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* SCROLLABLE BODY */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { gap: settings.compactDensity ? 8 : 12 }
        ]}
        showsVerticalScrollIndicator={false}
      >
        {!activeCategoryMeta ? (
          <>
            <View style={styles.heroRow}>
              <View>
                <Text style={[styles.heroTitle, { color: theme.heading }]}>Settings</Text>
                <Text style={[styles.heroSub, { color: theme.subtext }]}>
                  Configure your Sutradhaar workspace
                </Text>
              </View>
              <View style={[styles.heroEmblem, { backgroundColor: theme.accentSoft }]}>
                <SutradhaarEmblem size={22} color={theme.accentText} />
              </View>
            </View>

            <View
              style={[
                styles.searchWrap,
                {
                  backgroundColor: theme.isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: theme.subtleBorder
                }
              ]}
            >
              <Search size={16} color={theme.subtext} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search settings (e.g. Dark mode, 2FA, Cache)..."
                placeholderTextColor={theme.subtext}
                style={[styles.searchInput, { color: theme.heading }]}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
                  <X size={16} color={theme.subtext} />
                </TouchableOpacity>
              ) : null}
            </View>

            {filteredCategories.map((cat) => (
              <SettingsNavigationCard
                key={cat.id}
                title={cat.title}
                subtitle={getCategorySubtitle(cat)}
                icon={cat.icon}
                tileBg={theme.isDark ? cat.tileBgDark : cat.tileBgLight}
                tileIconColor={theme.isDark ? cat.iconDark : cat.iconLight}
                theme={theme}
                showDot={cat.id === 'updates' && isUpdateAvailable}
                badgeText={
                  cat.id === 'updates' && isUpdateAvailable ? targetUpdate.version : undefined
                }
                onPress={() => {
                  setSelectedCategory(cat.id);
                  setConfirmResetModal(false);
                }}
              />
            ))}
          </>
        ) : (
          <>
            <View style={styles.heroRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.subHeroTitle, { color: theme.heading }]}>
                  {activeCategoryMeta.title}
                </Text>
                <Text style={[styles.heroSub, { color: theme.subtext }]}>
                  {activeCategoryMeta.subtitle}
                </Text>
              </View>
              <View
                style={[
                  styles.heroEmblem,
                  {
                    borderRadius: 14,
                    backgroundColor: theme.isDark
                      ? activeCategoryMeta.tileBgDark
                      : activeCategoryMeta.tileBgLight
                  }
                ]}
              >
                {ActiveIcon ? (
                  <ActiveIcon
                    size={22}
                    color={
                      theme.isDark ? activeCategoryMeta.iconDark : activeCategoryMeta.iconLight
                    }
                  />
                ) : null}
              </View>
            </View>

            <SubPageContent
              categoryId={selectedCategory!}
              settings={settings}
              updateSetting={updateSetting}
              theme={theme}
              toggleColorMode={toggleColorMode}
              installedVersion={installedVersion}
              installedBuild={installedBuild}
              targetUpdate={targetUpdate}
              isUpdateAvailable={isUpdateAvailable}
              updateStatus={updateStatus}
              downloadProgress={downloadProgress}
              downloadSpeed={downloadSpeed}
              lastChecked={lastChecked}
              allReleasesExpanded={allReleasesExpanded}
              setAllReleasesExpanded={setAllReleasesExpanded}
              expandedReleaseVersion={expandedReleaseVersion}
              toggleReleaseItem={toggleReleaseItem}
              releaseFilter={releaseFilter}
              setReleaseFilter={setReleaseFilter}
              visibleReleases={visibleReleases}
              showWhatsNewBanner={showWhatsNewBanner}
              setShowWhatsNewBanner={setShowWhatsNewBanner}
              handleCheckForUpdates={handleCheckForUpdates}
              handleDownloadAndInstall={handleDownloadAndInstall}
              handleTogglePauseDownload={handleTogglePauseDownload}
              handleCancelDownload={handleCancelDownload}
              devices={devices}
              handleRevokeDevice={handleRevokeDevice}
              cacheClearedConfirm={cacheClearedConfirm}
              handleClearCache={handleClearCache}
              confirmResetModal={confirmResetModal}
              setConfirmResetModal={setConfirmResetModal}
              handleResetAllSettings={handleResetAllSettings}
              showToast={showToast}
            />
          </>
        )}
      </ScrollView>

      {/* FLOATING TOAST */}
      {toastMsg ? (
        <View style={styles.toastWrap} pointerEvents="none">
          <View
            style={[
              styles.toastPill,
              {
                backgroundColor: theme.isDark ? '#1E293B' : '#0F172A',
                borderColor: theme.isDark ? '#334155' : 'transparent'
              }
            ]}
          >
            <CheckCircle2 size={14} color="#34D399" />
            <Text style={styles.toastText}>{toastMsg}</Text>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 8
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },
  brandName: { fontSize: 15, fontWeight: '700' },
  brandSub: { fontSize: 11, fontWeight: '500' },
  themePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1
  },
  themePillText: { fontSize: 11.5, fontWeight: '600' },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1
  },
  backBtnText: { fontSize: 12.5, fontWeight: '600' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '700' },
  iconCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  scrollContent: { paddingVertical: 16, paddingBottom: 44, paddingHorizontal: 0 },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 4
  },
  heroTitle: { fontSize: 26, fontWeight: '700', letterSpacing: -0.4 },
  subHeroTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  heroSub: { fontSize: 13, marginTop: 2 },
  heroEmblem: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center'
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1
  },
  searchInput: { flex: 1, fontSize: 13, fontWeight: '500', padding: 0 },
  toastWrap: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    alignItems: 'center'
  },
  toastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1
  },
  toastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' }
});