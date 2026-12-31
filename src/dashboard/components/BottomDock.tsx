import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';
import { Crown, Home, LayoutGrid, MessageSquare, Settings, User } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { FONTS } from '../theme/tokens';
import { LimeButton3D } from '../theme/surfaces';
import { AppStore, TabId } from '../logic/useAppStore';

const TABS: { id: TabId; label: string; icon: any }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tools', label: 'Tools', icon: LayoutGrid },
  { id: 'pro', label: 'Pro', icon: Crown },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const BottomDock: React.FC<{ store: AppStore; bottomInset: number }> = ({
  store,
  bottomInset,
}) => {
  const { theme, isDark } = useTheme();

  return (
    <>
      <LimeButton3D
        onPress={() => store.launchToolById('copilot')}
        radius={16}
        style={[styles.fab, { bottom: 76 + bottomInset }]}
        contentStyle={styles.fabInner}
      >
        <MessageSquare size={20} color="#090B10" strokeWidth={2.3} />
      </LimeButton3D>

      <BlurView
        intensity={isDark ? 45 : 60}
        tint={isDark ? 'dark' : 'light'}
        style={[
          styles.dock,
          {
            backgroundColor: theme.dockBg,
            borderTopColor: theme.border,
            paddingBottom: Math.max(10, bottomInset),
          },
        ]}
      >
        <View style={styles.row}>
          {TABS.map((tab) => {
            const active = store.activeTab === tab.id;
            const Icon = tab.icon;
            const activeColor = tab.id === 'pro' ? theme.amberText : theme.limeText;
            const color = active ? activeColor : theme.textMuted;
            return (
              <Pressable
                key={tab.id}
                onPress={() =>
                  tab.id === 'pro'
                    ? router.push('/membership')
                    : tab.id === 'profile'
                      ? router.push('/auth')
                      : store.setActiveTab(tab.id)
                }
                style={styles.tab}
              >
                {active && <View style={[styles.indicator, { backgroundColor: activeColor }]} />}
                <View style={[styles.iconWrap, active && { backgroundColor: tab.id === 'pro' ? theme.amberBg : theme.limeBg }]}>
                  <Icon size={17} color={color} />
                </View>
                <Text style={[styles.label, { color }]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </BlurView>
    </>
  );
};

const styles = StyleSheet.create({
  fab: { position: 'absolute', right: 16, zIndex: 40 },
  fabInner: { width: 48, height: 48 },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1, paddingTop: 8, paddingHorizontal: 8, zIndex: 30 },
  row: { flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
  indicator: { position: 'absolute', top: -8, width: 28, height: 3.5, borderRadius: 999 },
  iconWrap: { padding: 6, borderRadius: 12 },
  label: { fontFamily: FONTS.sansExtraBold, fontSize: 10, marginTop: 1 },
});
