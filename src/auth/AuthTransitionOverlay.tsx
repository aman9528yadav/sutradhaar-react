import React, { useEffect } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { CheckCircle2, LogOut, Sparkles } from 'lucide-react-native';
import { useTheme } from '../dashboard/theme/ThemeContext';
import { FONTS, monoText } from '../dashboard/theme/tokens';

export type AuthTransitionKind = 'login' | 'signup' | 'logout';

export function AuthTransitionOverlay({
  kind,
  name,
  onDone,
}: {
  kind: AuthTransitionKind;
  name?: string;
  onDone: () => void;
}) {
  const { theme, isDark } = useTheme();
  const iconScale = useSharedValue(0.4);
  const ringScale = useSharedValue(0.8);
  const ringOpacity = useSharedValue(0.75);
  const textTranslateY = useSharedValue(16);
  const textOpacity = useSharedValue(0);

  useEffect(() => {
    iconScale.value = withSpring(1, { damping: 12, stiffness: 180 });
    ringScale.value = withRepeat(
      withSequence(
        withTiming(1.45, { duration: 900, easing: Easing.out(Easing.ease) }),
        withTiming(0.8, { duration: 0 })
      ),
      -1,
      false
    );
    ringOpacity.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 900, easing: Easing.out(Easing.ease) }),
        withTiming(0.65, { duration: 0 })
      ),
      -1,
      false
    );
    textTranslateY.value = withDelay(
      140,
      withSpring(0, { damping: 16, stiffness: 160 })
    );
    textOpacity.value = withDelay(140, withTiming(1, { duration: 350 }));

    const timer = setTimeout(onDone, 1450);
    return () => clearTimeout(timer);
  }, [iconScale, ringScale, ringOpacity, textTranslateY, textOpacity, onDone]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }));

  const textStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: textTranslateY.value }],
    opacity: textOpacity.value,
  }));

  const isLogout = kind === 'logout';
  const isSignup = kind === 'signup';
  const accentColors: readonly [string, string] = isLogout
    ? ['#FB7185', '#E11D48']
    : isSignup
      ? ['#A3E635', '#22D3EE']
      : ['#22C55E', '#10B981'];

  const firstName = name ? name.split(' ')[0] : '';
  const eyebrow = isLogout
    ? 'SESSION ENDED'
    : isSignup
      ? 'ACCOUNT CREATED'
      : 'SIGNED IN';
  const title = isLogout
    ? 'See you soon!'
    : isSignup
      ? firstName
        ? `Welcome, ${firstName}!`
        : 'Welcome to Sutradhaar!'
      : firstName
        ? `Welcome back, ${firstName}`
        : 'Welcome back!';
  const subtitle = isLogout
    ? 'Your local session has been cleared safely.'
    : isSignup
      ? 'Your personal workspace is ready.'
      : 'Opening your profile & workspace...';

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <Animated.View
        entering={FadeIn.duration(220)}
        exiting={FadeOut.duration(260)}
        style={[
          styles.overlay,
          { backgroundColor: isDark ? 'rgba(9, 11, 16, 0.96)' : 'rgba(248, 250, 252, 0.97)' },
        ]}
      >
        <View style={styles.center}>
          <View style={styles.iconWrap}>
            <Animated.View
              style={[
                styles.pulseRing,
                { borderColor: accentColors[0] },
                ringStyle,
              ]}
            />
            <Animated.View style={iconStyle}>
              <LinearGradient
                colors={accentColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.iconCircle}
              >
                {isLogout ? (
                  <LogOut size={32} color="#FFFFFF" strokeWidth={2.2} />
                ) : isSignup ? (
                  <Sparkles size={32} color="#090B10" strokeWidth={2.2} />
                ) : (
                  <CheckCircle2 size={34} color="#FFFFFF" strokeWidth={2.3} />
                )}
              </LinearGradient>
            </Animated.View>
          </View>

          <Animated.View style={[styles.textBlock, textStyle]}>
            <Text
              style={monoText({
                fontSize: 10,
                letterSpacing: 1.4,
                color: isLogout ? theme.roseText : theme.limeText,
              })}
            >
              {eyebrow}
            </Text>
            <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              {subtitle}
            </Text>
          </Animated.View>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  center: {
    alignItems: 'center',
    gap: 24,
  },
  iconWrap: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2.5,
  },
  iconCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 8,
  },
  textBlock: {
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: FONTS.sansExtraBold,
    fontSize: 24,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    textAlign: 'center',
  },
});
