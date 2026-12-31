import React, { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Plug, X } from 'lucide-react-native';
import { router } from 'expo-router';
import { useTheme } from '../theme/ThemeContext';
import { FONTS, TOOL_GRADIENTS, monoText } from '../theme/tokens';
import { SquircleIcon } from '../theme/surfaces';
import { ToolItem } from '../logic/toolsData';
import { CalculatorScreen } from '../../calculator/CalculatorScreen';

export interface ToolScreenProps {
  theme: 'dark' | 'light';
  onClose: () => void;
  onBack?: () => void;
}

const CalculatorTool: React.FC<ToolScreenProps> = ({ onClose }) => {
  const { isDark } = useTheme();

  return (
    <CalculatorScreen
      onBack={onClose}
      isDarkTheme={isDark}
    />
  );
};

const TimerTool: React.FC<ToolScreenProps> = ({ onClose }) => {
  useEffect(() => {
    onClose();
    router.push('/timer');
  }, [onClose]);
  return null;
};

const StopwatchTool: React.FC<ToolScreenProps> = ({ onClose }) => {
  useEffect(() => {
    onClose();
    router.push('/stopwatch');
  }, [onClose]);
  return null;
};

const TOOL_COMPONENTS: Partial<Record<string, React.ComponentType<ToolScreenProps>>> = {
  calculator: CalculatorTool,
  timer: TimerTool,
  stopwatch: StopwatchTool,
};

interface ToolMountSheetProps {
  tool: ToolItem | null;
  onClose: () => void;
}

export const ToolMountSheet: React.FC<ToolMountSheetProps> = ({ tool, onClose }) => {
  const { theme, isDark } = useTheme();

  useEffect(() => {
    if (!tool) return;
    if (tool.id === 'timer') {
      onClose();
      router.push('/timer');
    } else if (tool.id === 'stopwatch') {
      onClose();
      router.push('/stopwatch');
    } else if (tool.id === 'budget') {
      onClose();
      router.push('/budget');
    } else if (tool.id === 'habit') {
      onClose();
      router.push('/habit');
    } else if (tool.id === 'notes') {
      onClose();
      router.push('/notes');
    }
  }, [tool, onClose]);

  if (!tool) return null;
  if (tool.id === 'timer' || tool.id === 'stopwatch' || tool.id === 'budget' || tool.id === 'habit' || tool.id === 'notes') return null;

  const Icon = tool.icon;
  const RegisteredTool = TOOL_COMPONENTS[tool.id];

  // Full-screen modal for calculator or any registered tool (opens instantly in full screen)
  if (RegisteredTool) {
    if (tool.id === 'calculator') {
      return <RegisteredTool theme={isDark ? 'dark' : 'light'} onClose={onClose} />;
    }
    return (
      <Modal visible animationType="slide" onRequestClose={onClose}>
        <RegisteredTool theme={isDark ? 'dark' : 'light'} onClose={onClose} />
      </Modal>
    );
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={[
          styles.fullScreenContainer,
          {
            backgroundColor: isDark ? '#090B10' : '#F8FAFC',
          },
        ]}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: theme.surfaceSubtle, borderColor: theme.borderStrong, borderWidth: 1 }]}
          >
            <X size={20} color={theme.text} />
          </Pressable>
        </View>

        <View style={styles.placeholder}>
          <SquircleIcon colors={TOOL_GRADIENTS[tool.id] || ['#10B981', '#059669']} size={80} radius={26}>
            <Icon size={38} color="#FFFFFF" />
          </SquircleIcon>

          <View
            style={[
              styles.catPill,
              { backgroundColor: theme.limeBg, borderColor: theme.limeBorder },
            ]}
          >
            <Text style={monoText({ fontSize: 11, color: theme.limeText })}>
              {tool.category.toUpperCase()}
            </Text>
          </View>

          <Text style={[styles.toolTitle, { color: theme.text }]}>{tool.name}</Text>

          <View
            style={[
              styles.slotBox,
              {
                backgroundColor: theme.surfaceSubtle,
                borderColor: isDark ? 'rgba(163,230,53,0.35)' : theme.borderStrong,
              },
            ]}
          >
            <View style={styles.slotHeader}>
              <Plug size={16} color={theme.limeText} />
              <Text style={monoText({ fontSize: 11, color: theme.limeText })}>
                FULL-SCREEN TOOL MOUNT SLOT
              </Text>
            </View>
            <Text style={monoText({ fontSize: 13, color: theme.text })}>
              {`<${tool.component} theme="${isDark ? 'dark' : 'light'}" />`}
            </Text>
            <Text style={[styles.slotHint, { color: theme.textMuted }]}>
              Register your native{' '}
              <Text style={{ fontFamily: FONTS.sansBold, color: theme.skyText }}>
                {tool.name}
              </Text>{' '}
              screen inside <Text style={monoText({ fontSize: 11 })}>TOOL_COMPONENTS</Text> in{' '}
              <Text style={monoText({ fontSize: 11 })}>src/dashboard/tools/toolRouter.tsx</Text>.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fullScreenContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 34,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 20,
  },
  closeBtn: {
    padding: 8,
    borderRadius: 14,
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 16,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  toolTitle: {
    fontFamily: FONTS.sansExtraBold,
    fontSize: 26,
    textAlign: 'center',
  },
  slotBox: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 18,
    gap: 8,
    marginTop: 8,
  },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  slotHint: {
    fontSize: 12,
    lineHeight: 18,
  },
});
