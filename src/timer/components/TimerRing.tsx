import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { COLORS, ThemeTokens } from '../utils/theme';
import { formatCountdown, formatEndClock } from '../utils/timeFormat';

interface TimerRingProps {
  remainingMs: number;
  remainingWholeSec: number;
  totalStageMs: number;
  timerRunning: boolean;
  timerDoneAlert: boolean;
  isLowTime: boolean;
  theme: ThemeTokens;
  onPressDigits: () => void;
}

export function TimerRing({
  remainingMs,
  remainingWholeSec,
  totalStageMs,
  timerRunning,
  timerDoneAlert,
  isLowTime,
  theme,
  onPressDigits,
}: TimerRingProps) {
  const ringRadius = 82;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const progressFraction = Math.max(0, Math.min(1, remainingMs / Math.max(1000, totalStageMs)));
  const strokeDashoffset = ringCircumference * (1 - progressFraction);

  const ringStrokeColor = timerDoneAlert
    ? COLORS.rose
    : isLowTime
    ? COLORS.amber
    : COLORS.emerald;

  return (
    <View style={styles.container}>
      <Svg width={200} height={200} viewBox="0 0 200 200" style={styles.svg}>
        <Circle
          cx={100}
          cy={100}
          r={ringRadius}
          fill="none"
          stroke={theme.ringTrack}
          strokeWidth={10}
        />
        <Circle
          cx={100}
          cy={100}
          r={ringRadius}
          fill="none"
          stroke={ringStrokeColor}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={ringCircumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 100 100)"
        />
      </Svg>

      <TouchableOpacity
        activeOpacity={timerRunning ? 1 : 0.7}
        disabled={timerRunning}
        onPress={onPressDigits}
        style={styles.centerOverlay}
      >
        <Text
          style={[
            styles.digits,
            { color: timerDoneAlert ? COLORS.rose : theme.textPrimary },
          ]}
        >
          {formatCountdown(remainingWholeSec)}
        </Text>
        <Text style={[styles.subText, { color: theme.textSub }]}>
          {timerRunning
            ? `Ends at ${formatEndClock(remainingMs)}`
            : timerDoneAlert
            ? 'Time is up!'
            : 'Tap digits to set'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  svg: {
    position: 'absolute',
  },
  centerOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  digits: {
    fontSize: 32,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  subText: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
});
