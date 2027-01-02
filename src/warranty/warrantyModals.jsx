import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Animated,
  PanResponder,
  Image,
  Linking,
  Share,
  SafeAreaView,
  StatusBar,
  Platform,
  Alert,
  KeyboardAvoidingView,
  Pressable,
} from 'react-native';
import { useTheme } from '../dashboard/theme/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import DateTimePicker from '@react-native-community/datetimepicker';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Home,
  ShieldCheck,
  Plus,
  Bell,
  Search,
  ChevronRight,
  Copy,
  Check,
  FileText,
  PhoneCall,
  Mail,
  Trash2,
  Edit3,
  X,
  Calendar,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Camera,
  ExternalLink,
  Share2,
  History,
  Tag,
} from 'lucide-react-native';
import {
  STORAGE_KEY,
  PREFS_STORAGE_KEY,
  CATEGORIES,
  FORM_CATEGORIES,
  DURATIONS_MONTHS,
  CADENCE_OPTIONS,
  getTodayStr,
  calculateExpirationDate,
  getWarrantyMetrics,
  formatDisplayDate,
  formatINR,
  getItemIcon,
  getTheme,
} from './warrantyData';
import { styles } from './warrantyStyles';
import { StatusBadge } from './warrantyComponents';

export function WarrantyDetailModal({ visible, item, theme, copiedSerialId, onEvent }) {
  const [showReceipt, setShowReceipt] = useState(false);
  const [ticket, setTicket] = useState('');
  const [note, setNote] = useState('');

  if (!item) return null;
  const Icon = getItemIcon(item);
  const { remainingDays, progressPercent, status, hasActiveReturnWindow, returnDaysLeft } =
    item.metrics;

  const handleDelete = () => {
    Alert.alert('Delete Warranty', `Remove "${item.name}" from your vault?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => onEvent({ type: 'DELETE_WARRANTY', id: item.id }),
      },
    ]);
  };

  const handleLogClaim = () => {
    onEvent({
      type: 'ADD_CLAIM_ENTRY',
      warrantyId: item.id,
      entry: { date: getTodayStr(), ticketId: ticket, status: 'Open', note },
    });
    setTicket('');
    setNote('');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={() => onEvent({ type: 'CLOSE_DETAIL' })}>
      <View style={styles.modalBackdrop}>
        <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
            {/* Header */}
            <View style={styles.rowBetweenTop}>
              <View style={[styles.rowCenter, { flex: 1 }]}>
                <View style={[styles.itemIconBox, { backgroundColor: theme.primarySoft }]}>
                  <Icon size={22} color={theme.primary} />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <StatusBadge status={status} theme={theme} />
                  <Text style={[styles.sheetTitle, { color: theme.text, marginTop: 4 }]}>
                    {item.name}
                  </Text>
                </View>
              </View>
              <View style={styles.rowCenter}>
                <TouchableOpacity
                  style={[styles.iconBtn, { backgroundColor: theme.primarySoft, marginRight: 6 }]}
                  onPress={() => onEvent({ type: 'SHARE_WARRANTY', item })}
                >
                  <Share2 size={16} color={theme.primary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.iconBtn, { backgroundColor: theme.surfaceAlt }]}
                  onPress={() => onEvent({ type: 'CLOSE_DETAIL' })}
                >
                  <X size={16} color={theme.text} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Coverage Toggle */}
            <View style={[styles.infoBox, { backgroundColor: theme.primarySoft, borderColor: theme.primary + '44' }]}>
              <View>
                <Text style={styles.microLabel}>COVERAGE PLAN</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                  {item.coverageType}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.quickBtn, { backgroundColor: theme.primary }]}
                onPress={() => onEvent({ type: 'TOGGLE_COVERAGE_TYPE', id: item.id })}
              >
                <Text style={[styles.quickBtnText, { color: '#fff' }]}>Switch Plan</Text>
              </TouchableOpacity>
            </View>

            {/* Progress */}
            <View style={[styles.detailCard, { backgroundColor: theme.bg, borderColor: theme.border }]}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                  {remainingDays < 0
                    ? `Expired ${Math.abs(remainingDays)} days ago`
                    : `${remainingDays} days remaining`}
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>{item.durationMonths} mo</Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt, height: 7 }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${progressPercent}%`,
                      height: 7,
                      backgroundColor:
                        status === 'Expired' ? theme.rose : status === 'Expiring Soon' ? theme.amber : theme.primary,
                    },
                  ]}
                />
              </View>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Purchased: {formatDisplayDate(item.purchaseDate)}
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Exp: {formatDisplayDate(item.expirationDate)}
                </Text>
              </View>
              {Number(item.returnWindowDays) > 0 && (
                <Text style={{ fontSize: 11, color: hasActiveReturnWindow ? theme.primary : theme.textMuted, marginTop: 6 }}>
                  Return Window ({item.returnWindowDays}d):{' '}
                  {hasActiveReturnWindow ? `${returnDaysLeft} days left` : 'Closed'}
                </Text>
              )}
            </View>

            {/* Serial Copy */}
            <View style={[styles.infoBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.microLabel}>SERIAL / IMEI</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                  {item.serialNumber || 'Not recorded'}
                </Text>
                {item.modelNumber ? (
                  <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
                    Model: {item.modelNumber}
                  </Text>
                ) : null}
              </View>
              {item.serialNumber ? (
                <TouchableOpacity
                  style={[styles.quickBtn, { backgroundColor: theme.primarySoft, flexDirection: 'row', alignItems: 'center' }]}
                  onPress={() => onEvent({ type: 'COPY_SERIAL', serial: item.serialNumber, id: item.id })}
                >
                  {copiedSerialId === item.id ? (
                    <Check size={14} color={theme.primary} />
                  ) : (
                    <Copy size={14} color={theme.primary} />
                  )}
                  <Text style={[styles.quickBtnText, { color: theme.primary, marginLeft: 4 }]}>
                    {copiedSerialId === item.id ? 'Copied' : 'Copy'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Specs Grid */}
            <View style={styles.specGrid}>
              <SpecCell label="Brand" value={item.brand || '—'} theme={theme} />
              <SpecCell label="Category" value={item.category} theme={theme} />
              <SpecCell label="Retailer" value={item.retailer || '—'} theme={theme} />
              <SpecCell label="Price" value={formatINR(item.price)} theme={theme} />
            </View>

            {/* Receipt Preview */}
            <View style={[styles.infoBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
              <View style={[styles.rowCenter, { flex: 1 }]}>
                <FileText size={18} color={theme.primary} />
                <View style={{ marginLeft: 8, flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }} numberOfLines={1}>
                    {item.receiptLabel || `${item.brand}_Invoice`}
                  </Text>
                  <Text style={{ fontSize: 10, color: theme.textMuted }}>
                    #{item.invoiceNumber || 'TAX-INV'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={[styles.quickBtn, { backgroundColor: theme.surfaceAlt }]}
                onPress={() => setShowReceipt((v) => !v)}
              >
                <Text style={[styles.quickBtnText, { color: theme.text }]}>
                  {showReceipt ? 'Hide' : 'Receipt'}
                </Text>
              </TouchableOpacity>
            </View>

            {showReceipt && (
              <View style={[styles.detailCard, { backgroundColor: theme.bg, borderColor: theme.border, alignItems: 'center' }]}>
                {item.receiptUri ? (
                  <Image source={{ uri: item.receiptUri }} style={styles.receiptImg} resizeMode="contain" />
                ) : (
                  <Text style={{ fontSize: 12, color: theme.textMuted }}>
                    No receipt image attached.
                  </Text>
                )}
              </View>
            )}

            {/* Claim History */}
            <View style={[styles.detailCard, { backgroundColor: theme.bg, borderColor: theme.border }]}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text, marginBottom: 8 }}>
                Service & Claim History ({(item.claims || []).length})
              </Text>
              {(item.claims || []).map((c) => (
                <View key={c.id} style={[styles.claimRow, { borderColor: theme.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: theme.primary }}>
                      {c.ticketId} • {c.status} • {formatDisplayDate(c.date)}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>{c.note}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      onEvent({ type: 'DELETE_CLAIM_ENTRY', warrantyId: item.id, claimId: c.id })
                    }
                  >
                    <Trash2 size={15} color={theme.rose} />
                  </TouchableOpacity>
                </View>
              ))}
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text, marginTop: 8 }]}
                value={ticket}
                onChangeText={setTicket}
                placeholder="Ticket / RMA ID (optional)"
                placeholderTextColor={theme.textMuted}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text, marginTop: 6 }]}
                value={note}
                onChangeText={setNote}
                placeholder="Repair or claim note..."
                placeholderTextColor={theme.textMuted}
              />
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: theme.primary, marginTop: 8 }]}
                onPress={handleLogClaim}
              >
                <Text style={styles.primaryBtnText}>Log Claim Entry</Text>
              </TouchableOpacity>
            </View>

            {/* Support CTA */}
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.primary, marginTop: 10 }]}
              onPress={() => onEvent({ type: 'OPEN_CLAIM_SHEET', id: item.id })}
            >
              <PhoneCall size={16} color="#fff" />
              <Text style={styles.primaryBtnText}>Support Contacts & Quick Claim</Text>
            </TouchableOpacity>

            <View style={[styles.rowBetween, { marginTop: 10 }]}>
              <TouchableOpacity
                style={[styles.secondaryBtn, { flex: 1, backgroundColor: theme.surfaceAlt, marginRight: 6 }]}
                onPress={() => onEvent({ type: 'OPEN_EDIT_FORM', item })}
              >
                <Edit3 size={15} color={theme.text} />
                <Text style={[styles.secondaryBtnText, { color: theme.text }]}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.secondaryBtn, { flex: 1, backgroundColor: theme.roseSoft, marginLeft: 6 }]}
                onPress={handleDelete}
              >
                <Trash2 size={15} color={theme.rose} />
                <Text style={[styles.secondaryBtnText, { color: theme.rose }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function SpecCell({ label, value, theme }) {
  return (
    <View style={[styles.specCell, { backgroundColor: theme.bg }]}>
      <Text style={styles.microLabel}>{label}</Text>
      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

// ============================================================================
// 6. ADD / EDIT WARRANTY MODAL (with expo-image-picker)
// ============================================================================
export function AddEditModal({ visible, initialItem, theme, onEvent }) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [retailer, setRetailer] = useState('');
  const [category, setCategory] = useState('Electronics');
  const [purchaseDate, setPurchaseDate] = useState(getTodayStr());
  const [durationMonths, setDurationMonths] = useState(12);
  const [serialNumber, setSerialNumber] = useState('');
  const [modelNumber, setModelNumber] = useState('');
  const [price, setPrice] = useState('');
  const [coverageType, setCoverageType] = useState('Standard Manufacturer');
  const [returnWindowDays, setReturnWindowDays] = useState('7');
  const [supportPhone, setSupportPhone] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportUrl, setSupportUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptUri, setReceiptUri] = useState(null);
  const [receiptLabel, setReceiptLabel] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showReceiptPreview, setShowReceiptPreview] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setShowDatePicker(false);
    setShowReceiptPreview(false);
    setName(initialItem?.name || '');
    setBrand(initialItem?.brand || '');
    setRetailer(initialItem?.retailer || '');
    setCategory(initialItem?.category || 'Electronics');
    setPurchaseDate(initialItem?.purchaseDate || getTodayStr());
    setDurationMonths(initialItem?.durationMonths || 12);
    setSerialNumber(initialItem?.serialNumber || '');
    setModelNumber(initialItem?.modelNumber || '');
    setPrice(initialItem?.price ? String(initialItem.price) : '');
    setCoverageType(initialItem?.coverageType || 'Standard Manufacturer');
    setReturnWindowDays(
      initialItem?.returnWindowDays !== undefined ? String(initialItem.returnWindowDays) : '7'
    );
    setSupportPhone(initialItem?.supportPhone || '');
    setSupportEmail(initialItem?.supportEmail || '');
    setSupportUrl(initialItem?.supportUrl || '');
    setNotes(initialItem?.notes || '');
    setReceiptUri(initialItem?.receiptUri || null);
    setReceiptLabel(initialItem?.receiptLabel || '');
  }, [visible, initialItem]);

  const previewExp = calculateExpirationDate(purchaseDate, durationMonths);

  const purchaseDateObj = (() => {
    const [y, m, d] = (purchaseDate || '').split('-').map(Number);
    return y && m && d ? new Date(y, m - 1, d) : new Date();
  })();

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (event.type === 'set' && selectedDate) {
      const y = selectedDate.getFullYear();
      const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const d = String(selectedDate.getDate()).padStart(2, '0');
      setPurchaseDate(`${y}-${m}-${d}`);
    }
  };

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to attach a receipt.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!res.canceled && res.assets?.[0]) {
      setReceiptUri(res.assets[0].uri);
      setReceiptLabel(res.assets[0].fileName || 'Receipt.jpg');
    }
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Missing field', 'Please enter an item name.');
      return;
    }
    onEvent({
      type: 'SAVE_WARRANTY',
      payload: {
        name: name.trim(),
        brand: brand.trim() || 'Generic',
        retailer: retailer.trim() || 'Direct Store',
        category,
        purchaseDate: purchaseDate.trim() || getTodayStr(),
        durationMonths: Number(durationMonths),
        serialNumber: serialNumber.trim().toUpperCase(),
        modelNumber: modelNumber.trim().toUpperCase(),
        price: Number(price) || 0,
        coverageType,
        returnWindowDays: Number(returnWindowDays) || 0,
        isClaimed: Boolean(initialItem?.isClaimed),
        supportPhone: supportPhone.trim(),
        supportEmail: supportEmail.trim(),
        supportUrl: supportUrl.trim(),
        invoiceNumber:
          initialItem?.invoiceNumber || `INV-${Math.floor(100000 + Math.random() * 900000)}`,
        notes: notes.trim(),
        receiptUri,
        receiptLabel: receiptLabel || (receiptUri ? `${name.trim()}_Receipt.jpg` : ''),
      },
    });
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
  ];

  return (
    <>
    <Modal visible={visible} animationType="slide" transparent onRequestClose={() => onEvent({ type: 'CLOSE_FORM' })}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>
                {initialItem ? 'Edit Warranty' : 'Add New Warranty'}
              </Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>
                Auto-calculates expiry & attaches receipt photo
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.surfaceAlt }]}
              onPress={() => onEvent({ type: 'CLOSE_FORM' })}
            >
              <X size={16} color={theme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 12 }}>
            <Text style={[styles.fieldLabel, { color: theme.text }]}>Item Name *</Text>
            <TextInput style={inputStyle} value={name} onChangeText={setName} placeholder="e.g., MacBook Air" placeholderTextColor={theme.textMuted} />

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Brand</Text>
                <TextInput style={inputStyle} value={brand} onChangeText={setBrand} placeholder="Apple" placeholderTextColor={theme.textMuted} />
              </View>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Retailer</Text>
                <TextInput style={inputStyle} value={retailer} onChangeText={setRetailer} placeholder="Croma" placeholderTextColor={theme.textMuted} />
              </View>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.text }]}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              {FORM_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: category === cat ? theme.primary : theme.bg,
                      borderColor: category === cat ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.chipText, { color: category === cat ? '#fff' : theme.text }]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Price (₹)</Text>
                <TextInput style={inputStyle} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="0" placeholderTextColor={theme.textMuted} />
              </View>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Return Window (d)</Text>
                <TextInput style={inputStyle} value={returnWindowDays} onChangeText={setReturnWindowDays} keyboardType="numeric" placeholder="7" placeholderTextColor={theme.textMuted} />
              </View>
            </View>

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Purchase Date</Text>
                <TouchableOpacity
                  style={[inputStyle, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={{ color: theme.text }}>{formatDisplayDate(purchaseDate)}</Text>
                  <Calendar size={16} color={theme.textMuted} />
                </TouchableOpacity>
              </View>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Duration (mo)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {DURATIONS_MONTHS.map((m) => (
                    <TouchableOpacity
                      key={m}
                      style={[
                        styles.cadenceBtn,
                        { backgroundColor: durationMonths === m ? theme.primary : theme.surfaceAlt, marginTop: 4 },
                      ]}
                      onPress={() => setDurationMonths(m)}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: durationMonths === m ? '#fff' : theme.text }}>
                        {m}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            {showDatePicker && (
              <View>
                <DateTimePicker
                  value={purchaseDateObj}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  maximumDate={new Date()}
                  onChange={handleDateChange}
                />
                {Platform.OS === 'ios' && (
                  <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                    <Text style={{ color: theme.primary, fontWeight: '700', textAlign: 'right', marginBottom: 4 }}>
                      Done
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            <View style={[styles.infoBox, { backgroundColor: theme.primarySoft, borderColor: theme.primary + '44' }]}>
              <View style={styles.rowCenter}>
                <Calendar size={14} color={theme.primary} />
                <Text style={{ fontSize: 12, color: theme.text, marginLeft: 6 }}>
                  Calculated Expiration:
                </Text>
              </View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                {formatDisplayDate(previewExp)}
              </Text>
            </View>

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Serial / IMEI</Text>
                <TextInput style={inputStyle} value={serialNumber} onChangeText={setSerialNumber} placeholder="S/N" placeholderTextColor={theme.textMuted} />
              </View>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Model Number</Text>
                <TextInput style={inputStyle} value={modelNumber} onChangeText={setModelNumber} placeholder="Model" placeholderTextColor={theme.textMuted} />
              </View>
            </View>

            {/* Coverage Toggle */}
            <Text style={[styles.fieldLabel, { color: theme.text }]}>Coverage Type</Text>
            <View style={styles.twoCol}>
              {['Standard Manufacturer', 'Extended / AMC'].map((opt) => (
                <TouchableOpacity
                  key={opt}
                  style={[
                    styles.col,
                    styles.chip,
                    {
                      alignItems: 'center',
                      backgroundColor: coverageType === opt ? theme.primary : theme.bg,
                      borderColor: coverageType === opt ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => setCoverageType(opt)}
                >
                  <Text style={[styles.chipText, { color: coverageType === opt ? '#fff' : theme.text }]}>
                    {opt === 'Extended / AMC' ? 'Extended / AMC' : 'Standard'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Receipt Upload */}
            {receiptUri ? (
              <TouchableOpacity
                style={[styles.infoBox, { backgroundColor: theme.bg, borderColor: theme.border, marginTop: 10 }]}
                onPress={() => setShowReceiptPreview(true)}
                activeOpacity={0.8}
              >
                <View style={[styles.rowCenter, { flex: 1 }]}>
                  <FileText size={18} color={theme.primary} />
                  <View style={{ marginLeft: 8, flex: 1 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }} numberOfLines={1}>
                      {receiptLabel || 'Receipt.jpg'}
                    </Text>
                    <Text style={{ fontSize: 10, color: theme.textMuted }}>Tap to view receipt</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.quickBtn, { backgroundColor: theme.roseSoft, flexDirection: 'row', alignItems: 'center' }]}
                  onPress={() => {
                    setShowReceiptPreview(false);
                    setReceiptUri(null);
                    setReceiptLabel('');
                  }}
                >
                  <Trash2 size={13} color={theme.rose} />
                  <Text style={[styles.quickBtnText, { color: theme.rose, marginLeft: 4 }]}>Remove</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ) : (
              <View style={[styles.infoBox, { backgroundColor: theme.bg, borderColor: theme.border, marginTop: 10 }]}>
                <View style={[styles.rowCenter, { flex: 1 }]}>
                  <Camera size={18} color={theme.primary} />
                  <Text style={{ fontSize: 12, color: theme.text, marginLeft: 8 }} numberOfLines={1}>
                    Attach Receipt Photo
                  </Text>
                </View>
                <TouchableOpacity style={[styles.quickBtn, { backgroundColor: theme.primary }]} onPress={pickImage}>
                  <Text style={[styles.quickBtnText, { color: '#fff' }]}>Upload</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Support Phone</Text>
                <TextInput style={inputStyle} value={supportPhone} onChangeText={setSupportPhone} keyboardType="phone-pad" placeholder="1800-..." placeholderTextColor={theme.textMuted} />
              </View>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Support Email</Text>
                <TextInput style={inputStyle} value={supportEmail} onChangeText={setSupportEmail} keyboardType="email-address" placeholder="support@..." placeholderTextColor={theme.textMuted} />
              </View>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.text }]}>Support Portal URL</Text>
            <TextInput style={inputStyle} value={supportUrl} onChangeText={setSupportUrl} autoCapitalize="none" placeholder="https://..." placeholderTextColor={theme.textMuted} />

            <Text style={[styles.fieldLabel, { color: theme.text }]}>Notes</Text>
            <TextInput
              style={[inputStyle, { height: 68, textAlignVertical: 'top' }]}
              multiline
              value={notes}
              onChangeText={setNotes}
              placeholder="AMC terms, service center notes..."
              placeholderTextColor={theme.textMuted}
            />

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.primary, marginTop: 14, marginBottom: 24 }]}
              onPress={handleSave}
            >
              <Text style={styles.primaryBtnText}>
                {initialItem ? 'Save Changes' : 'Save to WarrantyVault'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
    <Modal
      visible={showReceiptPreview && Boolean(receiptUri)}
      animationType="fade"
      transparent
      onRequestClose={() => setShowReceiptPreview(false)}
    >
      <Pressable
        style={[styles.modalBackdrop, { justifyContent: 'center', padding: 16 }]}
        onPress={() => setShowReceiptPreview(false)}
      >
        <Pressable
          style={{ backgroundColor: theme.surface, borderRadius: 16, padding: 12, width: '100%', height: '80%' }}
          onPress={() => {}}
        >
          {receiptUri && (
            <Image source={{ uri: receiptUri }} style={{ flex: 1, borderRadius: 10 }} resizeMode="contain" />
          )}
        </Pressable>
      </Pressable>
    </Modal>
    </>
  );
}

// ============================================================================
// 7. CLAIM & SUPPORT MODAL
// ============================================================================
export function ClaimSupportModal({ visible, item, theme, onEvent }) {
  const [ticketId, setTicketId] = useState('');
  const [note, setNote] = useState('');

  if (!item) return null;
  const cleanPhone = (item.supportPhone || '').replace(/[^+\d]/g, '');

  const handleLog = () => {
    onEvent({
      type: 'ADD_CLAIM_ENTRY',
      warrantyId: item.id,
      entry: {
        date: getTodayStr(),
        ticketId: ticketId.trim() || `CLM-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'Open',
        note: note.trim() || `Initiated warranty claim with ${item.brand} support`,
      },
    });
    setTicketId('');
    setNote('');
    onEvent({ type: 'CLOSE_CLAIM_SHEET' });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={() => onEvent({ type: 'CLOSE_CLAIM_SHEET' })}>
      <Pressable style={styles.modalBackdrop} onPress={() => onEvent({ type: 'CLOSE_CLAIM_SHEET' })}>
        <Pressable style={[styles.sheet, { backgroundColor: theme.surface, maxHeight: '70%' }]} onPress={() => {}}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={{ fontSize: 10, fontWeight: '800', color: theme.primary }}>
                SUPPORT & CLAIM ASSISTANT
              </Text>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>{item.brand} Support</Text>
            </View>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.surfaceAlt }]}
              onPress={() => onEvent({ type: 'CLOSE_CLAIM_SHEET' })}
            >
              <X size={16} color={theme.text} />
            </TouchableOpacity>
          </View>

          <View style={[styles.twoCol, { marginTop: 14 }]}>
            <TouchableOpacity
              style={[styles.contactCard, { backgroundColor: theme.primarySoft }]}
              onPress={() => cleanPhone && Linking.openURL(`tel:${cleanPhone}`)}
            >
              <PhoneCall size={18} color={theme.primary} />
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.primary, marginTop: 4 }}>
                Call
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.contactCard, { backgroundColor: theme.primarySoft }]}
              onPress={() => item.supportEmail && Linking.openURL(`mailto:${item.supportEmail}`)}
            >
              <Mail size={18} color={theme.primary} />
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.primary, marginTop: 4 }}>
                Email
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.contactCard, { backgroundColor: theme.primarySoft }]}
              onPress={() => item.supportUrl && Linking.openURL(item.supportUrl)}
            >
              <ExternalLink size={18} color={theme.primary} />
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.primary, marginTop: 4 }}>
                Portal
              </Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text, marginTop: 14 }]}
            value={ticketId}
            onChangeText={setTicketId}
            placeholder="Ticket / RMA number (optional)"
            placeholderTextColor={theme.textMuted}
          />
          <TextInput
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text, marginTop: 8 }]}
            value={note}
            onChangeText={setNote}
            placeholder="Describe issue or service visit..."
            placeholderTextColor={theme.textMuted}
          />
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: theme.primary, marginTop: 12 }]}
            onPress={handleLog}
          >
            <History size={15} color="#fff" />
            <Text style={styles.primaryBtnText}>Add Claim Entry & Mark Claimed</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

