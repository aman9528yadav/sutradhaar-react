import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  BackHandler,
  Modal,
  Pressable,
  StatusBar,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Rect, Path } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../dashboard/theme/ThemeContext';
import {
  Eye,
  EyeOff,
  Sun,
  Moon,
  Fingerprint,
  ArrowLeft,
  ArrowRight,
  Check,
  AlertCircle,
  ShieldCheck,
  Phone,
  X,
} from 'lucide-react-native';

const STORAGE_KEY = '@sutradhaar_last_session';

const COMMON_TYPOS = {
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'outlok.com': 'outlook.com',
  'hotmial.com': 'hotmail.com',
  'yaho.com': 'yahoo.com',
};

const getEmailSuggestion = (email) => {
  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2) return null;
  const corrected = COMMON_TYPOS[parts[1]];
  return corrected ? `${parts[0]}@${corrected}` : null;
};

const getPasswordStrength = (password) => {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score; // 0 to 4
};

const SutradhaarMark = ({ isDark }) => (
  <View
    style={[
      styles.logoBox,
      {
        backgroundColor: isDark ? '#F4F4F5' : '#141416',
      },
    ]}
  >
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M17 7.5C17 5.567 14.761 4 12 4C9.239 4 7 5.567 7 7.5C7 9.433 9.239 11 12 11C14.761 11 17 12.567 17 14.5C17 16.433 14.761 18 12 18C9.239 18 7 16.433 7 14.5"
        stroke={isDark ? '#141416' : '#FAF9F7'}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <Rect
        x={10.5}
        y={10.2}
        width={3}
        height={1.6}
        rx={0.8}
        fill={isDark ? '#141416' : '#FAF9F7'}
      />
    </Svg>
  </View>
);

const FloatingInput = ({
  label,
  value,
  onChangeText,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'none',
  error,
  rightElement,
  theme,
  inputRef,
  returnKeyType,
  onSubmitEditing,
  prefix,
  maxLength,
}) => {
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ marginBottom: 14 }}>
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: theme.inputBg,
            borderColor: error
              ? theme.error
              : focused
              ? theme.text
              : theme.border,
          },
        ]}
      >
        <Text
          style={[
            styles.inputLabel,
            {
              color: error
                ? theme.error
                : focused
                ? theme.text
                : theme.muted,
            },
          ]}
        >
          {label}
        </Text>
        <View style={styles.inputRow}>
          {prefix ? (
            <Text style={[styles.prefixText, { color: theme.muted }]}>
              {prefix}
            </Text>
          ) : null}
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={onChangeText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            secureTextEntry={secureTextEntry}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            autoCorrect={false}
            returnKeyType={returnKeyType}
            onSubmitEditing={onSubmitEditing}
            maxLength={maxLength}
            placeholderTextColor={theme.muted}
            style={[styles.textInput, { color: theme.text }]}
          />
          {rightElement}
        </View>
      </View>
      {error ? (
        <View style={styles.inlineRow}>
          <AlertCircle size={13} color={theme.error} />
          <Text style={[styles.errorText, { color: theme.error }]}>
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

export default function AuthScreen({ onAuthenticated, onBack }) {
  const { isDark, setIsDark } = useTheme();

  // Views: 'signin' | 'signup' | 'forgot' | '2fa' | 'onboarding' | 'welcome_back'
  const [mode, setMode] = useState('signin');
  const [signInMethod, setSignInMethod] = useState('password'); // 'password' | 'otp'

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [showPhoneField, setShowPhoneField] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // OTP & 2FA
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(0);
  const [trustDevice, setTrustDevice] = useState(true);
  const otpRefs = useRef([]);

  // Onboarding
  const [workspaceName, setWorkspaceName] = useState('');

  // Status
  const [loading, setLoading] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');
  const [savedSession, setSavedSession] = useState(null);
  const [legalModal, setLegalModal] = useState(null); // 'terms' | 'privacy' | null

  const emailRef = useRef(null);
  const nameRef = useRef(null);

  const theme = isDark
    ? {
        bg: '#0D0D0F',
        surface: '#151518',
        inputBg: '#111114',
        border: '#26262B',
        text: '#F4F4F5',
        muted: '#8A8A93',
        ctaBg: '#F4F4F5',
        ctaText: '#141416',
        chipBg: '#1E1E22',
        error: '#F87171',
        errorBg: 'rgba(248,113,113,0.1)',
        success: '#4ADE80',
        successBg: 'rgba(74,222,128,0.1)',
        warning: '#FBBF24',
      }
    : {
        bg: '#FAF9F7',
        surface: '#FFFFFF',
        inputBg: '#FFFFFF',
        border: '#E4E2DC',
        text: '#141416',
        muted: '#6E6E73',
        ctaBg: '#141416',
        ctaText: '#FAF9F7',
        chipBg: '#F1EFEA',
        error: '#DC2626',
        errorBg: 'rgba(220,38,38,0.07)',
        success: '#16A34A',
        successBg: 'rgba(22,163,74,0.08)',
        warning: '#D97706',
      };

  // Load saved session from AsyncStorage
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.email) {
            setSavedSession(parsed);
            setMode('welcome_back');
          }
        }
      } catch (e) {
        // ignore storage read errors
      }
    })();
  }, []);

  // Resend countdown timer
  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const emailSuggestion = getEmailSuggestion(email);
  const strength = getPasswordStrength(password);
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const confirmMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setBannerError('');
    setBannerSuccess('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setOtpCode(['', '', '', '', '', '']);
    setOtpSent(false);
  };

  // Back hierarchy: legal modal -> Sign In (main auth page) -> caller (Dashboard).
  const handleBack = useCallback(() => {
    if (legalModal) { setLegalModal(null); return true; }
    if (mode !== 'signin' && mode !== 'welcome_back') {
      setMode('signin');
      setBannerError('');
      setBannerSuccess('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
      setOtpCode(['', '', '', '', '', '']);
      setOtpSent(false);
      return true;
    }
    if (onBack) { onBack(); return true; }
    return false;
  }, [legalModal, mode, onBack]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', handleBack);
      return () => subscription.remove();
    }, [handleBack])
  );

  const handleOtpChange = (val, index) => {
    const clean = val.replace(/[^0-9]/g, '');
    if (clean.length > 1) {
      // Handle paste
      const next = [...otpCode];
      clean
        .slice(0, 6)
        .split('')
        .forEach((ch, i) => {
          if (index + i < 6) next[index + i] = ch;
        });
      setOtpCode(next);
      const focusIdx = Math.min(index + clean.length, 5);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    const next = [...otpCode];
    next[index] = clean;
    setOtpCode(next);
    if (clean && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otpCode[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const persistSession = async (session) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      setSavedSession(session);
    } catch (e) {
      // ignore
    }
  };

  const handleClearSession = async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // ignore
    }
    setSavedSession(null);
    switchMode('signin');
  };

  const handleSignIn = async () => {
    setBannerError('');
    setBannerSuccess('');
    if (!email.trim() || !email.includes('@')) {
      setBannerError('Please enter a valid email address.');
      return;
    }

    if (signInMethod === 'otp') {
      if (!otpSent) {
        setLoading(true);
        setTimeout(() => {
          setLoading(false);
          setOtpSent(true);
          setResendTimer(30);
          setBannerSuccess(`6-digit code sent to ${email.trim()}`);
        }, 700);
        return;
      }
      if (otpCode.join('').length < 6) {
        setBannerError('Enter the full 6-digit verification code.');
        return;
      }
      setLoading(true);
      setTimeout(async () => {
        setLoading(false);
        const session = {
          name: email.split('@')[0],
          email: email.trim(),
          workspace: 'Personal Workspace',
        };
        await persistSession(session);
        onAuthenticated?.(session);
        setMode('welcome_back');
      }, 800);
      return;
    }

    if (!password) {
      setBannerError('Please enter your password.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (email.trim().toLowerCase() === 'taken@sutradhaar.app') {
        setBannerError('Incorrect password for taken@sutradhaar.app. Try resetting it.');
        return;
      }
      setOtpCode(['', '', '', '', '', '']);
      setMode('2fa');
    }, 750);
  };

  const handleSignUp = async () => {
    setBannerError('');
    setBannerSuccess('');
    if (!fullName.trim()) {
      setBannerError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setBannerError('Please enter a valid email address.');
      return;
    }
    if (email.trim().toLowerCase() === 'taken@sutradhaar.app') {
      setBannerError('An account with taken@sutradhaar.app already exists.');
      return;
    }
    if (password.length < 8) {
      setBannerError('Password must be at least 8 characters long.');
      return;
    }
    if (!confirmPassword || password !== confirmPassword) {
      setBannerError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setBannerError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setWorkspaceName(`${fullName.trim().split(' ')[0]}'s Workspace`);
      setMode('onboarding');
    }, 850);
  };

  const handleForgot = () => {
    setBannerError('');
    if (!email.trim() || !email.includes('@')) {
      setBannerError('Enter your registered email address.');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setBannerSuccess(`Reset instructions sent to ${email.trim()}.`);
    }, 750);
  };

  const handleVerify2FA = async () => {
    if (otpCode.join('').length < 6) {
      setBannerError('Enter the 6-digit authenticator code.');
      return;
    }
    setBannerError('');
    setLoading(true);
    setTimeout(async () => {
      setLoading(false);
      const session = {
        name: fullName.trim() || email.split('@')[0],
        email: email.trim(),
        workspace: workspaceName || 'Personal Workspace',
        trusted: trustDevice,
      };
      await persistSession(session);
      onAuthenticated?.(session);
      setMode('welcome_back');
    }, 750);
  };

  const handleCompleteOnboarding = async () => {
    setLoading(true);
    setTimeout(async () => {
      setLoading(false);
      const session = {
        name: fullName.trim(),
        email: email.trim(),
        phone: showPhoneField && phone ? `+91 ${phone}` : undefined,
        workspace: workspaceName.trim() || 'Sutradhaar Workspace',
      };
      await persistSession(session);
      onAuthenticated?.(session);
      setMode('welcome_back');
    }, 650);
  };

  const handlePasskey = () => {
    setBannerError('');
    setLoading(true);
    setTimeout(async () => {
      setLoading(false);
      const session = savedSession || {
        name: 'Aarav',
        email: 'aarav@sutradhaar.app',
        workspace: 'Sutradhaar Workspace',
      };
      await persistSession(session);
      onAuthenticated?.(session);
      setMode('welcome_back');
    }, 700);
  };

  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength];
  const strengthColor = [
    theme.border,
    theme.error,
    theme.warning,
    '#3B82F6',
    theme.success,
  ][strength];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.bg}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Brand Bar */}
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <SutradhaarMark isDark={isDark} />
              <Text style={[styles.brandName, { color: theme.text }]}>
                Sutradhaar
              </Text>
            </View>
          </View>

          {/* Main Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            {/* Segmented Mode Toggle (Sign In / Create Account) */}
            {(mode === 'signin' || mode === 'signup') && (
              <View
                style={[styles.segmentTrack, { backgroundColor: theme.chipBg }]}
              >
                <TouchableOpacity
                  onPress={() => switchMode('signin')}
                  style={[
                    styles.segmentBtn,
                    mode === 'signin' && {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                      borderWidth: 1,
                    },
                  ]}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: mode === 'signin' ? theme.text : theme.muted,
                      },
                    ]}
                  >
                    Sign In
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => switchMode('signup')}
                  style={[
                    styles.segmentBtn,
                    mode === 'signup' && {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                      borderWidth: 1,
                    },
                  ]}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: mode === 'signup' ? theme.text : theme.muted,
                      },
                    ]}
                  >
                    Create Account
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Status Banners */}
            {bannerError ? (
              <View
                style={[
                  styles.banner,
                  {
                    backgroundColor: theme.errorBg,
                    borderColor: theme.error,
                  },
                ]}
              >
                <AlertCircle size={16} color={theme.error} />
                <Text style={[styles.bannerText, { color: theme.error }]}>
                  {bannerError}
                </Text>
              </View>
            ) : null}

            {bannerSuccess ? (
              <View
                style={[
                  styles.banner,
                  {
                    backgroundColor: theme.successBg,
                    borderColor: theme.success,
                  },
                ]}
              >
                <Check size={16} color={theme.success} />
                <Text style={[styles.bannerText, { color: theme.success }]}>
                  {bannerSuccess}
                </Text>
              </View>
            ) : null}

            {/* WELCOME BACK (Remembered Session) */}
            {mode === 'welcome_back' && savedSession && (
              <View>
                <Text style={[styles.title, { color: theme.text }]}>
                  Welcome back, {savedSession.name}
                </Text>
                <Text style={[styles.subtitle, { color: theme.muted }]}>
                  Continue to {savedSession.workspace || 'Sutradhaar'}
                </Text>

                <View
                  style={[
                    styles.sessionBox,
                    {
                      backgroundColor: theme.chipBg,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.avatar,
                      { backgroundColor: theme.ctaBg },
                    ]}
                  >
                    <Text
                      style={[styles.avatarText, { color: theme.ctaText }]}
                    >
                      {(savedSession.name || 'S')[0].toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.sessionName, { color: theme.text }]}>
                      {savedSession.name}
                    </Text>
                    <Text style={[styles.sessionEmail, { color: theme.muted }]}>
                      {savedSession.email}
                    </Text>
                  </View>
                  <ShieldCheck size={18} color={theme.success} />
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: theme.ctaBg }]}
                  onPress={handlePasskey}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={theme.ctaText} />
                  ) : (
                    <>
                      <Fingerprint size={18} color={theme.ctaText} />
                      <Text
                        style={[
                          styles.primaryBtnText,
                          { color: theme.ctaText },
                        ]}
                      >
                        Continue with Passkey
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.ghostBtn, { borderColor: theme.border }]}
                  onPress={handleClearSession}
                >
                  <Text style={[styles.ghostBtnText, { color: theme.text }]}>
                    Use another account
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* SIGN IN */}
            {mode === 'signin' && (
              <View>
                <Text style={[styles.title, { color: theme.text }]}>
                  Sign in to Sutradhaar
                </Text>
                <Text style={[styles.subtitle, { color: theme.muted }]}>
                  Access your encrypted workspace across devices.
                </Text>

                {/* Method Toggle: Password vs 6-Digit Code */}
                <View style={styles.methodRow}>
                  <TouchableOpacity
                    onPress={() => {
                      setSignInMethod('password');
                      setBannerError('');
                      setBannerSuccess('');
                    }}
                    style={[
                      styles.methodTab,
                      {
                        borderBottomColor:
                          signInMethod === 'password'
                            ? theme.text
                            : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.methodText,
                        {
                          color:
                            signInMethod === 'password'
                              ? theme.text
                              : theme.muted,
                        },
                      ]}
                    >
                      Password
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setSignInMethod('otp');
                      setBannerError('');
                      setBannerSuccess('');
                    }}
                    style={[
                      styles.methodTab,
                      {
                        borderBottomColor:
                          signInMethod === 'otp' ? theme.text : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.methodText,
                        {
                          color:
                            signInMethod === 'otp' ? theme.text : theme.muted,
                        },
                      ]}
                    >
                      6-Digit Code
                    </Text>
                  </TouchableOpacity>
                </View>

                <FloatingInput
                  label="Email address"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  theme={theme}
                  inputRef={emailRef}
                  returnKeyType="next"
                />

                {emailSuggestion ? (
                  <TouchableOpacity
                    onPress={() => setEmail(emailSuggestion)}
                    style={styles.typoHint}
                  >
                    <Text style={[styles.typoText, { color: theme.muted }]}>
                      Did you mean{' '}
                      <Text
                        style={{
                          color: theme.text,
                          fontWeight: '600',
                          textDecorationLine: 'underline',
                        }}
                      >
                        {emailSuggestion}
                      </Text>
                      ?
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {signInMethod === 'password' ? (
                  <>
                    <FloatingInput
                      label="Password"
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                      theme={theme}
                      returnKeyType="done"
                      onSubmitEditing={handleSignIn}
                      rightElement={
                        <TouchableOpacity
                          onPress={() => setShowPassword((s) => !s)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          {showPassword ? (
                            <EyeOff size={18} color={theme.muted} />
                          ) : (
                            <Eye size={18} color={theme.muted} />
                          )}
                        </TouchableOpacity>
                      }
                    />
                    <TouchableOpacity
                      onPress={() => switchMode('forgot')}
                      style={styles.forgotLink}
                    >
                      <Text
                        style={[styles.forgotText, { color: theme.muted }]}
                      >
                        Forgot password?
                      </Text>
                    </TouchableOpacity>
                  </>
                ) : otpSent ? (
                  <View style={{ marginBottom: 16 }}>
                    <Text style={[styles.otpLabel, { color: theme.muted }]}>
                      Enter 6-digit code
                    </Text>
                    <View style={styles.otpRow}>
                      {otpCode.map((digit, idx) => (
                        <TextInput
                          key={idx}
                          ref={(el) => (otpRefs.current[idx] = el)}
                          value={digit}
                          onChangeText={(v) => handleOtpChange(v, idx)}
                          onKeyPress={(e) => handleOtpKeyPress(e, idx)}
                          keyboardType="number-pad"
                          maxLength={6}
                          style={[
                            styles.otpBox,
                            {
                              backgroundColor: theme.inputBg,
                              borderColor: digit ? theme.text : theme.border,
                              color: theme.text,
                            },
                          ]}
                        />
                      ))}
                    </View>
                    <TouchableOpacity
                      disabled={resendTimer > 0}
                      onPress={() => setResendTimer(30)}
                      style={{ marginTop: 10 }}
                    >
                      <Text
                        style={[styles.forgotText, { color: theme.muted }]}
                      >
                        {resendTimer > 0
                          ? `Resend code in ${resendTimer}s`
                          : 'Resend verification code'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: theme.ctaBg }]}
                  onPress={handleSignIn}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color={theme.ctaText} />
                  ) : (
                    <>
                      <Text
                        style={[
                          styles.primaryBtnText,
                          { color: theme.ctaText },
                        ]}
                      >
                        {signInMethod === 'otp' && !otpSent
                          ? 'Send 6-Digit Code'
                          : 'Sign In'}
                      </Text>
                      <ArrowRight size={17} color={theme.ctaText} />
                    </>
                  )}
                </TouchableOpacity>

                {/* Divider */}
                <View style={styles.dividerRow}>
                  <View
                    style={[
                      styles.dividerLine,
                      { backgroundColor: theme.border },
                    ]}
                  />
                  <Text style={[styles.dividerText, { color: theme.muted }]}>
                    or continue with
                  </Text>
                  <View
                    style={[
                      styles.dividerLine,
                      { backgroundColor: theme.border },
                    ]}
                  />
                </View>

                {/* Passkey */}
                <TouchableOpacity
                  style={[styles.ghostBtn, { borderColor: theme.border }]}
                  onPress={handlePasskey}
                >
                  <Fingerprint size={17} color={theme.text} />
                  <Text style={[styles.ghostBtnText, { color: theme.text }]}>
                    Continue with Passkey
                  </Text>
                </TouchableOpacity>

                {/* Social Row */}
                <View style={styles.socialRow}>
                  {['Google', 'GitHub', 'Apple'].map((provider) => (
                    <TouchableOpacity
                      key={provider}
                      onPress={handlePasskey}
                      style={[
                        styles.socialBtn,
                        {
                          borderColor: theme.border,
                          backgroundColor: theme.bg,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.socialText, { color: theme.text }]}
                      >
                        {provider}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* CREATE ACCOUNT */}
            {mode === 'signup' && (
              <View>
                <Text style={[styles.title, { color: theme.text }]}>
                  Create your account
                </Text>
                <Text style={[styles.subtitle, { color: theme.muted }]}>
                  Start with Sutradhaar Free. Upgrade anytime.
                </Text>

                <FloatingInput
                  label="Full name"
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                  theme={theme}
                  inputRef={nameRef}
                />

                <FloatingInput
                  label="Email address"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  theme={theme}
                />

                {emailSuggestion ? (
                  <TouchableOpacity
                    onPress={() => setEmail(emailSuggestion)}
                    style={styles.typoHint}
                  >
                    <Text style={[styles.typoText, { color: theme.muted }]}>
                      Did you mean{' '}
                      <Text
                        style={{
                          color: theme.text,
                          fontWeight: '600',
                          textDecorationLine: 'underline',
                        }}
                      >
                        {emailSuggestion}
                      </Text>
                      ?
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {/* Optional +91 Phone Toggle */}
                {!showPhoneField ? (
                  <TouchableOpacity
                    onPress={() => setShowPhoneField(true)}
                    style={styles.addPhoneBtn}
                  >
                    <Phone size={14} color={theme.muted} />
                    <Text style={[styles.addPhoneText, { color: theme.muted }]}>
                      Add mobile number (+91, optional)
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <FloatingInput
                    label="Mobile number (optional)"
                    value={phone}
                    onChangeText={(v) => setPhone(v.replace(/[^0-9]/g, ''))}
                    keyboardType="phone-pad"
                    prefix="+91"
                    maxLength={10}
                    theme={theme}
                  />
                )}

                <FloatingInput
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  theme={theme}
                  rightElement={
                    <TouchableOpacity
                      onPress={() => setShowPassword((s) => !s)}
                    >
                      {showPassword ? (
                        <EyeOff size={18} color={theme.muted} />
                      ) : (
                        <Eye size={18} color={theme.muted} />
                      )}
                    </TouchableOpacity>
                  }
                />

                {/* Strength Bar */}
                {password.length > 0 && (
                  <View style={styles.strengthWrap}>
                    <View style={styles.strengthBars}>
                      {[1, 2, 3, 4].map((i) => (
                        <View
                          key={i}
                          style={[
                            styles.strengthSeg,
                            {
                              backgroundColor:
                                i <= strength ? strengthColor : theme.border,
                            },
                          ]}
                        />
                      ))}
                    </View>
                    <Text
                      style={[
                        styles.strengthLabel,
                        { color: strengthColor },
                      ]}
                    >
                      {strengthLabel}
                    </Text>
                  </View>
                )}

                <FloatingInput
                  label="Confirm password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  theme={theme}
                  error={
                    confirmMismatch ? 'Passwords do not match' : undefined
                  }
                  rightElement={
                    <TouchableOpacity
                      onPress={() => setShowConfirmPassword((s) => !s)}
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={18} color={theme.muted} />
                      ) : (
                        <Eye size={18} color={theme.muted} />
                      )}
                    </TouchableOpacity>
                  }
                />

                {passwordsMatch && (
                  <View style={styles.matchRow}>
                    <Check size={14} color={theme.success} />
                    <Text
                      style={[styles.matchText, { color: theme.success }]}
                    >
                      Passwords match
                    </Text>
                  </View>
                )}

                {/* Terms Checkbox */}
                <TouchableOpacity
                  onPress={() => setAcceptedTerms((a) => !a)}
                  style={styles.checkRow}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.checkbox,
                      {
                        borderColor: acceptedTerms
                          ? theme.ctaBg
                          : theme.border,
                        backgroundColor: acceptedTerms
                          ? theme.ctaBg
                          : 'transparent',
                      },
                    ]}
                  >
                    {acceptedTerms && (
                      <Check size={12} color={theme.ctaText} strokeWidth={3} />
                    )}
                  </View>
                  <Text style={[styles.termsText, { color: theme.muted }]}>
                    I agree to the{' '}
                    <Text
                      style={[styles.termsLink, { color: theme.text }]}
                      onPress={() => setLegalModal('terms')}
                    >
                      Terms of Service
                    </Text>{' '}
                    and{' '}
                    <Text
                      style={[styles.termsLink, { color: theme.text }]}
                      onPress={() => setLegalModal('privacy')}
                    >
                      Privacy Policy
                    </Text>
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: theme.ctaBg }]}
                  onPress={handleSignUp}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color={theme.ctaText} />
                  ) : (
                    <>
                      <Text
                        style={[
                          styles.primaryBtnText,
                          { color: theme.ctaText },
                        ]}
                      >
                        Create Account
                      </Text>
                      <ArrowRight size={17} color={theme.ctaText} />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* FORGOT PASSWORD */}
            {mode === 'forgot' && (
              <View>
                <TouchableOpacity
                  onPress={() => switchMode('signin')}
                  style={styles.backBtn}
                >
                  <ArrowLeft size={16} color={theme.muted} />
                  <Text style={[styles.backText, { color: theme.muted }]}>
                    Back to Sign In
                  </Text>
                </TouchableOpacity>
                <Text style={[styles.title, { color: theme.text }]}>
                  Reset your password
                </Text>
                <Text style={[styles.subtitle, { color: theme.muted }]}>
                  We will send a secure recovery link to your email.
                </Text>
                <FloatingInput
                  label="Email address"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  theme={theme}
                />
                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: theme.ctaBg }]}
                  onPress={handleForgot}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={theme.ctaText} />
                  ) : (
                    <Text
                      style={[styles.primaryBtnText, { color: theme.ctaText }]}
                    >
                      Send Reset Link
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* 2FA VERIFICATION */}
            {mode === '2fa' && (
              <View>
                <Text style={[styles.title, { color: theme.text }]}>
                  Two-factor verification
                </Text>
                <Text style={[styles.subtitle, { color: theme.muted }]}>
                  Enter the 6-digit code from your authenticator app.
                </Text>

                <View style={styles.otpRow}>
                  {otpCode.map((digit, idx) => (
                    <TextInput
                      key={idx}
                      ref={(el) => (otpRefs.current[idx] = el)}
                      value={digit}
                      onChangeText={(v) => handleOtpChange(v, idx)}
                      onKeyPress={(e) => handleOtpKeyPress(e, idx)}
                      keyboardType="number-pad"
                      maxLength={6}
                      style={[
                        styles.otpBox,
                        {
                          backgroundColor: theme.inputBg,
                          borderColor: digit ? theme.text : theme.border,
                          color: theme.text,
                        },
                      ]}
                    />
                  ))}
                </View>

                <TouchableOpacity
                  onPress={() => setTrustDevice((t) => !t)}
                  style={[styles.checkRow, { marginTop: 18 }]}
                >
                  <View
                    style={[
                      styles.checkbox,
                      {
                        borderColor: trustDevice ? theme.ctaBg : theme.border,
                        backgroundColor: trustDevice
                          ? theme.ctaBg
                          : 'transparent',
                      },
                    ]}
                  >
                    {trustDevice && (
                      <Check size={12} color={theme.ctaText} strokeWidth={3} />
                    )}
                  </View>
                  <Text style={[styles.termsText, { color: theme.muted }]}>
                    Trust this device for 30 days
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: theme.ctaBg }]}
                  onPress={handleVerify2FA}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={theme.ctaText} />
                  ) : (
                    <Text
                      style={[styles.primaryBtnText, { color: theme.ctaText }]}
                    >
                      Verify & Continue
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* POST-SIGNUP ONBOARDING */}
            {mode === 'onboarding' && (
              <View>
                <Text style={[styles.title, { color: theme.text }]}>
                  Set up your workspace
                </Text>
                <Text style={[styles.subtitle, { color: theme.muted }]}>
                  One quick step before entering Sutradhaar.
                </Text>

                <FloatingInput
                  label="Workspace name"
                  value={workspaceName}
                  onChangeText={setWorkspaceName}
                  autoCapitalize="words"
                  theme={theme}
                />

                <Text style={[styles.otpLabel, { color: theme.muted }]}>
                  Appearance
                </Text>
                <View style={styles.socialRow}>
                  <TouchableOpacity
                    onPress={() => setIsDark(false)}
                    style={[
                      styles.themePick,
                      {
                        borderColor: !isDark ? theme.text : theme.border,
                        backgroundColor: theme.bg,
                      },
                    ]}
                  >
                    <Sun size={16} color={theme.text} />
                    <Text style={[styles.socialText, { color: theme.text }]}>
                      Light
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setIsDark(true)}
                    style={[
                      styles.themePick,
                      {
                        borderColor: isDark ? theme.text : theme.border,
                        backgroundColor: theme.bg,
                      },
                    ]}
                  >
                    <Moon size={16} color={theme.text} />
                    <Text style={[styles.socialText, { color: theme.text }]}>
                      Dark
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: theme.ctaBg, marginTop: 18 },
                  ]}
                  onPress={handleCompleteOnboarding}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={theme.ctaText} />
                  ) : (
                    <Text
                      style={[styles.primaryBtnText, { color: theme.ctaText }]}
                    >
                      Finish Setup
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Footer */}
          <Text style={[styles.footer, { color: theme.muted }]}>
            © {new Date().getFullYear()} Sutradhaar · End-to-end encrypted
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Terms / Privacy Modal */}
      <Modal
        visible={!!legalModal}
        transparent
        animationType="fade"
        onRequestClose={() => setLegalModal(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setLegalModal(null)}
        >
          <Pressable
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {legalModal === 'terms'
                  ? 'Terms of Service'
                  : 'Privacy Policy'}
              </Text>
              <TouchableOpacity onPress={() => setLegalModal(null)}>
                <X size={20} color={theme.muted} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalBody, { color: theme.muted }]}>
              {legalModal === 'terms'
                ? 'By creating a Sutradhaar account, you agree to keep your credentials secure and use the platform responsibly. Your workspace data remains yours.'
                : 'Sutradhaar respects your privacy. Session preferences are stored locally on your device, and we never sell your personal information or email address.'}
            </Text>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                { backgroundColor: theme.ctaBg, marginTop: 18 },
              ]}
              onPress={() => setLegalModal(null)}
            >
              <Text style={[styles.primaryBtnText, { color: theme.ctaText }]}>
                Close
              </Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 20,
  },
  segmentTrack: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    marginBottom: 20,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentText: { fontSize: 13.5, fontWeight: '600' },
  title: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: { fontSize: 13.5, lineHeight: 19, marginBottom: 18 },
  methodRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 16,
  },
  methodTab: { paddingBottom: 8, borderBottomWidth: 2 },
  methodText: { fontSize: 13.5, fontWeight: '600' },
  inputWrap: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
  },
  inputLabel: { fontSize: 11, fontWeight: '600', marginBottom: 2 },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  prefixText: { fontSize: 15, fontWeight: '600', marginRight: 8 },
  textInput: { flex: 1, fontSize: 15, padding: 0, height: 26 },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 5,
  },
  errorText: { fontSize: 12, fontWeight: '500' },
  typoHint: { marginTop: -8, marginBottom: 12, paddingLeft: 2 },
  typoText: { fontSize: 12 },
  forgotLink: { alignSelf: 'flex-end', marginTop: -4, marginBottom: 16 },
  forgotText: { fontSize: 12.5, fontWeight: '500' },
  addPhoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  addPhoneText: { fontSize: 12.5, fontWeight: '500' },
  strengthWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: -6,
    marginBottom: 14,
  },
  strengthBars: { flex: 1, flexDirection: 'row', gap: 5 },
  strengthSeg: { flex: 1, height: 4, borderRadius: 2 },
  strengthLabel: { fontSize: 11.5, fontWeight: '600', minWidth: 42 },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: -8,
    marginBottom: 12,
  },
  matchText: { fontSize: 12, fontWeight: '500' },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 18,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  termsText: { flex: 1, fontSize: 12.5, lineHeight: 18 },
  termsLink: { fontWeight: '600', textDecorationLine: 'underline' },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: { fontSize: 15, fontWeight: '600' },
  ghostBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
  },
  ghostBtnText: { fontSize: 14, fontWeight: '600' },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 18,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 12, fontWeight: '500' },
  socialRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  socialBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themePick: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  socialText: { fontSize: 13.5, fontWeight: '600' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
  },
  bannerText: { flex: 1, fontSize: 12.5, fontWeight: '500' },
  otpLabel: { fontSize: 12.5, fontWeight: '600', marginBottom: 8 },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  otpBox: {
    flex: 1,
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  backText: { fontSize: 13, fontWeight: '500' },
  sessionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 18,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '700' },
  sessionName: { fontSize: 15, fontWeight: '700' },
  sessionEmail: { fontSize: 12.5 },
  footer: { textAlign: 'center', fontSize: 12, marginTop: 22 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '700' },
  modalBody: { fontSize: 14, lineHeight: 20 },
});