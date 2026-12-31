import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import {
  AlertCircle,
  CalendarDays,
  Check,
  ChevronLeft,
  Contact,
  Copy,
  IndianRupee,
  Link,
  MapPin,
  MessageSquare,
  Palette,
  QrCode,
  Share2,
  Type,
  Wifi,
} from 'lucide-react-native';
import { useTheme } from '../dashboard/theme/ThemeContext';
import { useHistoryStore } from '../history/HistoryStore';
import { useRestoreHistoryItem } from '../history/restore';
import { QrSvgView } from './qr-svg-view';
import {
  buildChatPayload,
  buildEventPayload,
  buildGeoPayload,
  buildUpiPayload,
  buildUrlPayload,
  buildVCardPayload,
  buildWifiPayload,
  decodeQrPayload,
  getContrastRatio,
} from './qr';
import { copyQrText, shareQrPng } from './qr-png-handler';
import type { ViewShotRef } from 'react-native-view-shot';

type QrType = 'upi' | 'wifi' | 'url' | 'vcard' | 'event' | 'geo' | 'chat' | 'text';
type QrShape = 'square' | 'rounded' | 'dots';

interface Palette {
  outer: string;
  headerBg: string;
  card: string;
  cardBorder: string;
  text: string;
  muted: string;
  subtle: string;
  input: string;
  inputBorder: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  chip: string;
  chipBorder: string;
  success: string;
  warning: string;
  previewBg: string;
}

const DARK_PAL: Palette = {
  outer: '#040508',
  headerBg: '#0E1119',
  card: '#111624',
  cardBorder: 'rgba(255,255,255,0.09)',
  text: '#F1F5F9',
  muted: '#94A3B8',
  subtle: '#64748B',
  input: '#0A0E18',
  inputBorder: 'rgba(255,255,255,0.10)',
  accent: '#A78BFA',
  accentSoft: 'rgba(167,139,250,0.16)',
  accentBorder: 'rgba(167,139,250,0.38)',
  chip: 'rgba(255,255,255,0.05)',
  chipBorder: 'rgba(255,255,255,0.10)',
  success: '#34D399',
  warning: '#FBBF24',
  previewBg: '#0B0F1A',
};

const LIGHT_PAL: Palette = {
  outer: '#E2E8F0',
  headerBg: '#FFFFFF',
  card: '#FFFFFF',
  cardBorder: '#E2E8F0',
  text: '#0F172A',
  muted: '#475569',
  subtle: '#64748B',
  input: '#F8FAFC',
  inputBorder: '#CBD5E1',
  accent: '#7C3AED',
  accentSoft: '#F3E8FF',
  accentBorder: '#DDD6FE',
  chip: '#F8FAFC',
  chipBorder: '#E2E8F0',
  success: '#047857',
  warning: '#B45309',
  previewBg: '#EEF2FF',
};

const TYPE_CONFIG: { id: QrType; label: string; icon: typeof QrCode }[] = [
  { id: 'upi', label: 'UPI', icon: IndianRupee },
  { id: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { id: 'url', label: 'Link', icon: Link },
  { id: 'vcard', label: 'Contact', icon: Contact },
  { id: 'event', label: 'Event', icon: CalendarDays },
  { id: 'geo', label: 'Location', icon: MapPin },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'text', label: 'Text', icon: Type },
];

const FG_COLORS = ['#0F172A', '#4C1D95', '#064E3B', '#7F1D1D', '#1E3A8A'];
const BG_COLORS = ['#FFFFFF', '#F8FAFC', '#FEF3C7', '#ECFDF5', '#EEF2FF'];

const INITIAL_FORM: Record<string, string> = {
  upiVpa: 'amanyadav@okaxis',
  upiName: 'Sutradhaar',
  upiAmount: '',
  upiNote: '',
  wifiSsid: '',
  wifiPassword: '',
  url: '',
  vcardFullName: '',
  vcardPhone: '',
  vcardEmail: '',
  vcardOrg: '',
  eventTitle: '',
  eventStart: '',
  eventEnd: '',
  eventLocation: '',
  eventDescription: '',
  geoLat: '',
  geoLng: '',
  geoLabel: '',
  chatPhone: '',
  chatMessage: '',
  text: '',
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  pal,
  keyboardType,
  multiline,
  secureTextEntry,
  hint,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  pal: Palette;
  keyboardType?: TextInputProps['keyboardType'];
  multiline?: boolean;
  secureTextEntry?: boolean;
  hint?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: pal.muted }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={pal.subtle}
        keyboardType={keyboardType}
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        autoCapitalize="none"
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          { backgroundColor: pal.input, borderColor: pal.inputBorder, color: pal.text },
        ]}
      />
      {!!hint && <Text style={[styles.hint, { color: pal.subtle }]}>{hint}</Text>}
    </View>
  );
}

function Chip({
  label,
  active,
  onPress,
  pal,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  pal: Palette;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? pal.accentSoft : pal.chip,
          borderColor: active ? pal.accentBorder : pal.chipBorder,
        },
      ]}
    >
      <Text style={[styles.chipText, { color: active ? pal.accent : pal.muted }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function QrHubTool({ onBack }: { onBack?: () => void }) {
  const { isDark } = useTheme();
  const { addHistoryItem } = useHistoryStore();
  const { restoreItem, clearRestore } = useRestoreHistoryItem();
  const pal = isDark ? DARK_PAL : LIGHT_PAL;
  const { width } = useWindowDimensions();
  const previewSize = Math.min(Math.max(width - 132, 176), 248);

  const [type, setType] = useState<QrType>('upi');
  const [form, setForm] = useState<Record<string, string>>(INITIAL_FORM);
  const [wifiSecurity, setWifiSecurity] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);
  const [chatChannel, setChatChannel] = useState<'whatsapp' | 'sms'>('whatsapp');
  const [shape, setShape] = useState<QrShape>('rounded');
  const [fgColor, setFgColor] = useState(FG_COLORS[0]);
  const [bgColor, setBgColor] = useState(BG_COLORS[0]);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const qrRef = useRef<ViewShotRef | null>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const showFeedback = (message: string) => {
    setFeedback(message);
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    feedbackTimer.current = setTimeout(() => setFeedback(''), 2600);
  };

  useEffect(
    () => () => {
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    },
    []
  );

  useEffect(() => {
    if (!restoreItem) return;
    const st = restoreItem.toolState && typeof restoreItem.toolState === 'object' ? restoreItem.toolState : {};
    const restoredType: QrType =
      typeof st.type === 'string' && TYPE_CONFIG.some((item) => item.id === st.type)
        ? (st.type as QrType)
        : 'text';
    const restoredForm: Record<string, string> = { ...INITIAL_FORM };
    if (st.form && typeof st.form === 'object') {
      Object.entries(st.form as Record<string, unknown>).forEach(([key, value]) => {
        if (key in restoredForm && typeof value === 'string') restoredForm[key] = value;
      });
    } else if (restoreItem.payload) {
      restoredForm.text = restoreItem.payload;
    }
    setType(restoredType);
    setForm(restoredForm);
    if (st.wifiSecurity === 'WPA' || st.wifiSecurity === 'WEP' || st.wifiSecurity === 'nopass') {
      setWifiSecurity(st.wifiSecurity);
    }
    if (typeof st.wifiHidden === 'boolean') setWifiHidden(st.wifiHidden);
    if (st.chatChannel === 'whatsapp' || st.chatChannel === 'sms') setChatChannel(st.chatChannel);
    if (st.shape === 'square' || st.shape === 'rounded' || st.shape === 'dots') setShape(st.shape);
    if (typeof st.fgColor === 'string') setFgColor(st.fgColor);
    if (typeof st.bgColor === 'string') setBgColor(st.bgColor);
    clearRestore();
    showFeedback('Loaded QR from history');
  }, [restoreItem, clearRestore]);

  const payload = useMemo(() => {
    switch (type) {
      case 'upi':
        return form.upiVpa.trim()
          ? buildUpiPayload({
              vpa: form.upiVpa,
              name: form.upiName,
              amount: form.upiAmount,
              note: form.upiNote,
            })
          : '';
      case 'wifi':
        return form.wifiSsid.trim()
          ? buildWifiPayload({
              ssid: form.wifiSsid,
              password: form.wifiPassword,
              security: wifiSecurity,
              hidden: wifiHidden,
            })
          : '';
      case 'url':
        return buildUrlPayload(form.url);
      case 'vcard':
        return form.vcardFullName.trim()
          ? buildVCardPayload({
              fullName: form.vcardFullName,
              phone: form.vcardPhone,
              email: form.vcardEmail,
              orgTitle: form.vcardOrg,
            })
          : '';
      case 'event':
        return form.eventTitle.trim()
          ? buildEventPayload({
              title: form.eventTitle,
              startAt: form.eventStart,
              endAt: form.eventEnd,
              location: form.eventLocation,
              description: form.eventDescription,
            })
          : '';
      case 'geo':
        return form.geoLat.trim() || form.geoLng.trim()
          ? buildGeoPayload({ lat: form.geoLat, lng: form.geoLng, label: form.geoLabel })
          : '';
      case 'chat':
        return buildChatPayload({
          channel: chatChannel,
          phone: form.chatPhone,
          message: form.chatMessage,
        });
      case 'text':
      default:
        return form.text.trim();
    }
  }, [type, form, wifiSecurity, wifiHidden, chatChannel]);

  const badge =
    type === 'upi'
      ? 'upi'
      : type === 'wifi'
      ? 'wifi'
      : type === 'event'
      ? 'event'
      : type === 'geo'
      ? 'geo'
      : type === 'chat'
      ? 'chat'
      : type === 'vcard'
      ? 'custom'
      : 'none';

  const customBadgeText = type === 'vcard' ? form.vcardFullName || 'ID' : 'QR';
  const decoded = useMemo(() => (payload ? decodeQrPayload(payload) : null), [payload]);
  const contrast = useMemo(() => getContrastRatio(fgColor, bgColor), [fgColor, bgColor]);
  const lowContrast = contrast < 3;

  const qrTypeLabel =
    type === 'url'
      ? 'URL'
      : type === 'wifi'
      ? 'Wi-Fi'
      : type === 'vcard'
      ? 'Contact'
      : type === 'upi'
      ? 'UPI'
      : type === 'event'
      ? 'Event'
      : type === 'geo'
      ? 'Location'
      : type === 'chat'
      ? 'Chat'
      : 'Text';

  const qrTitle = (() => {
    switch (type) {
      case 'upi':
        return form.upiName.trim() || form.upiVpa.trim() || 'UPI Payment';
      case 'wifi':
        return form.wifiSsid.trim() || 'Wi-Fi Network';
      case 'url':
        return form.url.trim() || 'Website Link';
      case 'vcard':
        return form.vcardFullName.trim() || 'Contact Card';
      case 'event':
        return form.eventTitle.trim() || 'Calendar Event';
      case 'geo':
        return form.geoLabel.trim() || `${form.geoLat || '0'}, ${form.geoLng || '0'}`;
      case 'chat':
        return form.chatPhone.trim() || (chatChannel === 'sms' ? 'SMS Chat' : 'WhatsApp Chat');
      default:
        return form.text.trim().slice(0, 40) || 'Text QR';
    }
  })();

  const recordQrHistory = (action: string) => {
    if (!payload) return;
    addHistoryItem({
      type: 'qrcode',
      title: qrTitle,
      qrType: qrTypeLabel,
      action,
      payload,
      displayValue: payload.length > 64 ? `${payload.slice(0, 61)}...` : payload,
      toolState: {
        type,
        form,
        wifiSecurity,
        wifiHidden,
        chatChannel,
        shape,
        fgColor,
        bgColor,
      },
    });
  };

  const handleCopy = async () => {
    if (!payload) return;
    const ok = await copyQrText(payload);
    recordQrHistory(ok ? 'Copied payload' : 'Created QR');
    showFeedback(ok ? 'Payload copied to clipboard' : 'Could not copy payload');
  };

  const handleShare = async () => {
    if (!payload || busy) return;
    setBusy(true);
    const result = await shareQrPng(qrRef, 'Share QR code');
    setBusy(false);
    if (result === 'shared') {
      recordQrHistory('Shared PNG');
      showFeedback('QR PNG shared');
    } else if (result === 'unavailable') {
      showFeedback('Sharing is not available on this device');
    } else {
      showFeedback('Could not export QR image');
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safe, { backgroundColor: pal.outer }]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={[
            styles.header,
            { backgroundColor: pal.headerBg, borderBottomColor: pal.cardBorder },
          ]}
        >
          <TouchableOpacity
            onPress={onBack ?? (() => router.back())}
            style={[styles.backBtn, { backgroundColor: pal.chip, borderColor: pal.chipBorder }]}
          >
            <ChevronLeft size={20} color={pal.text} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={[styles.headerTitle, { color: pal.text }]}>QR Hub</Text>
            <Text style={[styles.headerSub, { color: pal.muted }]}>
              Create, style and share QR codes
            </Text>
          </View>
          <View style={[styles.headerIcon, { backgroundColor: pal.accentSoft }]}>
            <QrCode size={18} color={pal.accent} />
          </View>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.card,
              styles.previewCard,
              { backgroundColor: pal.card, borderColor: pal.cardBorder },
            ]}
          >
            <View style={[styles.previewFrame, { backgroundColor: pal.previewBg }]}>
              {payload ? (
                <QrSvgView
                  ref={qrRef}
                  payload={payload}
                  fgColor={fgColor}
                  bgColor={bgColor}
                  ecLevel="M"
                  shape={shape}
                  badge={badge}
                  customBadgeText={customBadgeText}
                  sizePx={previewSize}
                />
              ) : (
                <View style={[styles.previewEmpty, { width: previewSize, height: previewSize }]}>
                  <QrCode size={42} color={pal.subtle} />
                  <Text style={[styles.previewEmptyText, { color: pal.muted }]}>
                    Fill the details below to generate a QR code
                  </Text>
                </View>
              )}
            </View>

            <Text style={[styles.previewType, { color: pal.accent }]}>
              {decoded?.categoryLabel || 'Ready when you are'}
            </Text>

            {lowContrast && payload ? (
              <View style={styles.warnRow}>
                <AlertCircle size={13} color={pal.warning} />
                <Text style={[styles.warnText, { color: pal.warning }]}>
                  Low contrast colors may be hard to scan
                </Text>
              </View>
            ) : null}

            <View style={styles.actionRow}>
              <TouchableOpacity
                onPress={handleCopy}
                disabled={!payload}
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: pal.chip,
                    borderColor: pal.chipBorder,
                    opacity: payload ? 1 : 0.45,
                  },
                ]}
              >
                <Copy size={15} color={pal.text} />
                <Text style={[styles.actionText, { color: pal.text }]}>Copy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleShare}
                disabled={!payload || busy}
                style={[
                  styles.actionBtn,
                  styles.actionPrimary,
                  { backgroundColor: pal.accent, opacity: payload && !busy ? 1 : 0.5 },
                ]}
              >
                <Share2 size={15} color="#FFFFFF" />
                <Text style={[styles.actionText, { color: '#FFFFFF' }]}>
                  {busy ? 'Exporting...' : 'Share PNG'}
                </Text>
              </TouchableOpacity>
            </View>

            {!!feedback && (
              <View style={[styles.feedback, { backgroundColor: pal.accentSoft }]}>
                <Check size={13} color={pal.accent} />
                <Text style={[styles.feedbackText, { color: pal.accent }]}>{feedback}</Text>
              </View>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.typeRow}
          >
            {TYPE_CONFIG.map((item) => {
              const active = type === item.id;
              const Icon = item.icon;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => setType(item.id)}
                  style={[
                    styles.typeChip,
                    {
                      backgroundColor: active ? pal.accent : pal.card,
                      borderColor: active ? pal.accent : pal.cardBorder,
                    },
                  ]}
                >
                  <Icon size={15} color={active ? '#FFFFFF' : pal.muted} />
                  <Text
                    style={[
                      styles.typeChipText,
                      { color: active ? '#FFFFFF' : pal.muted },
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={[styles.card, { backgroundColor: pal.card, borderColor: pal.cardBorder }]}>
            <Text style={[styles.sectionTitle, { color: pal.text }]}>
              {TYPE_CONFIG.find((item) => item.id === type)?.label} details
            </Text>

            {type === 'upi' && (
              <>
                <Field
                  label="UPI ID / VPA"
                  value={form.upiVpa}
                  onChangeText={(v) => setField('upiVpa', v)}
                  placeholder="name@bank"
                  pal={pal}
                />
                <Field
                  label="Payee name"
                  value={form.upiName}
                  onChangeText={(v) => setField('upiName', v)}
                  placeholder="Business or person name"
                  pal={pal}
                />
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <Field
                      label="Amount (optional)"
                      value={form.upiAmount}
                      onChangeText={(v) => setField('upiAmount', v)}
                      placeholder="0.00"
                      keyboardType="decimal-pad"
                      pal={pal}
                    />
                  </View>
                  <View style={styles.flex}>
                    <Field
                      label="Note (optional)"
                      value={form.upiNote}
                      onChangeText={(v) => setField('upiNote', v)}
                      placeholder="Payment note"
                      pal={pal}
                    />
                  </View>
                </View>
              </>
            )}

            {type === 'wifi' && (
              <>
                <Field
                  label="Network name (SSID)"
                  value={form.wifiSsid}
                  onChangeText={(v) => setField('wifiSsid', v)}
                  placeholder="Home Wi-Fi"
                  pal={pal}
                />
                {wifiSecurity !== 'nopass' && (
                  <Field
                    label="Password"
                    value={form.wifiPassword}
                    onChangeText={(v) => setField('wifiPassword', v)}
                    placeholder="Wi-Fi password"
                    secureTextEntry
                    pal={pal}
                  />
                )}
                <Text style={[styles.fieldLabel, { color: pal.muted }]}>Security</Text>
                <View style={styles.chipWrap}>
                  {(['WPA', 'WEP', 'nopass'] as const).map((sec) => (
                    <Chip
                      key={sec}
                      label={sec === 'nopass' ? 'Open' : sec}
                      active={wifiSecurity === sec}
                      onPress={() => setWifiSecurity(sec)}
                      pal={pal}
                    />
                  ))}
                </View>
                <TouchableOpacity
                  onPress={() => setWifiHidden((prev) => !prev)}
                  style={[styles.toggleRow, { borderColor: pal.chipBorder }]}
                >
                  <Text style={[styles.toggleLabel, { color: pal.text }]}>
                    Hidden network
                  </Text>
                  <View
                    style={[
                      styles.toggleDot,
                      {
                        backgroundColor: wifiHidden ? pal.accent : pal.chip,
                        borderColor: wifiHidden ? pal.accent : pal.chipBorder,
                      },
                    ]}
                  />
                </TouchableOpacity>
              </>
            )}

            {type === 'url' && (
              <Field
                label="Website URL"
                value={form.url}
                onChangeText={(v) => setField('url', v)}
                placeholder="example.com"
                keyboardType="url"
                pal={pal}
                hint="https:// is added automatically when missing"
              />
            )}

            {type === 'vcard' && (
              <>
                <Field
                  label="Full name"
                  value={form.vcardFullName}
                  onChangeText={(v) => setField('vcardFullName', v)}
                  placeholder="Your name"
                  pal={pal}
                />
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <Field
                      label="Phone"
                      value={form.vcardPhone}
                      onChangeText={(v) => setField('vcardPhone', v)}
                      placeholder="+91..."
                      keyboardType="phone-pad"
                      pal={pal}
                    />
                  </View>
                  <View style={styles.flex}>
                    <Field
                      label="Email"
                      value={form.vcardEmail}
                      onChangeText={(v) => setField('vcardEmail', v)}
                      placeholder="name@email.com"
                      keyboardType="email-address"
                      pal={pal}
                    />
                  </View>
                </View>
                <Field
                  label="Company / title"
                  value={form.vcardOrg}
                  onChangeText={(v) => setField('vcardOrg', v)}
                  placeholder="Company or role"
                  pal={pal}
                />
              </>
            )}

            {type === 'event' && (
              <>
                <Field
                  label="Event title"
                  value={form.eventTitle}
                  onChangeText={(v) => setField('eventTitle', v)}
                  placeholder="Meeting, delivery, etc."
                  pal={pal}
                />
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <Field
                      label="Starts"
                      value={form.eventStart}
                      onChangeText={(v) => setField('eventStart', v)}
                      placeholder="2026-12-31 18:00"
                      pal={pal}
                    />
                  </View>
                  <View style={styles.flex}>
                    <Field
                      label="Ends"
                      value={form.eventEnd}
                      onChangeText={(v) => setField('eventEnd', v)}
                      placeholder="Optional"
                      pal={pal}
                    />
                  </View>
                </View>
                <Field
                  label="Location"
                  value={form.eventLocation}
                  onChangeText={(v) => setField('eventLocation', v)}
                  placeholder="Place or address"
                  pal={pal}
                />
                <Field
                  label="Description"
                  value={form.eventDescription}
                  onChangeText={(v) => setField('eventDescription', v)}
                  placeholder="Optional details"
                  multiline
                  pal={pal}
                />
              </>
            )}

            {type === 'geo' && (
              <>
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <Field
                      label="Latitude"
                      value={form.geoLat}
                      onChangeText={(v) => setField('geoLat', v)}
                      placeholder="26.9124"
                      keyboardType="decimal-pad"
                      pal={pal}
                    />
                  </View>
                  <View style={styles.flex}>
                    <Field
                      label="Longitude"
                      value={form.geoLng}
                      onChangeText={(v) => setField('geoLng', v)}
                      placeholder="75.7873"
                      keyboardType="decimal-pad"
                      pal={pal}
                    />
                  </View>
                </View>
                <Field
                  label="Label (optional)"
                  value={form.geoLabel}
                  onChangeText={(v) => setField('geoLabel', v)}
                  placeholder="Place name"
                  pal={pal}
                />
              </>
            )}

            {type === 'chat' && (
              <>
                <Text style={[styles.fieldLabel, { color: pal.muted }]}>Channel</Text>
                <View style={styles.chipWrap}>
                  <Chip
                    label="WhatsApp"
                    active={chatChannel === 'whatsapp'}
                    onPress={() => setChatChannel('whatsapp')}
                    pal={pal}
                  />
                  <Chip
                    label="SMS"
                    active={chatChannel === 'sms'}
                    onPress={() => setChatChannel('sms')}
                    pal={pal}
                  />
                </View>
                <Field
                  label="Phone number"
                  value={form.chatPhone}
                  onChangeText={(v) => setField('chatPhone', v)}
                  placeholder="919876543210"
                  keyboardType="phone-pad"
                  pal={pal}
                />
                <Field
                  label="Message"
                  value={form.chatMessage}
                  onChangeText={(v) => setField('chatMessage', v)}
                  placeholder="Pre-filled message"
                  multiline
                  pal={pal}
                />
              </>
            )}

            {type === 'text' && (
              <Field
                label="Text or note"
                value={form.text}
                onChangeText={(v) => setField('text', v)}
                placeholder="Write anything to encode"
                multiline
                pal={pal}
              />
            )}
          </View>

          <View style={[styles.card, { backgroundColor: pal.card, borderColor: pal.cardBorder }]}>
            <View style={styles.rowCenter}>
              <Palette size={15} color={pal.accent} />
              <Text style={[styles.sectionTitle, { color: pal.text, marginBottom: 0 }]}>
                Style
              </Text>
            </View>

            <Text style={[styles.fieldLabel, { color: pal.muted }]}>Module shape</Text>
            <View style={styles.chipWrap}>
              {(['square', 'rounded', 'dots'] as const).map((item) => (
                <Chip
                  key={item}
                  label={item.charAt(0).toUpperCase() + item.slice(1)}
                  active={shape === item}
                  onPress={() => setShape(item)}
                  pal={pal}
                />
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: pal.muted }]}>Foreground</Text>
            <View style={styles.swatchRow}>
              {FG_COLORS.map((color) => (
                <TouchableOpacity
                  key={color}
                  onPress={() => setFgColor(color)}
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: color,
                      borderColor: fgColor === color ? pal.accent : pal.cardBorder,
                    },
                  ]}
                />
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: pal.muted }]}>Background</Text>
            <View style={styles.swatchRow}>
              {BG_COLORS.map((color) => (
                <TouchableOpacity
                  key={color}
                  onPress={() => setBgColor(color)}
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: color,
                      borderColor: bgColor === color ? pal.accent : pal.cardBorder,
                    },
                  ]}
                />
              ))}
            </View>
          </View>

          {!!payload && (
            <View style={[styles.card, { backgroundColor: pal.card, borderColor: pal.cardBorder }]}>
              <Text style={[styles.fieldLabel, { color: pal.muted, marginBottom: 0 }]}>
                Encoded payload
              </Text>
              <Text style={[styles.payloadText, { color: pal.text }]} selectable>
                {payload}
              </Text>
            </View>
          )}

          <View style={{ height: 24 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: { flex: 1 },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  headerSub: { fontSize: 11, marginTop: 1 },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: 12, gap: 12 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  previewCard: { alignItems: 'center' },
  previewFrame: {
    borderRadius: 20,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 18,
  },
  previewEmptyText: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  previewType: { fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  warnRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  warnText: { fontSize: 11, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 8, width: '100%' },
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
  actionPrimary: { borderWidth: 0 },
  actionText: { fontSize: 12.5, fontWeight: '700' },
  feedback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  feedbackText: { fontSize: 11, fontWeight: '700' },
  typeRow: { gap: 8, paddingVertical: 2 },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  typeChipText: { fontSize: 12, fontWeight: '700' },
  sectionTitle: { fontSize: 14, fontWeight: '800', marginBottom: 2 },
  field: { gap: 5 },
  fieldLabel: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  inputMultiline: { minHeight: 76, textAlignVertical: 'top' },
  hint: { fontSize: 10.5 },
  row: { flexDirection: 'row', gap: 10 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  toggleLabel: { fontSize: 12.5, fontWeight: '600' },
  toggleDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  swatchRow: { flexDirection: 'row', gap: 10 },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 2.5,
  },
  payloadText: { fontSize: 11.5, lineHeight: 17 },
});
