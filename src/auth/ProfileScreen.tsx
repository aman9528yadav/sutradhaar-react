import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronRight,
  Copy,
  Crown,
  Edit3,
  FileText,
  Flame,
  History,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
  User,
  Wallet,
  X,
} from 'lucide-react-native';
import { useTheme } from '../dashboard/theme/ThemeContext';
import { FONTS, monoText } from '../dashboard/theme/tokens';
import {
  BUDGET_STORAGE_KEY,
  HABIT_STORAGE_KEY,
  KHATA_STORAGE_KEY,
} from '../dashboard/logic/derivations';
import { STORAGE_KEY as MEMBERSHIP_STORAGE_KEY } from '../membership/utils';

const SESSION_STORAGE_KEY = '@sutradhaar_last_session';

export interface AuthSession {
  name?: string;
  email: string;
  phone?: string;
  password?: string;
  avatarUri?: string;
  workspace?: string;
  method?: string;
  createdAt?: string;
  signedInAt?: string;
  sessionId?: string;
}

export function deriveSessionIdFromEmail(email: string): string {
  const normalized = (email || 'user@sutradhaar.app').trim().toLowerCase();
  let h1 = 0xdeadbeef ^ normalized.length;
  let h2 = 0x41c6ce57 ^ normalized.length;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const part1 = (h1 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `STR-${part1.slice(0, 4)}-${part2.slice(0, 4)}-${part1.slice(4, 8)}`;
}

function getInitials(name?: string, email?: string): string {
  const source = (name || email || 'U').trim();
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

interface DataStats {
  notes: number;
  khataParties: number;
  budgetTxns: number;
  todos: number;
  habits: number;
  streak: number;
}

export default function ProfileScreen({
  session: initialSession,
  onSignOut,
  onBack,
}: {
  session: AuthSession;
  onSignOut: () => void;
  onBack: () => void;
}) {
  const { theme, isDark } = useTheme();
  const [session, setSession] = useState<AuthSession>(initialSession);
  const [copiedId, setCopiedId] = useState(false);
  const [planId, setPlanId] = useState<'starter' | 'pro' | 'max'>('starter');
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(initialSession.name || '');
  const [editPhone, setEditPhone] = useState(initialSession.phone || '');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');
  const [stats, setStats] = useState<DataStats>({
    notes: 0,
    khataParties: 0,
    budgetTxns: 0,
    todos: 0,
    habits: 0,
    streak: 1,
  });

  const sessionId =
    session.sessionId || deriveSessionIdFromEmail(session.email || '');
  const displayName =
    session.name || (session.email ? session.email.split('@')[0] : 'User');
  const initials = getInitials(session.name, session.email);
  const signedInLabel = session.signedInAt
    ? new Date(session.signedInAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'Just now';
  const createdDateLabel = session.createdAt
    ? new Date(session.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : session.signedInAt
      ? new Date(session.signedInAt).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : 'Today';
  const deviceName =
    Constants.deviceName ||
    (Platform.OS === 'android'
      ? 'Android Device'
      : Platform.OS === 'ios'
        ? 'iPhone / iPad'
        : 'Web Browser');

  const loadStats = useCallback(async () => {
    try {
      const [notesRaw, khataRaw, budgetRaw, todoRaw, habitRaw, streakRaw, membershipRaw] =
        await Promise.all([
          AsyncStorage.getItem('sutradhaar_notes_v1'),
          AsyncStorage.getItem(KHATA_STORAGE_KEY),
          AsyncStorage.getItem(BUDGET_STORAGE_KEY),
          AsyncStorage.getItem('sutradhaar_todo_tasks_v1'),
          AsyncStorage.getItem(HABIT_STORAGE_KEY),
          AsyncStorage.getItem('sutradhaar_daily_streak_v1'),
          AsyncStorage.getItem(MEMBERSHIP_STORAGE_KEY),
        ]);

      if (membershipRaw) {
        try {
          const m = JSON.parse(membershipRaw);
          const pid = String(m?.activePlanId || 'starter').toLowerCase();
          if (pid === 'max' || pid === 'pro' || pid === 'starter') {
            setPlanId(pid);
          }
        } catch {
          // ignore
        }
      }

      const notes = notesRaw ? JSON.parse(notesRaw) : [];
      const khata = khataRaw ? JSON.parse(khataRaw) : null;
      const budget = budgetRaw ? JSON.parse(budgetRaw) : null;
      const todos = todoRaw ? JSON.parse(todoRaw) : [];
      const habitState = habitRaw ? JSON.parse(habitRaw) : null;
      const streak = streakRaw ? JSON.parse(streakRaw) : null;

      setStats({
        notes: Array.isArray(notes)
          ? notes.filter((n: any) => n && !n.trashed && !n.archived).length
          : 0,
        khataParties: Array.isArray(khata?.parties) ? khata.parties.length : 0,
        budgetTxns: Array.isArray(budget?.transactions)
          ? budget.transactions.length
          : 0,
        todos: Array.isArray(todos) ? todos.length : 0,
        habits: Array.isArray(habitState?.habits) ? habitState.habits.length : 0,
        streak: Math.max(1, Number(streak?.count) || 1),
      });
    } catch {
      // ignore storage read issues
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const copySessionId = async () => {
    await Clipboard.setStringAsync(sessionId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handlePickAvatar = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        const uri = result.assets[0].uri;
        const updated: AuthSession = { ...session, avatarUri: uri };
        await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(updated));
        setSession(updated);
      }
    } catch {
      // ignore picker errors
    }
  };

  const handleSignOut = async () => {
    try {
      await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
    onSignOut();
  };

  const openEditModal = () => {
    setEditName(session.name || displayName);
    setEditPhone(session.phone || '');
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setEditError('');
    setEditSuccess('');
    setEditOpen(true);
  };

  const handleSaveProfile = async () => {
    setEditError('');
    setEditSuccess('');

    const trimmedName = editName.trim();
    const trimmedPhone = editPhone.trim();
    if (!trimmedName) {
      setEditError('Name cannot be empty.');
      return;
    }

    let nextPassword = session.password;
    const wantsPasswordChange = Boolean(oldPassword || newPassword || confirmPassword);
    if (wantsPasswordChange) {
      if (!oldPassword) {
        setEditError('Please enter your old password first.');
        return;
      }
      if (session.password && oldPassword !== session.password) {
        setEditError('Old password is incorrect.');
        return;
      }
      if (newPassword.length < 6) {
        setEditError('New password must be at least 6 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setEditError('New password and confirm password do not match.');
        return;
      }
      nextPassword = newPassword;
    }

    const updated: AuthSession = {
      ...session,
      name: trimmedName,
      phone: trimmedPhone,
      password: nextPassword,
    };

    try {
      await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(updated));
      setSession(updated);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setEditSuccess('Profile updated successfully.');
      setTimeout(() => setEditOpen(false), 600);
    } catch {
      setEditError('Could not save profile changes.');
    }
  };

  const cardBg = isDark ? 'rgba(22, 27, 40, 0.92)' : '#FFFFFF';
  const subtleBg = isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.screenBg }]}>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Pressable
          onPress={onBack}
          style={[styles.iconBtn, { backgroundColor: cardBg, borderColor: theme.border }]}
        >
          <ArrowLeft size={18} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Profile</Text>
        <Pressable
          onPress={openEditModal}
          style={[styles.iconBtn, { backgroundColor: cardBg, borderColor: theme.border }]}
        >
          <Edit3 size={16} color={theme.limeText} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Hero Identity Card */}
        <LinearGradient
          colors={
            isDark
              ? ['#151A28', '#0B0E17']
              : ['#FFFFFF', '#F8FAFC']
          }
          style={[styles.heroCard, { borderColor: theme.borderStrong }]}
        >
          <View style={styles.heroCenter}>
            <Pressable onPress={handlePickAvatar} style={styles.avatarTap}>
              <LinearGradient
                colors={['#A3E635', '#22D3EE', '#6366F1']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.avatarRing}
              >
                <View style={[styles.avatarInner, { backgroundColor: isDark ? '#090B10' : '#FFFFFF', overflow: 'hidden' }]}>
                  {session.avatarUri ? (
                    <Image source={{ uri: session.avatarUri }} style={styles.avatarImg} />
                  ) : (
                    <Text style={[styles.avatarText, { color: theme.limeText }]}>{initials}</Text>
                  )}
                </View>
              </LinearGradient>
              <View style={styles.cameraBadge}>
                <Camera size={12} color="#FFFFFF" />
              </View>
            </Pressable>

            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                {displayName}
              </Text>
              <BadgeCheck size={17} color="#22C55E" />
            </View>
            <Text style={[styles.email, { color: theme.textMuted }]} numberOfLines={1}>
              {session.email}
            </Text>
            {Boolean(session.phone) && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
                <Phone size={12} color={theme.emeraldText} />
                <Text style={monoText({ fontSize: 11.5, color: theme.textMuted })}>
                  {session.phone}
                </Text>
              </View>
            )}
            <View style={[styles.badgesRow, { justifyContent: 'center' }]}>
              <Pressable
                onPress={() => router.push('/membership')}
                style={[
                  styles.badge,
                  {
                    backgroundColor:
                      planId === 'max'
                        ? '#FEF3C7'
                        : planId === 'pro'
                          ? '#EEF2FF'
                          : theme.limeBg,
                    borderColor:
                      planId === 'max'
                        ? '#F59E0B'
                        : planId === 'pro'
                          ? '#6366F1'
                          : theme.limeBorder,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  },
                ]}
              >
                <Crown
                  size={11}
                  color={
                    planId === 'max'
                      ? '#B45309'
                      : planId === 'pro'
                        ? '#4F46E5'
                        : theme.limeText
                  }
                />
                <Text
                  style={monoText({
                    fontSize: 9.5,
                    fontFamily: FONTS.monoExtraBold,
                    color:
                      planId === 'max'
                        ? '#B45309'
                        : planId === 'pro'
                          ? '#4F46E5'
                          : theme.limeText,
                  })}
                >
                  {planId === 'max' ? 'MAX' : planId === 'pro' ? 'PRO' : 'STARTER'}
                </Text>
              </Pressable>
              <View style={[styles.badge, { backgroundColor: theme.amberBg, borderColor: theme.amberBorder }]}>
                <Text style={monoText({ fontSize: 9, color: theme.amberText })}>ACTIVE</Text>
              </View>
            </View>
          </View>

          {/* Session ID Highlight */}
          <Pressable
            onPress={copySessionId}
            style={[styles.sessionBox, { backgroundColor: subtleBg, borderColor: theme.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={monoText({ fontSize: 9, color: theme.textMuted })}>
                SESSION ID (FROM EMAIL)
              </Text>
              <Text style={monoText({ fontSize: 13, color: theme.text, fontFamily: FONTS.monoExtraBold })}>
                {sessionId}
              </Text>
            </View>
            <View style={[styles.copyPill, { backgroundColor: copiedId ? '#22C55E' : theme.limeBg, borderColor: theme.limeBorder }]}>
              {copiedId ? (
                <CheckCircle2 size={13} color="#FFFFFF" />
              ) : (
                <Copy size={13} color={theme.limeText} />
              )}
              <Text style={monoText({ fontSize: 9.5, color: copiedId ? '#FFFFFF' : theme.limeText })}>
                {copiedId ? 'Copied' : 'Copy'}
              </Text>
            </View>
          </Pressable>
        </LinearGradient>

        {/* Session & Account Details */}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Session & Account Details
          </Text>

          <DetailRow
            icon={<User size={15} color={theme.skyText} />}
            label="Account Created"
            value={createdDateLabel}
            textColor={theme.text}
            mutedColor={theme.textMuted}
            borderColor={theme.border}
          />
          <DetailRow
            icon={<History size={15} color={theme.limeText} />}
            label="Last Login"
            value={signedInLabel}
            textColor={theme.text}
            mutedColor={theme.textMuted}
            borderColor={theme.border}
          />
          <DetailRow
            icon={<Smartphone size={15} color={theme.amberText} />}
            label="Device Name"
            value={deviceName}
            textColor={theme.text}
            mutedColor={theme.textMuted}
            borderColor={theme.border}
          />
          <DetailRow
            icon={<ShieldCheck size={15} color="#22C55E" />}
            label="Status"
            value="Active"
            textColor="#22C55E"
            mutedColor={theme.textMuted}
            borderColor={theme.border}
          />
          <Pressable
            onPress={() => router.push('/privacy')}
            style={styles.detailRow}
          >
            <View style={styles.detailLeft}>
              <KeyRound size={15} color={theme.skyText} />
              <Text style={[styles.detailLabel, { color: theme.text }]}>
                Privacy & Security
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>
                Settings
              </Text>
              <ChevronRight size={15} color={theme.textMuted} />
            </View>
          </Pressable>
        </View>

        {/* App Activity Snapshot */}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Workspace Snapshot
          </Text>
          <View style={styles.statsGrid}>
            <StatTile
              icon={<Flame size={16} color="#EA580C" fill="#FB923C" />}
              label="Day Streak"
              value={String(stats.streak)}
              bg={subtleBg}
              border={theme.border}
              text={theme.text}
              muted={theme.textMuted}
            />
            <StatTile
              icon={<FileText size={16} color={theme.amberText} />}
              label="Notes"
              value={String(stats.notes)}
              bg={subtleBg}
              border={theme.border}
              text={theme.text}
              muted={theme.textMuted}
            />
            <StatTile
              icon={<BookOpen size={16} color={theme.emeraldText} />}
              label="Khata"
              value={String(stats.khataParties)}
              bg={subtleBg}
              border={theme.border}
              text={theme.text}
              muted={theme.textMuted}
            />
            <StatTile
              icon={<Wallet size={16} color={theme.limeText} />}
              label="Transactions"
              value={String(stats.budgetTxns)}
              bg={subtleBg}
              border={theme.border}
              text={theme.text}
              muted={theme.textMuted}
            />
            <StatTile
              icon={<CheckCircle2 size={16} color="#6366F1" />}
              label="Todos"
              value={String(stats.todos)}
              bg={subtleBg}
              border={theme.border}
              text={theme.text}
              muted={theme.textMuted}
            />
            <StatTile
              icon={<Crown size={16} color={theme.amberText} />}
              label="Habits"
              value={String(stats.habits)}
              bg={subtleBg}
              border={theme.border}
              text={theme.text}
              muted={theme.textMuted}
            />
          </View>
        </View>

        {/* Quick Links */}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Quick Navigation
          </Text>
          <View style={styles.actionsRow}>
            <Pressable
              onPress={() => router.push('/history')}
              style={[styles.actionBtn, { backgroundColor: subtleBg, borderColor: theme.border }]}
            >
              <History size={15} color={theme.text} />
              <Text style={[styles.actionText, { color: theme.text }]}>History</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/membership')}
              style={[styles.actionBtn, { backgroundColor: subtleBg, borderColor: theme.border }]}
            >
              <Crown size={15} color={theme.amberText} />
              <Text style={[styles.actionText, { color: theme.text }]}>Pro Plan</Text>
            </Pressable>
          </View>
        </View>

        {/* Sign Out */}
        <Pressable
          onPress={handleSignOut}
          style={[styles.signOutBtn, { backgroundColor: theme.roseBg, borderColor: theme.roseBorder }]}
        >
          <LogOut size={16} color={theme.roseText} />
          <Text style={[styles.signOutText, { color: theme.roseText }]}>
            Sign Out of Session
          </Text>
        </Pressable>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setEditOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor: theme.borderStrong }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text, fontSize: 15 }]}>
                Edit Profile
              </Text>
              <Pressable onPress={() => setEditOpen(false)} hitSlop={8}>
                <X size={18} color={theme.textMuted} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 10, paddingTop: 12 }}
            >
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Full Name</Text>
                <TextInput
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="Enter your name"
                  placeholderTextColor={theme.textSubtle}
                  style={[styles.input, { color: theme.text, backgroundColor: subtleBg, borderColor: theme.border }]}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Mobile Number</Text>
                <TextInput
                  value={editPhone}
                  onChangeText={setEditPhone}
                  placeholder="Enter mobile number"
                  placeholderTextColor={theme.textSubtle}
                  keyboardType="phone-pad"
                  style={[styles.input, { color: theme.text, backgroundColor: subtleBg, borderColor: theme.border }]}
                />
              </View>

              <Text style={[styles.inputSectionLabel, { color: theme.text, borderTopColor: theme.border }]}>
                Change Password (Optional)
              </Text>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Old Password (Required)</Text>
                <TextInput
                  value={oldPassword}
                  onChangeText={setOldPassword}
                  placeholder="Enter current password"
                  placeholderTextColor={theme.textSubtle}
                  secureTextEntry
                  style={[styles.input, { color: theme.text, backgroundColor: subtleBg, borderColor: theme.border }]}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.textMuted }]}>New Password</Text>
                <TextInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Minimum 6 characters"
                  placeholderTextColor={theme.textSubtle}
                  secureTextEntry
                  style={[styles.input, { color: theme.text, backgroundColor: subtleBg, borderColor: theme.border }]}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Confirm New Password</Text>
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter new password"
                  placeholderTextColor={theme.textSubtle}
                  secureTextEntry
                  style={[styles.input, { color: theme.text, backgroundColor: subtleBg, borderColor: theme.border }]}
                />
              </View>

              {Boolean(editError) && (
                <Text style={[styles.feedbackText, { color: theme.roseText }]}>{editError}</Text>
              )}
              {Boolean(editSuccess) && (
                <Text style={[styles.feedbackText, { color: '#22C55E' }]}>{editSuccess}</Text>
              )}

              <Pressable
                onPress={handleSaveProfile}
                style={[styles.saveBtn, { backgroundColor: '#090B10' }]}
              >
                <Text style={styles.saveBtnText}>Save Changes</Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function DetailRow({
  icon,
  label,
  value,
  mono,
  last,
  textColor,
  mutedColor,
  borderColor,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
  last?: boolean;
  textColor: string;
  mutedColor: string;
  borderColor: string;
}) {
  return (
    <View
      style={[
        styles.detailRow,
        !last && { borderBottomWidth: 1, borderBottomColor: borderColor },
      ]}
    >
      <View style={styles.detailLeft}>
        {icon}
        <Text style={[styles.detailLabel, { color: mutedColor }]}>{label}</Text>
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.detailValue,
          mono ? monoText({ fontSize: 11, color: textColor }) : { color: textColor },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

function StatTile({
  icon,
  label,
  value,
  bg,
  border,
  text,
  muted,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  bg: string;
  border: string;
  text: string;
  muted: string;
}) {
  return (
    <View style={[styles.statTile, { backgroundColor: bg, borderColor: border }]}>
      {icon}
      <Text style={monoText({ fontSize: 16, fontFamily: FONTS.monoExtraBold, color: text })}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: muted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPlaceholder: { width: 36, height: 36 },
  headerTitle: { fontFamily: FONTS.sansExtraBold, fontSize: 17 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  heroCenter: { alignItems: 'center', gap: 6 },
  avatarTap: { position: 'relative', marginBottom: 4 },
  avatarRing: { width: 76, height: 76, borderRadius: 24, padding: 2.5 },
  avatarInner: { flex: 1, borderRadius: 21.5, alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: '100%', height: '100%', borderRadius: 21.5 },
  avatarText: { fontFamily: FONTS.sansExtraBold, fontSize: 24 },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#090B10',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontFamily: FONTS.sansExtraBold, fontSize: 18, flexShrink: 1 },
  email: { fontFamily: FONTS.sansMedium, fontSize: 12, marginTop: 2 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  sessionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  copyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { fontFamily: FONTS.sansExtraBold, fontSize: 13 },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
  },
  detailLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailLabel: { fontFamily: FONTS.sansBold, fontSize: 11.5 },
  detailValue: { fontFamily: FONTS.sansBold, fontSize: 11.5, maxWidth: '56%', textAlign: 'right' },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: '2.75%',
    rowGap: 10,
  },
  statTile: {
    width: '31.5%',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 4,
  },
  statLabel: { fontFamily: FONTS.sansBold, fontSize: 10 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionText: { fontFamily: FONTS.sansExtraBold, fontSize: 12 },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  signOutText: { fontFamily: FONTS.sansExtraBold, fontSize: 13 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 18,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputGroup: { gap: 4 },
  inputLabel: { fontFamily: FONTS.sansBold, fontSize: 11 },
  inputSectionLabel: {
    fontFamily: FONTS.sansExtraBold,
    fontSize: 12,
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
  },
  feedbackText: { fontFamily: FONTS.sansBold, fontSize: 11.5 },
  saveBtn: {
    marginTop: 6,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: { fontFamily: FONTS.sansExtraBold, fontSize: 13, color: '#FFFFFF' },
});
