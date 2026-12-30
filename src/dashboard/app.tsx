import React, { useRef } from 'react';
import {
  Pressable,
  ScrollView,
  ScrollViewInstance,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  JetBrainsMono_500Medium,
  JetBrainsMono_600SemiBold,
  JetBrainsMono_700Bold,
  JetBrainsMono_800ExtraBold,
} from '@expo-google-fonts/jetbrains-mono';
import { LinearGradient } from 'expo-linear-gradient';
import { Crown, Heart, Moon, Search, Sun, X } from 'lucide-react-native';

import { ThemeProvider, useTheme } from './theme/ThemeContext';
import { FONTS, TOOL_GRADIENTS, monoText } from './theme/tokens';
import { BentoCard, HeroSurface, SquircleIcon } from './theme/surfaces';
import { useAppStore } from './logic/useAppStore';
import { ALL_TOOLS, WidgetId } from './logic/toolsData';
import { HeaderBar } from './components/HeaderBar';
import { HeroCommandDock } from './components/HeroCommandDock';
import { PanchangCalendar } from './components/PanchangCalendar';
import {
  ActivityFeedWidget,
  FinanceBentoWidget,
  FocusRadarWidget,
  PinnedNotesWidget,
  QuickAppsWidget,
  TickerWidget,
  VaultMandiWidget,
  WidgetCustomizer,
} from './components/DashboardWidgets';
import { BottomDock } from './components/BottomDock';
import { DynamicToast, NotificationsSheet } from './components/Overlays';
import { ToolMountSheet } from './tools/toolRouter';

const DashboardShell: React.FC = () => {
  const { theme, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const store = useAppStore();

  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const sectionOffsets = useRef<Partial<Record<WidgetId, number>>>({});

  const jumpToWidget = (id: WidgetId) => {
    const y = sectionOffsets.current[id];
    if (typeof y === 'number') {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 8), animated: true });
    }
  };

  const renderWidget = (id: WidgetId) => {
    switch (id) {
      case 'quickApps':
        return <QuickAppsWidget store={store} />;
      case 'ticker':
        return <TickerWidget store={store} />;
      case 'calendar':
        return <PanchangCalendar store={store} />;
      case 'financeBento':
        return <FinanceBentoWidget store={store} />;
      case 'focusRadar':
        return <FocusRadarWidget store={store} />;
      case 'vaultMandi':
        return <VaultMandiWidget store={store} />;
      case 'pinnedNotes':
        return <PinnedNotesWidget store={store} />;
      case 'activityFeed':
        return <ActivityFeedWidget store={store} />;
      default:
        return null;
    }
  };

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: theme.screenBg, paddingTop: insets.top },
      ]}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <HeaderBar store={store} />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 112 + insets.bottom },
        ]}
      >
        {store.activeTab === 'home' && (
          <>
            <HeroCommandDock
              store={store}
              onJumpCalendar={() => jumpToWidget('calendar')}
              onJumpFocus={() => jumpToWidget('focusRadar')}
            />

            {store.isCustomizingDashboard && <WidgetCustomizer store={store} />}

            {store.widgetConfig
              .filter((w) => w.visible)
              .map((w) => (
                <View
                  key={w.id}
                  onLayout={(e) => {
                    sectionOffsets.current[w.id] = e.nativeEvent.layout.y;
                  }}
                >
                  {renderWidget(w.id)}
                </View>
              ))}
          </>
        )}

        {store.activeTab === 'tools' && (
          <View style={styles.sectionGap}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={[styles.pageTitle, { color: theme.text }]}>
                  All Tools ({ALL_TOOLS.length})
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Icon & Name Launcher Deck
                </Text>
              </View>
              <View
                style={[
                  styles.versionPill,
                  { backgroundColor: theme.limeBg, borderColor: theme.limeBorder },
                ]}
              >
                <Text style={monoText({ fontSize: 10, color: theme.limeText })}>v2.0</Text>
              </View>
            </View>

            <BentoCard contentStyle={styles.searchBar}>
              <Search size={16} color={theme.limeText} />
              <TextInput
                value={store.toolQuery}
                onChangeText={store.setToolQuery}
                placeholder="Search 18 tools..."
                placeholderTextColor={theme.textSubtle}
                style={[styles.searchInput, { color: theme.text }]}
              />
              {Boolean(store.toolQuery) && (
                <Pressable onPress={() => store.setToolQuery('')} hitSlop={8}>
                  <X size={15} color={theme.textMuted} />
                </Pressable>
              )}
            </BentoCard>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6 }}
            >
              {(['All', 'Finance', 'Productivity', 'Utilities'] as const).map((cat) => {
                const active = store.toolCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => store.setToolCategory(cat)}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: active ? '#A3E635' : theme.surfaceSubtle,
                        borderColor: active ? '#84CC16' : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: FONTS.sansExtraBold,
                        fontSize: 11,
                        color: active ? '#090B10' : theme.textMuted,
                      }}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.toolsGrid}>
              {store.visibleTools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <BentoCard
                    key={tool.id}
                    onPress={() => store.launchToolById(tool.id)}
                    style={styles.toolGridCell}
                    contentStyle={styles.toolTile}
                  >
                    <SquircleIcon colors={TOOL_GRADIENTS[tool.id]} size={48} radius={16}>
                      <Icon size={24} color="#FFFFFF" />
                    </SquircleIcon>
                    <Text numberOfLines={1} style={[styles.toolName, { color: theme.text }]}>
                      {tool.name}
                    </Text>
                  </BentoCard>
                );
              })}
            </View>
          </View>
        )}

        {store.activeTab === 'pro' && (
          <HeroSurface style={styles.centerCard}>
            <Crown size={40} color={theme.amberText} />
            <Text style={[styles.pageTitle, { color: theme.text }]}>Sutradhaar Pro</Text>
            <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center' }}>
              Architectural Bento Workspace • 18 Connected Tools
            </Text>
          </HeroSurface>
        )}

        {store.activeTab === 'profile' && (
          <BentoCard contentStyle={styles.profileCard}>
            <LinearGradient
              colors={['#A3E635', '#22D3EE']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.profileRing}
            >
              <View
                style={[
                  styles.profileInner,
                  { backgroundColor: isDark ? '#090B10' : '#FFFFFF' },
                ]}
              >
                <Text style={[styles.profileInitials, { color: theme.limeText }]}>AY</Text>
              </View>
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pageTitle, { color: theme.text, fontSize: 16 }]}>
                Aman Yadav
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>Built with</Text>
                <Heart size={13} color="#F43F5E" fill="#F43F5E" />
                <Text style={{ fontSize: 12, color: theme.textMuted }}>by Aman Yadav</Text>
              </View>
            </View>
          </BentoCard>
        )}

        {store.activeTab === 'settings' && (
          <View style={styles.sectionGap}>
            <Text style={[styles.pageTitle, { color: theme.text }]}>Appearance</Text>
            <BentoCard contentStyle={styles.settingCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                <View style={[styles.themeIcon, { backgroundColor: theme.limeBg }]}>
                  {isDark ? (
                    <Moon size={20} color={theme.limeText} />
                  ) : (
                    <Sun size={20} color={theme.amberText} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: FONTS.sansExtraBold, fontSize: 12, color: theme.text }}>
                    {isDark ? 'Midnight Graphite & Lime' : 'Architectural Ceramic Light'}
                  </Text>
                  <Text style={{ fontSize: 10.5, color: theme.textMuted }}>
                    Toggle surface material
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={toggleTheme}
                style={[
                  styles.switchTrack,
                  { backgroundColor: isDark ? '#84CC16' : '#CBD5E1' },
                ]}
              >
                <View
                  style={[
                    styles.switchThumb,
                    { alignSelf: isDark ? 'flex-end' : 'flex-start' },
                  ]}
                />
              </Pressable>
            </BentoCard>
          </View>
        )}
      </ScrollView>

      <BottomDock store={store} bottomInset={insets.bottom} />
      <DynamicToast store={store} />
      <NotificationsSheet store={store} />
      <ToolMountSheet tool={store.activeTool} onClose={() => store.setActiveTool(null)} />
    </View>
  );
};

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    JetBrainsMono_500Medium,
    JetBrainsMono_600SemiBold,
    JetBrainsMono_700Bold,
    JetBrainsMono_800ExtraBold,
  });

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider initialDark={false}>
        <DashboardShell />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 10, gap: 14 },
  sectionGap: { gap: 14 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pageTitle: { fontFamily: FONTS.sansExtraBold, fontSize: 18 },
  versionPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  searchInput: { flex: 1, fontFamily: FONTS.sansMedium, fontSize: 12, paddingVertical: 0 },
  catChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, borderWidth: 1 },
  toolsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  toolGridCell: { width: '31.5%' },
  toolTile: { alignItems: 'center', justifyContent: 'center', paddingVertical: 14, paddingHorizontal: 6, gap: 8 },
  toolName: { fontFamily: FONTS.sansExtraBold, fontSize: 11.5 },
  centerCard: { alignItems: 'center', paddingVertical: 28, gap: 8 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  profileRing: { width: 56, height: 56, borderRadius: 18, padding: 1.5 },
  profileInner: { flex: 1, borderRadius: 16.5, alignItems: 'center', justifyContent: 'center' },
  profileInitials: { fontFamily: FONTS.sansExtraBold, fontSize: 16 },
  settingCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, gap: 10 },
  themeIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  switchTrack: { width: 48, height: 28, borderRadius: 999, padding: 4, justifyContent: 'center' },
  switchThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF' },
});
