import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CheckCircle2, Fingerprint, KeyRound, Lock, ShieldCheck, X } from 'lucide-react-native';
import { ALL_TOOLS } from '../dashboard/logic/toolsData';
import { FONTS, monoText } from '../dashboard/theme/tokens';
import type { ThemeColors } from './constants';
import {
  DEFAULT_SECURITY_CONFIG,
  SecurityConfig,
  checkBiometricSupport,
  hashPin,
  loadSecurityConfig,
  saveSecurityConfig,
  verifyPin,
} from './securityStore';

type PinModalMode = 'set' | 'change' | 'remove' | null;

export function SecuritySubPage({
  theme,
  showToast,
}: {
  theme: ThemeColors;
  showToast: (msg: string) => void;
}) {
  const [config, setConfig] = useState<SecurityConfig>(DEFAULT_SECURITY_CONFIG);
  const [bioSupported, setBioSupported] = useState(true);
  const [modalMode, setModalMode] = useState<PinModalMode>(null);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadSecurityConfig().then(setConfig);
    checkBiometricSupport().then(setBioSupported);
  }, []);

  const persist = async (next: SecurityConfig) => {
    setConfig(next);
    await saveSecurityConfig(next);
  };

  const openModal = (mode: PinModalMode) => {
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    setError('');
    setModalMode(mode);
  };

  const handlePinSubmit = async () => {
    setError('');
    if (modalMode === 'set') {
      if (!/^\d{4}$/.test(newPin)) {
        setError('PIN must be exactly 4 digits.');
        return;
      }
      if (newPin !== confirmPin) {
        setError('PINs do not match.');
        return;
      }
      const pinHash = await hashPin(newPin);
      await persist({ ...config, pinHash });
      setModalMode(null);
      showToast('4-digit PIN enabled');
      return;
    }

    if (modalMode === 'change') {
      if (!config.pinHash) return;
      const ok = await verifyPin(oldPin, config.pinHash);
      if (!ok) {
        setError('Old PIN is incorrect.');
        return;
      }
      if (!/^\d{4}$/.test(newPin)) {
        setError('New PIN must be exactly 4 digits.');
        return;
      }
      if (newPin !== confirmPin) {
        setError('New PINs do not match.');
        return;
      }
      const pinHash = await hashPin(newPin);
      await persist({ ...config, pinHash });
      setModalMode(null);
      showToast('PIN changed successfully');
      return;
    }

    if (modalMode === 'remove') {
      if (!config.pinHash) return;
      const ok = await verifyPin(oldPin, config.pinHash);
      if (!ok) {
        setError('Incorrect PIN.');
        return;
      }
      await persist({
        ...config,
        pinHash: null,
        biometricEnabled: false,
        masterLockEnabled: false,
        lockedToolIds: [],
      });
      setModalMode(null);
      showToast('PIN & app locks removed');
    }
  };

  const toggleToolLock = async (toolId: string) => {
    if (!config.pinHash) {
      showToast('Set a 4-digit PIN first');
      openModal('set');
      return;
    }
    const exists = config.lockedToolIds.includes(toolId);
    const nextIds = exists
      ? config.lockedToolIds.filter((id) => id !== toolId)
      : [...config.lockedToolIds, toolId];
    await persist({ ...config, lockedToolIds: nextIds });
  };

  const lockAll = async () => {
    if (!config.pinHash) {
      showToast('Set a 4-digit PIN first');
      openModal('set');
      return;
    }
    await persist({ ...config, lockedToolIds: ALL_TOOLS.map((t) => t.id) });
    showToast(`Locked all ${ALL_TOOLS.length} tools`);
  };

  const unlockAll = async () => {
    await persist({ ...config, lockedToolIds: [] });
    showToast('Unlocked all tools');
  };

  const hasPin = Boolean(config.pinHash);

  return (
    <View style={{ gap: 14 }}>
      {/* PIN Lock Card */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View style={styles.rowGap8}>
            <KeyRound size={16} color={theme.accent} />
            <Text style={[styles.cardTitle, { color: theme.heading }]}>PIN Lock</Text>
          </View>
          <View
            style={[
              styles.pill,
              {
                backgroundColor: hasPin
                  ? theme.isDark
                    ? 'rgba(16,185,129,0.18)'
                    : '#ECFDF5'
                  : theme.subtleBox,
                borderColor: hasPin ? '#10B981' : theme.subtleBorder,
              },
            ]}
          >
            <Text
              style={monoText({
                fontSize: 9.5,
                color: hasPin ? (theme.isDark ? '#6EE7B7' : '#047857') : theme.subtext,
              })}
            >
              {hasPin ? 'PIN ENABLED' : 'NOT SET'}
            </Text>
          </View>
        </View>

        <Text style={[styles.desc, { color: theme.subtext }]}>
          Protect individual tools with a 4-digit SHA-256 hashed PIN.
        </Text>

        {!hasPin ? (
          <Pressable
            onPress={() => openModal('set')}
            style={[styles.primaryBtn, { backgroundColor: theme.accent }]}
          >
            <Lock size={15} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Set 4-Digit PIN</Text>
          </Pressable>
        ) : (
          <View style={styles.rowGap8}>
            <Pressable
              onPress={() => openModal('change')}
              style={[styles.secondaryBtn, { flex: 1, backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }]}
            >
              <Text style={[styles.secondaryBtnText, { color: theme.heading }]}>Change PIN</Text>
            </Pressable>
            <Pressable
              onPress={() => openModal('remove')}
              style={[
                styles.secondaryBtn,
                {
                  flex: 1,
                  backgroundColor: theme.isDark ? 'rgba(136,19,55,0.35)' : '#FFF1F2',
                  borderColor: theme.isDark ? '#9F1239' : '#FECDD3',
                },
              ]}
            >
              <Text style={[styles.secondaryBtnText, { color: theme.isDark ? '#FDA4AF' : '#E11D48' }]}>
                Remove PIN
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Master App Lock & Auto-Lock Card */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={styles.toggleRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={[styles.rowLabel, { color: theme.heading }]}>
              Master App Lock
            </Text>
            <Text style={[styles.desc, { color: theme.subtext }]}>
              Lock the entire Sutradhaar app right after the splash screen
            </Text>
          </View>
          <Switch
            value={config.masterLockEnabled && hasPin}
            disabled={!hasPin}
            onValueChange={(val) => {
              if (!hasPin) {
                showToast('Set a 4-digit PIN first');
                openModal('set');
                return;
              }
              persist({ ...config, masterLockEnabled: val });
            }}
            trackColor={{ false: theme.segmentedTrack, true: theme.accent }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={[styles.divider, { backgroundColor: theme.divider }]} />

        <Text style={[styles.rowLabel, { color: theme.heading }]}>Auto-Lock Timer</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {[
            { label: 'Immediately', sec: 0 },
            { label: '1 min', sec: 60 },
            { label: '5 min', sec: 300 },
            { label: '15 min', sec: 900 },
            { label: 'Never', sec: -1 },
          ].map((opt) => {
            const active = config.autoLockTimeoutSec === opt.sec;
            return (
              <Pressable
                key={opt.sec}
                onPress={() => persist({ ...config, autoLockTimeoutSec: opt.sec })}
                style={[
                  styles.pill,
                  {
                    paddingVertical: 6,
                    paddingHorizontal: 10,
                    backgroundColor: active ? theme.accent : theme.subtleBox,
                    borderColor: active ? theme.accent : theme.subtleBorder,
                  },
                ]}
              >
                <Text
                  style={monoText({
                    fontSize: 10,
                    color: active ? '#FFFFFF' : theme.subtext,
                  })}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Sutradhaar Shield Card */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={styles.toggleRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <View style={styles.rowGap8}>
              <ShieldCheck size={16} color="#10B981" />
              <Text style={[styles.rowLabel, { color: theme.heading }]}>
                Sutradhaar Shield
              </Text>
            </View>
            <Text style={[styles.desc, { color: theme.subtext, marginTop: 4 }]}>
              Show a solid black privacy screen whenever the app is in the background or app switcher
            </Text>
          </View>
          <Switch
            value={config.shieldEnabled}
            onValueChange={(val) => {
              persist({ ...config, shieldEnabled: val });
              showToast(val ? 'Sutradhaar Shield enabled' : 'Sutradhaar Shield disabled');
            }}
            trackColor={{ false: theme.segmentedTrack, true: '#10B981' }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Biometric Unlock Card */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={styles.rowGap8}>
          <Fingerprint size={16} color={theme.accent} />
          <Text style={[styles.cardTitle, { color: theme.heading }]}>Biometric Unlock</Text>
        </View>

        <View style={styles.toggleRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={[styles.rowLabel, { color: theme.heading }]}>
              Fingerprint / Face ID
            </Text>
            <Text style={[styles.desc, { color: theme.subtext }]}>
              {bioSupported
                ? 'Unlock protected tools with your biometric sensor'
                : 'No biometric sensor enrolled on this device'}
            </Text>
          </View>
          <Switch
            value={config.biometricEnabled && hasPin}
            disabled={!bioSupported || !hasPin}
            onValueChange={(val) => persist({ ...config, biometricEnabled: val })}
            trackColor={{ false: theme.segmentedTrack, true: theme.accent }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={[styles.divider, { backgroundColor: theme.divider }]} />

        <View style={styles.toggleRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={[styles.rowLabel, { color: theme.heading }]}>
              Auto-Lock on Background
            </Text>
            <Text style={[styles.desc, { color: theme.subtext }]}>
              Require unlock each time you open a protected tool
            </Text>
          </View>
          <Switch
            value={config.autoLockOnBackground}
            onValueChange={(val) => persist({ ...config, autoLockOnBackground: val })}
            trackColor={{ false: theme.segmentedTrack, true: theme.accent }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* App Lock — All 20 Tools */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View style={styles.rowGap8}>
            <ShieldCheck size={16} color={theme.accent} />
            <Text style={[styles.cardTitle, { color: theme.heading }]}>
              App Lock ({config.lockedToolIds.length}/{ALL_TOOLS.length})
            </Text>
          </View>
          <View style={styles.rowGap8}>
            <Pressable onPress={lockAll}>
              <Text style={monoText({ fontSize: 10, color: theme.accentText })}>Lock All</Text>
            </Pressable>
            <Pressable onPress={unlockAll}>
              <Text style={monoText({ fontSize: 10, color: theme.subtext })}>Unlock All</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ gap: 6, marginTop: 4 }}>
          {ALL_TOOLS.map((tool) => {
            const Icon = tool.icon;
            const locked = config.lockedToolIds.includes(tool.id);
            return (
              <View
                key={tool.id}
                style={[
                  styles.toolRow,
                  { backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder },
                ]}
              >
                <View style={[styles.toolIconBox, { backgroundColor: theme.card, borderColor: theme.subtleBorder }]}>
                  <Icon size={15} color={locked ? '#10B981' : theme.subtext} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowLabel, { color: theme.heading }]} numberOfLines={1}>
                    {tool.name}
                  </Text>
                  <Text style={[styles.toolCat, { color: theme.subtext }]}>{tool.category}</Text>
                </View>
                {locked && <CheckCircle2 size={14} color="#10B981" style={{ marginRight: 4 }} />}
                <Switch
                  value={locked}
                  onValueChange={() => toggleToolLock(tool.id)}
                  trackColor={{ false: theme.segmentedTrack, true: '#10B981' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            );
          })}
        </View>
      </View>

      {/* PIN Modal */}
      <Modal
        visible={modalMode !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setModalMode(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { color: theme.heading, fontSize: 16 }]}>
                {modalMode === 'set'
                  ? 'Set 4-Digit PIN'
                  : modalMode === 'change'
                    ? 'Change PIN'
                    : 'Remove PIN'}
              </Text>
              <Pressable onPress={() => setModalMode(null)} hitSlop={8}>
                <X size={18} color={theme.subtext} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 10, paddingTop: 12 }}>
              {(modalMode === 'change' || modalMode === 'remove') && (
                <View style={{ gap: 4 }}>
                  <Text style={[styles.inputLabel, { color: theme.subtext }]}>Old PIN</Text>
                  <TextInput
                    value={oldPin}
                    onChangeText={(v) => setOldPin(v.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    placeholderTextColor={theme.subtext}
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                    style={[styles.input, { color: theme.heading, backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }]}
                  />
                </View>
              )}

              {(modalMode === 'set' || modalMode === 'change') && (
                <>
                  <View style={{ gap: 4 }}>
                    <Text style={[styles.inputLabel, { color: theme.subtext }]}>New 4-Digit PIN</Text>
                    <TextInput
                      value={newPin}
                      onChangeText={(v) => setNewPin(v.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      placeholderTextColor={theme.subtext}
                      keyboardType="number-pad"
                      secureTextEntry
                      maxLength={4}
                      style={[styles.input, { color: theme.heading, backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }]}
                    />
                  </View>
                  <View style={{ gap: 4 }}>
                    <Text style={[styles.inputLabel, { color: theme.subtext }]}>Confirm PIN</Text>
                    <TextInput
                      value={confirmPin}
                      onChangeText={(v) => setConfirmPin(v.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      placeholderTextColor={theme.subtext}
                      keyboardType="number-pad"
                      secureTextEntry
                      maxLength={4}
                      style={[styles.input, { color: theme.heading, backgroundColor: theme.subtleBox, borderColor: theme.subtleBorder }]}
                    />
                  </View>
                </>
              )}

              {Boolean(error) && (
                <Text style={{ fontFamily: FONTS.sansBold, fontSize: 12, color: '#E11D48' }}>{error}</Text>
              )}

              <Pressable
                onPress={handlePinSubmit}
                style={[styles.primaryBtn, { backgroundColor: modalMode === 'remove' ? '#E11D48' : theme.accent, marginTop: 4 }]}
              >
                <Text style={styles.primaryBtnText}>
                  {modalMode === 'set'
                    ? 'Save PIN'
                    : modalMode === 'change'
                      ? 'Update PIN'
                      : 'Confirm Remove'}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontFamily: FONTS.sansExtraBold, fontSize: 14 },
  desc: { fontFamily: FONTS.sansMedium, fontSize: 11.5 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryBtnText: { fontFamily: FONTS.sansExtraBold, fontSize: 13, color: '#FFFFFF' },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryBtnText: { fontFamily: FONTS.sansExtraBold, fontSize: 12.5 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLabel: { fontFamily: FONTS.sansBold, fontSize: 12.5 },
  divider: { height: 1 },
  toolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  toolIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolCat: { fontFamily: FONTS.sansMedium, fontSize: 10 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 18 },
  inputLabel: { fontFamily: FONTS.sansBold, fontSize: 11.5 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.monoExtraBold,
    fontSize: 18,
    letterSpacing: 6,
  },
});
