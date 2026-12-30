import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Plug, X } from 'lucide-react-native';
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

const TOOL_COMPONENTS: Partial<Record<string, React.ComponentType<ToolScreenProps>>> = {
  calculator: CalculatorTool,
};

interface ToolMountSheetProps {
  tool: ToolItem | null;
  onClose: () => void;
}

export const ToolMountSheet: React.FC<ToolMountSheetProps> = ({ tool, onClose }) => {
  const { theme, isDark } = useTheme();

  if (!tool) return null;

  const Icon = tool.icon;
  const RegisteredTool = TOOL_COMPONENTS[tool.id];

  // Full-screen modal for calculator (bypasses bottom sheet wrapper)
  if (tool.id === 'calculator' && RegisteredTool) {
    return <RegisteredTool theme={isDark ? 'dark' : 'light'} onClose={onClose} />;
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: isDark ? '#101420' : '#FFFFFF',
              borderTopColor: theme.borderStrong,
            },
          ]}
        >
          <View style={styles.handleRow}>
            <View style={styles.handle} />
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.surfaceSubtle }]}
            >
              <X size={16} color={theme.text} />
            </Pressable>
          </View>

          {RegisteredTool ? (
            <RegisteredTool theme={isDark ? 'dark' : 'light'} onClose={onClose} onBack={onClose} />
          ) : (
            <View style={styles.placeholder}>
              <SquircleIcon colors={TOOL_GRADIENTS[tool.id]} size={64} radius={22}>
                <Icon size={30} color="#FFFFFF" />
              </SquircleIcon>

              <View
                style={[
                  styles.catPill,
                  { backgroundColor: theme.limeBg, borderColor: theme.limeBorder },
                ]}
              >
                <Text style={monoText({ fontSize: 10, color: theme.limeText })}>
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
                  <Plug size={14} color={theme.limeText} />
                  <Text style={monoText({ fontSize: 10.5, color: theme.limeText })}>
                    TOOL COMPONENT MOUNT SLOT
                  </Text>
                </View>
                <Text style={monoText({ fontSize: 12, color: theme.text })}>
                  {`<${tool.component} theme="${isDark ? 'dark' : 'light'}" />`}
                </Text>
                <Text style={[styles.slotHint, { color: theme.textMuted }]}>
                  Register your native{' '}
                  <Text style={{ fontFamily: FONTS.sansBold, color: theme.skyText }}>
                    {tool.name}
                  </Text>{' '}
                  screen inside <Text style={monoText({ fontSize: 11 })}>TOOL_COMPONENTS</Text> in{' '}
                  <Text style={monoText({ fontSize: 11 })}>src/tools/toolRouter.tsx</Text>.
                </Text>
              </View>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
    minHeight: 320,
  },
  handleRow: { alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  handle: { width: 40, height: 5, borderRadius: 999, backgroundColor: 'rgba(148,163,184,0.4)' },
  closeBtn: { position: 'absolute', right: 0, padding: 6, borderRadius: 10 },
  placeholder: { alignItems: 'center', paddingVertical: 14, gap: 12 },
  catPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  toolTitle: { fontFamily: FONTS.sansExtraBold, fontSize: 20 },
  slotBox: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 14,
    gap: 6,
    marginTop: 4,
  },
  slotHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  slotHint: { fontSize: 11, lineHeight: 16 },
});
