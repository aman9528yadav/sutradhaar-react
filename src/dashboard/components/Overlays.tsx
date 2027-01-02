import React from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { FONTS, monoText } from '../theme/tokens';
import { AppStore } from '../logic/useAppStore';

const ToastView: React.FC<{ toast: NonNullable<AppStore['toast']> }> = ({ toast }) => {
  const { theme } = useTheme();
  const fadeAnim = React.useMemo(() => new Animated.Value(1), []);
  React.useEffect(() => {
    fadeAnim.setValue(1);
    Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: false }).start();
  }, [fadeAnim, toast]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        { opacity: fadeAnim, backgroundColor: theme.surfaceSubtle, borderColor: theme.border },
      ]}
    >
      <View style={styles.toastRow}>
        <Text style={monoText({ fontSize: 11, color: theme.limeText })}>{toast.icon}</Text>
        <Text style={[styles.toastMsg, { color: theme.text }]}>{toast.msg}</Text>
      </View>
    </Animated.View>
  );
};

export const DynamicToast: React.FC<{ store: AppStore }> = ({ store }) => {
  if (!store.toast) return null;
  return <ToastView toast={store.toast} />;
};

function formatNotifTime(ts?: number) {
  if (!ts) return '';
  const d = new Date(ts);
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? time
    : `${d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} ${time}`;
}

export const NotificationsSheet: React.FC<{ store: AppStore }> = ({ store }) => {
  const { theme } = useTheme();
  if (!store.showNotifications) return null;

  const notifs = store.notificationsList;
  const tagColors: Record<string, { bg: string; text: string }> = {
    WARRANTY: { bg: theme.amberBg, text: theme.amberText },
    PANCHANG: { bg: theme.skyBg, text: theme.skyText },
    FINANCE: { bg: theme.limeBg, text: theme.limeText },
    MANDI: { bg: theme.emeraldText, text: '#FFFFFF' },
    TIMER: { bg: theme.roseBg, text: theme.roseText },
  };

  return (
    <View style={styles.sheetBackdrop}>
      <Pressable style={styles.sheetClose} onPress={() => store.setShowNotifications(false)} />
      <View style={[styles.sheet, { backgroundColor: theme.screenBg, borderColor: theme.border }]}>
        <View style={styles.sheetHeader}>
          <Text style={[styles.sheetTitle, { color: theme.text }]}>Notifications ({notifs.length})</Text>
          <Pressable onPress={() => store.setShowNotifications(false)}>
            <Text style={monoText({ fontSize: 10, color: theme.textMuted })}>Close</Text>
          </Pressable>
        </View>
        {notifs.length === 0 ? (
          <Text style={monoText({ fontSize: 11, color: theme.textMuted })}>No notifications right now.</Text>
        ) : (
          notifs.map((n: { id: string; tag: string; title: string; desc: string; createdAt?: number }) => {
            const colors = tagColors[n.tag] || { bg: theme.surfaceSubtle, text: theme.text };
            const timeText = formatNotifTime(n.createdAt);
            return (
              <Pressable key={n.id} onPress={() => store.dismissNotification(n.id)} style={[styles.notifRow, { borderBottomColor: theme.border }]}>
                <View style={[styles.notifTag, { backgroundColor: colors.bg }]}>
                  <Text style={monoText({ fontSize: 8, color: colors.text })}>{n.tag}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.notifTitleRow}>
                    <Text style={[styles.notifTitle, { color: theme.text, flex: 1 }]}>{n.title}</Text>
                    {!!timeText && (
                      <Text style={monoText({ fontSize: 9, color: theme.textMuted })}>{timeText}</Text>
                    )}
                  </View>
                  <Text style={monoText({ fontSize: 9, color: theme.textMuted })}>{n.desc}</Text>
                </View>
              </Pressable>
            );
          })
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 100,
  },
  toastRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toastMsg: { fontFamily: FONTS.sansBold, fontSize: 11 },
  sheetBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
    zIndex: 200,
  },
  sheetClose: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  sheet: { padding: 16, gap: 10, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  sheetTitle: { fontFamily: FONTS.sansExtraBold, fontSize: 16 },
  notifRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1 },
  notifTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  notifTitle: { fontFamily: FONTS.sansBold, fontSize: 12 },
  notifTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
