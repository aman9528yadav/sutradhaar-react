import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';
import { Bell, Moon, SlidersHorizontal, Sun } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';
import { FONTS, monoText } from '../theme/tokens';
import { SutradhaarEmblem } from '../theme/surfaces';
import { AppStore } from '../logic/useAppStore';

export const HeaderBar: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme, isDark, toggleTheme } = useTheme();

  return (
    <BlurView
      intensity={isDark ? 35 : 50}
      tint={isDark ? 'dark' : 'light'}
      style={[
        styles.header,
        { backgroundColor: theme.headerBg, borderBottomColor: theme.border },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.brand}>
          <SutradhaarEmblem />
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Sutradhaar</Text>
            <Text style={[styles.subtitle, monoText({ color: theme.textMuted })]}>
              {store.liveFormattedDate} • {store.liveFormattedTime}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={() => store.setIsCustomizingDashboard((c) => !c)}
            style={[
              styles.iconBtn,
              {
                backgroundColor: store.isCustomizingDashboard
                  ? '#A3E635'
                  : isDark
                    ? 'rgba(255,255,255,0.06)'
                    : '#FFFFFF',
                borderColor: store.isCustomizingDashboard ? '#84CC16' : theme.border,
              },
            ]}
          >
            <SlidersHorizontal
              size={16}
              color={store.isCustomizingDashboard ? '#090B10' : theme.textMuted}
            />
          </Pressable>

          <Pressable
            onPress={toggleTheme}
            style={[
              styles.iconBtn,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                borderColor: theme.border,
              },
            ]}
          >
            {isDark ? <Sun size={16} color={theme.limeText} /> : <Moon size={16} color={theme.textMuted} />}
          </Pressable>

          <Pressable
            onPress={() => store.setShowNotifications(true)}
            style={[
              styles.iconBtn,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                borderColor: theme.border,
              },
            ]}
          >
            <Bell size={16} color={theme.textMuted} />
            {store.notificationsList.length > 0 && <View style={styles.dot} />}
          </Pressable>

          <Pressable onPress={() => router.push('/auth')}>
            <LinearGradient
              colors={['#A3E635', '#22D3EE']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.avatarRing}
            >
              <View style={[styles.avatarInner, { backgroundColor: isDark ? '#090B10' : '#FFFFFF' }]}>
                <Text style={[styles.avatarText, { color: theme.limeText }]}>AY</Text>
              </View>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </BlurView>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    zIndex: 30,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: FONTS.sansExtraBold, fontSize: 18, letterSpacing: -0.4 },
  subtitle: { fontSize: 10, marginTop: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#F43F5E',
  },
  avatarRing: { width: 32, height: 32, borderRadius: 12, padding: 1.5 },
  avatarInner: { flex: 1, borderRadius: 10.5, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: FONTS.sansExtraBold, fontSize: 10 },
});
