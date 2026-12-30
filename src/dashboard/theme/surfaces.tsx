import React, { useEffect } from 'react';
import {
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Polygon } from 'react-native-svg';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from './ThemeContext';
import { CARD_SHADOW, LIME_BUTTON_GRADIENT, RADII } from './tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface BentoCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  radius?: number;
  onPress?: () => void;
}

export const BentoCard: React.FC<BentoCardProps> = ({
  children,
  style,
  contentStyle,
  radius = RADII.card,
  onPress,
}) => {
  const { theme, isDark } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const body = (
    <LinearGradient
      colors={theme.cardGradient}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[
        styles.bentoBase,
        CARD_SHADOW(isDark),
        { borderRadius: radius, borderColor: theme.cardBorder },
        contentStyle,
      ]}
    >
      {children}
    </LinearGradient>
  );

  if (!onPress) {
    return <View style={style}>{body}</View>;
  }

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.97, { damping: 16, stiffness: 280 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 14, stiffness: 240 });
        }}
      >
        {body}
      </Pressable>
    </Animated.View>
  );
};

export const HeroSurface: React.FC<{
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}> = ({ children, style }) => {
  const { theme, isDark } = useTheme();
  return (
    <LinearGradient
      colors={theme.heroGradient}
      start={{ x: 0.08, y: 0.05 }}
      end={{ x: 0.92, y: 0.95 }}
      style={[
        styles.heroBase,
        CARD_SHADOW(isDark),
        { borderColor: theme.heroBorder },
        style,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[
          isDark ? 'rgba(163, 230, 53, 0.16)' : 'rgba(163, 230, 53, 0.24)',
          'transparent',
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 0.7 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[
          isDark ? 'rgba(56, 189, 248, 0.20)' : 'rgba(56, 189, 248, 0.22)',
          'transparent',
        ]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.3, y: 0.75 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </LinearGradient>
  );
};

interface LimeButton3DProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  radius?: number;
}

export const LimeButton3D: React.FC<LimeButton3DProps> = ({
  children,
  style,
  contentStyle,
  radius = 12,
  onPressIn,
  onPressOut,
  ...rest
}) => {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        onPressIn={(e) => {
          scale.value = withSpring(0.94, { damping: 15, stiffness: 300 });
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          scale.value = withSpring(1, { damping: 12, stiffness: 250 });
          onPressOut?.(e);
        }}
        {...rest}
      >
        <LinearGradient
          colors={LIME_BUTTON_GRADIENT}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.limeBtn, { borderRadius: radius }, contentStyle]}
        >
          {children}
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
};

export const SquircleIcon: React.FC<{
  colors: readonly [string, string, ...string[]];
  size?: number;
  radius?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}> = ({ colors, size = 44, radius = 16, children, style }) => (
  <LinearGradient
    colors={colors}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={[styles.squircle, { width: size, height: size, borderRadius: radius }, style]}
  >
    {children}
  </LinearGradient>
);

export const SutradhaarEmblem: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <LinearGradient
    colors={['#A3E635', '#22D3EE', '#6366F1']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={{
      width: size,
      height: size,
      borderRadius: 14,
      padding: 1.5,
      shadowColor: '#84CC16',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 4,
    }}
  >
    <View style={styles.emblemInner}>
      <Svg viewBox="0 0 36 36" width={20} height={20}>
        <Polygon
          points="18,4 30,11 30,25 18,32 6,25 6,11"
          fill="none"
          stroke="#A3E635"
          strokeWidth={1.6}
        />
        <Polygon points="18,8 26,13 18,18 10,13" fill="#A3E635" />
        <Polygon points="10,13 18,18 18,28 10,23" fill="#38BDF8" opacity={0.85} />
        <Polygon points="26,13 18,18 18,28 26,23" fill="#818CF8" opacity={0.9} />
      </Svg>
    </View>
  </LinearGradient>
);

export const MiniRing: React.FC<{
  done: boolean;
  color: string;
  emoji: string;
}> = ({ done, color, emoji }) => {
  const { theme } = useTheme();
  const r = 15;
  const c = 2 * Math.PI * r;
  const progress = useSharedValue(done ? 0 : c * 0.68);

  useEffect(() => {
    progress.value = withTiming(done ? 0 : c * 0.68, { duration: 420 });
  }, [done, c, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: progress.value,
  }));

  return (
    <View style={styles.ringWrap}>
      <Svg width={36} height={36} viewBox="0 0 38 38" style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle
          cx={19}
          cy={19}
          r={r}
          fill="transparent"
          stroke={theme.ringTrack}
          strokeWidth={3.2}
        />
        <AnimatedCircle
          cx={19}
          cy={19}
          r={r}
          fill="transparent"
          stroke={done ? '#A3E635' : color}
          strokeWidth={3.4}
          strokeLinecap="round"
          strokeDasharray={c}
          animatedProps={animatedProps}
        />
      </Svg>
      <Text style={styles.ringEmoji}>{done ? '✅' : emoji}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  bentoBase: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroBase: {
    borderRadius: RADII.hero,
    borderWidth: 1.5,
    padding: 16,
    overflow: 'hidden',
  },
  limeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#84CC16',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 6,
  },
  squircle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  emblemInner: {
    flex: 1,
    borderRadius: 12.5,
    backgroundColor: '#090B10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringWrap: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringEmoji: {
    position: 'absolute',
    fontSize: 12,
  },
});
