import React, { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { BlurView } from 'expo-blur';
import { ArrowUpRight, Bell, CornerDownLeft, Moon, Search, Sun, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';
import { FONTS, monoText } from '../theme/tokens';
import { SutradhaarEmblem } from '../theme/surfaces';
import { AppStore } from '../logic/useAppStore';

export const HeaderBar: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme, isDark, toggleTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [avatarInitials, setAvatarInitials] = useState('AY');

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem('@sutradhaar_last_session')
        .then((raw) => {
          if (!raw) {
            setAvatarUri(null);
            return;
          }
          const parsed = JSON.parse(raw);
          setAvatarUri(parsed?.avatarUri || null);
          const source = String(parsed?.name || parsed?.email || 'AY').trim();
          const parts = source.split(/[\s._-]+/).filter(Boolean);
          setAvatarInitials(
            parts.length >= 2
              ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
              : source.slice(0, 2).toUpperCase()
          );
        })
        .catch(() => {});
    }, [])
  );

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
            onPress={() => {
              setSearchOpen((prev) => {
                if (prev) store.setCommandInput('');
                return !prev;
              });
            }}
            style={[
              styles.iconBtn,
              {
                backgroundColor: searchOpen
                  ? isDark
                    ? 'rgba(163,230,53,0.18)'
                    : '#ECFCCB'
                  : isDark
                    ? 'rgba(255,255,255,0.06)'
                    : '#FFFFFF',
                borderColor: searchOpen ? theme.limeBorder : theme.border,
              },
            ]}
          >
            {searchOpen ? (
              <X size={16} color={theme.limeText} />
            ) : (
              <Search size={16} color={theme.textMuted} />
            )}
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
              <View style={[styles.avatarInner, { backgroundColor: isDark ? '#090B10' : '#FFFFFF', overflow: 'hidden' }]}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={{ width: '100%', height: '100%', borderRadius: 10.5 }} />
                ) : (
                  <Text style={[styles.avatarText, { color: theme.limeText }]}>{avatarInitials}</Text>
                )}
              </View>
            </LinearGradient>
          </Pressable>
        </View>
      </View>

      {searchOpen && (
        <View style={styles.searchSection}>
          <View
            style={[
              styles.cmdBox,
              { backgroundColor: theme.inputBg, borderColor: theme.borderStrong },
            ]}
          >
            <TextInput
              autoFocus
              value={store.commandInput}
              onChangeText={store.setCommandInput}
              onSubmitEditing={() => {
                store.handleCommandRun();
                setSearchOpen(false);
              }}
              placeholder='Search tools, notes, khata, budget, todo...'
              placeholderTextColor={theme.textSubtle}
              style={[styles.cmdInput, { color: theme.text }]}
              returnKeyType="go"
            />
            {Boolean(store.commandInput) && (
              <Pressable onPress={() => store.setCommandInput('')} hitSlop={8}>
                <X size={15} color={theme.textMuted} />
              </Pressable>
            )}
            <Pressable
              onPress={() => {
                store.handleCommandRun();
                setSearchOpen(false);
              }}
              style={[styles.cmdBtn, { backgroundColor: '#090B10', borderRadius: 11 }]}
            >
              {store.commandInput.trim() ? (
                <View style={styles.cmdBtnInner}>
                  <CornerDownLeft size={12} color="#FFFFFF" strokeWidth={2.5} />
                  <Text style={styles.cmdBtnText}>
                    {store.commandMatches[0] ? 'Launch' : 'Send'}
                  </Text>
                </View>
              ) : (
                <ArrowUpRight size={16} color="#FFFFFF" strokeWidth={2.5} />
              )}
            </Pressable>
          </View>

          {store.commandMatches.length > 0 && (
            <View style={styles.chipsRow}>
              {store.commandMatches.map((m, idx) => {
                const Icon = m.icon;
                const isTop = idx === 0;
                return (
                  <Pressable
                    key={m.key}
                    onPress={() => {
                      store.launchToolById(m.toolId);
                      store.setCommandInput('');
                      setSearchOpen(false);
                    }}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isTop ? '#A3E635' : theme.limeBg,
                        borderColor: isTop ? '#84CC16' : theme.limeBorder,
                      },
                    ]}
                  >
                    <Icon size={12} color={isTop ? '#090B10' : theme.limeText} />
                    <Text
                      numberOfLines={1}
                      style={[styles.chipText, { color: isTop ? '#090B10' : theme.limeText, maxWidth: 160 }]}
                    >
                      {m.title}
                    </Text>
                    {!!m.subtitle && m.kind !== 'tool' && (
                      <Text
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 9,
                          color: isTop ? '#365314' : theme.textMuted,
                        }}
                      >
                        {m.subtitle}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      )}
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
  searchSection: { marginTop: 10, gap: 8 },
  cmdBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 16, paddingLeft: 12, paddingRight: 6, paddingVertical: 6 },
  cmdInput: { flex: 1, fontFamily: FONTS.sansMedium, fontSize: 12, paddingVertical: 2 },
  cmdBtn: { height: 32, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' },
  cmdBtnInner: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cmdBtnText: { fontFamily: FONTS.monoExtraBold, fontSize: 10, color: '#FFFFFF' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1 },
  chipText: { fontFamily: FONTS.sansExtraBold, fontSize: 11 },
});
