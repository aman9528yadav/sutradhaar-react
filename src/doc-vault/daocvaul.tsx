import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import {
  AlertTriangle,
  ArrowRightLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Folder as FolderIcon,
  Lock,
  Moon,
  Plus,
  RotateCw,
  Search,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Unlock,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react-native';
import ReanimatedFolder from './ReanimatedFolder';
import { setVaultPin, verifyVaultPin } from './vaultPin';

/* -------------------------------------------------------------------------- */
/*  Constants & Helpers (Preserved from web vault)                            */
/* -------------------------------------------------------------------------- */

const VAULT_PIN = '1234';
const STORAGE_KEY = 'DocVaultDB_v2_docs';
const PAGE_SIZE = 6;
const MAX_ITEMS = 6;

const TAU = Math.PI * 2;
const STEP = 1 / 240;

const PILE_TURN = [0.5, -1.1, 1.5, -0.7, 1.2, -1.6];
const BOOK_REST = [
  { x: 0.14, y: -0.004, r: 1.4 },
  { x: 0.115, y: 0.008, r: -1.1 },
  { x: 0.09, y: 0, r: 0.6 },
];
const BOOK_PEEK = [
  { x: 0.27, y: -0.016, r: 4.5 },
  { x: 0.2, y: 0.014, r: 1.2 },
  { x: 0.14, y: 0, r: -1.2 },
];
const FLAP_REST = [
  { x: 0.16, rise: 0, r: 3 },
  { x: -0.17, rise: 0.05, r: -3.5 },
  { x: 0, rise: 0.1, r: 0.5 },
  { x: 0.25, rise: 0.08, r: 5 },
  { x: -0.25, rise: 0.09, r: -5.5 },
  { x: 0.08, rise: 0.12, r: 1.5 },
];
const SPREAD_TURN = [4, -5, 3, -6, 5, -3];
const SPREAD_DROP = [0.03, -0.04, 0.05, -0.02, 0.04, -0.05];
const DROP_TURN = [-6, 4, -3, 7, -5, 3];
const BOOK_ANGLES = { open: -180, receive: -24, peek: -13, rest: 0 };
const FLAP_ANGLES = { open: -64, receive: -30, peek: -15, rest: 0 };

const SHELVES = [
  { id: 'identity', label: 'Identity & KYC', category: 'ids', color: '#2563eb', variant: 'glass' as const, subtitle: 'Aadhaar, Passport, DL' },
  { id: 'tax', label: 'Tax & PAN', category: 'tax', color: '#0d9488', variant: 'solid' as const, subtitle: 'PAN Card, Tax Filings' },
  { id: 'travel', label: 'Travel & Auto', category: 'ids', color: '#7c3aed', variant: 'glass' as const, subtitle: 'DL, Insurance, Tickets' },
  { id: 'pdfs', label: 'PDFs & Bills', category: 'pdfs', color: '#d97706', variant: 'matte' as const, subtitle: 'Statements, Receipts' },
];

const DOC_TYPES = ['Aadhaar', 'PAN', 'Passport', 'Driving License', 'Insurance', 'PDF', 'Custom'];

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const maskReference = (ref?: string, reveal = false) => {
  const clean = (ref || '').trim();
  if (!clean) return 'â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢';
  return `â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢ ${clean.slice(-4)}`;
};

const AADHAAR_DEMO_ACCENTS = ['#3b82f6', '#06b6d4', '#6366f1', '#8b5cf6', '#10b981', '#0ea5e9', '#14b8a6', '#f59e0b', '#ec4899', '#f43f5e'];
const AADHAAR_DEMO_LABELS = ['Front Scan', 'Back Scan', 'e-Aadhaar Copy', 'Family Copy', 'PVC Scan', 'Address Update', 'Masked Copy', 'KYC Export', 'Mobile Print', 'Vault Backup'];

import type { VaultDoc } from './types';
export type { VaultDoc };

const SEED_DOCS: VaultDoc[] = [
  ...Array.from({ length: 20 }, (_, i) => {
    const num = i + 1;
    const padded = String(num).padStart(2, '0');
    return {
      id: `seed-aadhaar-${num}`,
      title: `Aadhaar ${AADHAAR_DEMO_LABELS[i % AADHAAR_DEMO_LABELS.length]} (Demo ${padded})`,
      docType: 'Aadhaar',
      shelfId: 'identity',
      reference: '[Aadhaar Redacted]',
      mimeType: 'image/svg+xml',
      fileName: `aadhaar-demo-${padded}.svg`,
      accent: AADHAAR_DEMO_ACCENTS[i % AADHAAR_DEMO_ACCENTS.length],
      createdAt: `2026-12-${String(Math.max(1, 28 - i)).padStart(2, '0')}`,
    };
  }),
  { id: 'seed-pan', title: 'PAN Card', docType: 'PAN', shelfId: 'tax', reference: 'XXXXX1234F', mimeType: 'image/svg+xml', fileName: 'pan-card.svg', accent: '#14b8a6', createdAt: '2026-10-04' },
  { id: 'seed-passport', title: 'Passport Bio Page', docType: 'Passport', shelfId: 'identity', reference: 'Z4918820', mimeType: 'image/svg+xml', fileName: 'passport.svg', accent: '#2563eb', createdAt: '2026-08-19' },
  { id: 'seed-dl', title: 'Driving License', docType: 'Driving License', shelfId: 'travel', reference: 'UP32-20240019821', mimeType: 'image/svg+xml', fileName: 'dl-card.svg', accent: '#8b5cf6', createdAt: '2026-09-02' },
  { id: 'seed-ins', title: 'Car Comprehensive Policy', docType: 'Insurance', shelfId: 'travel', reference: 'POL-8839201', mimeType: 'image/svg+xml', fileName: 'insurance.svg', accent: '#fb923c', createdAt: '2026-12-01' },
  { id: 'seed-pdf', title: 'FY26 ITR Acknowledgement', docType: 'PDF', shelfId: 'pdfs', reference: 'ACK-99281726', mimeType: 'application/pdf', fileName: 'itr-v-2026.pdf', accent: '#d97706', createdAt: '2026-07-28' },
];

/* -------------------------------------------------------------------------- */
/*  Folder Geometry & Placement Math (Exact port of web engine)               */
/* -------------------------------------------------------------------------- */

function measureFolder(book: boolean, scale: number, tabPosition: 'left' | 'center' | 'right' = 'right') {
  const w = (book ? 180 : 224) * scale;
  const h = (book ? 232 : 176) * scale;
  const tabH = 20 * scale;
  const r = 12 * scale;
  const shoulder = tabH * 0.75;
  const frontTop = book ? tabH : tabH + h * 0.3;
  const corners = book ? [0, r, r, 0] : [r, r, r, r];
  const tabW = w * 0.42;
  const tabX =
    tabPosition === 'left'
      ? corners[0] + 5 * scale + shoulder
      : tabPosition === 'center'
        ? (w - tabW) / 2
        : w - corners[1] - 5 * scale - shoulder - tabW;
  const docW = book ? w * 0.8 : w * 0.54;
  return {
    book,
    scale,
    w,
    h,
    tabH,
    r,
    shoulder,
    corners,
    tabW,
    tabX,
    frontTop,
    frontH: tabH + h - frontTop,
    docW,
    docH: docW * (book ? 1.28 : 1.22),
  };
}

function backPath(g: ReturnType<typeof measureFolder>) {
  const { w, h, tabX, tabW, tabH, shoulder } = g;
  const [tl, tr, br, bl] = g.corners;
  const top = tabH;
  const bottom = tabH + h;
  return [
    `M 0 ${top + tl}`,
    `Q 0 ${top} ${tl} ${top}`,
    `L ${tabX - shoulder} ${top}`,
    `C ${tabX} ${top} ${tabX} 0 ${tabX + shoulder} 0`,
    `L ${tabX + tabW - shoulder} 0`,
    `C ${tabX + tabW} 0 ${tabX + tabW} ${top} ${tabX + tabW + shoulder} ${top}`,
    `L ${w - tr} ${top}`,
    `Q ${w} ${top} ${w} ${top + tr}`,
    `L ${w} ${bottom - br}`,
    `Q ${w} ${bottom} ${w - br} ${bottom}`,
    `L ${bl} ${bottom}`,
    `Q 0 ${bottom} 0 ${bottom - bl}`,
    'Z',
  ].join(' ');
}

function placeBook(rank: number, count: number, phase: string, layout: string, g: ReturnType<typeof measureFolder>) {
  const pileX = g.w / 2;
  const pileY = g.frontTop + g.frontH / 2;
  if (phase === 'open') {
    if (layout === 'row') {
      const gap = 10 * g.scale;
      const fit = Math.min(0.8, (g.w * 1.86 - gap * (count - 1)) / (count * g.docW));
      const step = g.docW * fit + gap;
      return { x: g.w / 2 + (rank - (count - 1) / 2) * step, y: pileY, r: 0, s: fit };
    }
    const fit = count > 4 ? 0.58 : count > 3 ? 0.64 : 0.72;
    const span = count === 2 ? g.w : Math.min(g.w * 1.3, g.w * 0.6 * (count - 1));
    const x = count > 1 ? span / 2 - (rank * span) / (count - 1) : g.w * 0.5;
    return { x: g.w / 2 + x, y: pileY + SPREAD_DROP[rank] * g.h, r: SPREAD_TURN[rank], s: fit };
  }
  const offsets = phase === 'rest' ? BOOK_REST : BOOK_PEEK;
  const offset = offsets[rank] ?? { x: 0.06, y: 0, r: PILE_TURN[rank] ?? 0 };
  return { x: pileX + offset.x * g.w, y: pileY + offset.y * g.h + rank * 0.8 * g.scale, r: offset.r, s: 1 };
}

function placeFlap(rank: number, count: number, phase: string, layout: string, g: ReturnType<typeof measureFolder>) {
  const rest = FLAP_REST[rank] ?? FLAP_REST[FLAP_REST.length - 1];
  const floor = g.tabH + g.h - 5 * g.scale - g.docH / 2;
  const mid = (count - 1) / 2;
  if (phase === 'open') {
    const lift = g.tabH - g.h * 0.02;
    const gap = 12 * g.scale;
    const fit = Math.min(0.94, (g.w * 2.3 - gap * (count - 1)) / (count * g.docW));
    const step = g.docW * fit + gap;
    const tidy = layout === 'row';
    return {
      x: g.w / 2 + (rank - mid) * step,
      y: lift + (tidy ? 0 : SPREAD_DROP[rank] * g.h * 0.7),
      r: tidy ? 0 : SPREAD_TURN[rank] * 0.55,
      s: fit,
    };
  }
  const x = g.w / 2 + rest.x * g.w;
  return { x, y: floor - rest.rise * g.h, r: rest.r, s: 1 };
}

function integrateSpring(s: { value: number; velocity: number }, target: number, omega: number, zeta: number, dt: number) {
  const k = omega * omega;
  const d = 2 * zeta * omega;
  const steps = Math.max(1, Math.ceil(dt / STEP));
  const step = dt / steps;
  for (let i = 0; i < steps; i++) {
    s.velocity += (k * (target - s.value) - d * s.velocity) * step;
    s.value += s.velocity * step;
  }
  return Math.abs(target - s.value) > 0.01 || Math.abs(s.velocity) > 0.01;
}

function HoldToDeleteButton({ onConfirm, isLight }: { onConfirm: () => void; isLight: boolean }) {
  const holdProgress = useRef(new Animated.Value(0)).current;
  const doneRef = useRef(false);
  const widthInterpolated = holdProgress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  const startHold = () => {
    doneRef.current = false;
    holdProgress.setValue(0);
    Animated.timing(holdProgress, { toValue: 1, duration: 900, useNativeDriver: false }).start(({ finished }) => {
      if (finished && !doneRef.current) {
        doneRef.current = true;
        onConfirm();
      }
    });
  };
  const cancelHold = () => {
    holdProgress.stopAnimation();
    holdProgress.setValue(0);
  };

  return (
    <Pressable
      onPressIn={startHold}
      onPressOut={cancelHold}
      style={[
        styles.holdBtn,
        { backgroundColor: isLight ? '#fff1f2' : 'rgba(244,63,94,0.15)', borderColor: 'rgba(244,63,94,0.35)' },
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { right: undefined, width: widthInterpolated, backgroundColor: '#e11d48' }]} />
      <View style={styles.rowGap}>
        <Trash2 size={14} color="#fb7185" />
        <Text style={styles.holdBtnText}>Hold Delete</Text>
      </View>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/*  Vault Lock Screen                                                         */
/* -------------------------------------------------------------------------- */

function VaultLockScreen({ onUnlock, isLight }: { onUnlock: () => void; isLight: boolean }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleDigit = async (d: string) => {
    if (pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    setError('');
    if (next.length === 4) {
      const ok = await verifyVaultPin(next);
      if (ok) onUnlock();
      else {
        setError('Incorrect PIN.');
        setTimeout(() => setPin(''), 420);
      }
    }
  };

  return (
    <SafeAreaView style={[styles.flex1, styles.center, { backgroundColor: isLight ? '#f1f5f9' : '#07080c' }]}>
      <View style={[styles.lockCard, { backgroundColor: isLight ? '#ffffff' : '#09090b', borderColor: isLight ? '#e2e8f0' : '#27272a' }]}>
        <View style={styles.center}>
          <Lock size={26} color="#3b82f6" />
          <Text style={[styles.title, { color: isLight ? '#0f172a' : '#f4f4f5', marginTop: 10 }]}>DocVault Locked</Text>
          <Text style={[styles.subtitle, { color: isLight ? '#64748b' : '#a1a1aa', marginBottom: 18 }]}>
            Enter your 4-digit local PIN to access private IDs & PDFs.
          </Text>
        </View>
        <View style={styles.pinDots}>
          {[0, 1, 2, 3].map(i => (
            <View key={i} style={[styles.pinDot, { backgroundColor: i < pin.length ? '#3b82f6' : '#27272a' }]} />
          ))}
        </View>
        <Text style={styles.errorText}>{error}</Text>
        <View style={styles.keypad}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Del'].map(k => (
            <Pressable
              key={k}
              onPress={() => {
                if (k === 'Clear') setPin('');
                else if (k === 'Del') setPin(p => p.slice(0, -1));
                else handleDigit(k);
              }}
              style={[styles.keyBtn, { backgroundColor: isLight ? '#f8fafc' : '#18181b', borderColor: isLight ? '#e2e8f0' : '#27272a' }]}
            >
              <Text style={{ color: isLight ? '#0f172a' : '#ffffff', fontWeight: '600', fontSize: k.length > 1 ? 12 : 16 }}>{k}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={[styles.subtitle, { color: isLight ? '#64748b' : '#a1a1aa', marginTop: 12, textAlign: 'center' }]}>
          PIN is stored securely on this device.
        </Text>
      </View>
    </SafeAreaView>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main DocVault RN App                                                      */
/* -------------------------------------------------------------------------- */

export default function App() {
  const insets = useSafeAreaInsets();
  const [docs, setDocs] = useState<VaultDoc[]>(SEED_DOCS);
  const [locked, setLocked] = useState(false);
  const [maskThumbs, setMaskThumbs] = useState(true);
  const [stageTheme, setStageTheme] = useState<'dark' | 'light'>('dark');
  const [activeTab, setActiveTab] = useState<'folders' | 'privacy'>('folders');
  const [category, setCategory] = useState<'all' | 'ids' | 'tax' | 'pdfs'>('all');
  const [search, setSearch] = useState('');
  const [pageByShelf, setPageByShelf] = useState<Record<string, number>>({});
  const [viewerDoc, setViewerDoc] = useState<VaultDoc | null>(null);
  const [gridShelfId, setGridShelfId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addShelfId, setAddShelfId] = useState('identity');
  const [newTitle, setNewTitle] = useState('');
  const [newRef, setNewRef] = useState('');
  const [newType, setNewType] = useState('Aadhaar');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [revealRef, setRevealRef] = useState(false);
  const [toast, setToast] = useState('');
  const [newPin, setNewPin] = useState('');

  const isLight = stageTheme === 'light';

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (raw) {
          const parsed = JSON.parse(raw) as VaultDoc[];
          if (parsed.length) setDocs(parsed);
        }
      })
      .catch(() => {});
  }, []);

  const persistDocs = useCallback((next: VaultDoc[]) => {
    setDocs(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(prev => (prev === msg ? '' : prev)), 2200);
  }, []);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter(d => {
      const matchesCat =
        category === 'all' ||
        (category === 'ids' && ['Aadhaar', 'Passport', 'Driving License', 'Insurance', 'Custom'].includes(d.docType)) ||
        (category === 'tax' && d.docType === 'PAN') ||
        (category === 'pdfs' && d.docType === 'PDF');
      const matchesQuery = !q || d.title.toLowerCase().includes(q) || d.docType.toLowerCase().includes(q) || d.reference.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [docs, category, search]);

  const visibleShelves = useMemo(() => {
    if (category === 'all') return SHELVES;
    if (category === 'ids') return SHELVES.filter(s => s.id === 'identity' || s.id === 'travel');
    if (category === 'tax') return SHELVES.filter(s => s.id === 'tax');
    return SHELVES.filter(s => s.id === 'pdfs');
  }, [category]);

  const pickMedia = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.85 });
    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      const next: VaultDoc = {
        id: `doc-${Date.now()}`,
        title: newTitle.trim() || `${newType} Scan`,
        docType: newType,
        shelfId: addShelfId,
        reference: newRef.trim(),
        mimeType: asset.mimeType || 'image/jpeg',
        fileName: asset.fileName || 'scan.jpg',
        uri: asset.uri,
        accent: '#3b82f6',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      persistDocs([next, ...docs]);
      setNewTitle('');
      setNewRef('');
      setAddOpen(false);
      showToast(`Saved "${next.title}" to local vault`);
    }
  };

  const pickPdf = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      const next: VaultDoc = {
        id: `doc-${Date.now()}`,
        title: newTitle.trim() || asset.name.replace(/\.pdf$/i, ''),
        docType: 'PDF',
        shelfId: 'pdfs',
        reference: newRef.trim(),
        mimeType: 'application/pdf',
        fileName: asset.name,
        uri: asset.uri,
        accent: '#d97706',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      persistDocs([next, ...docs]);
      setNewTitle('');
      setNewRef('');
      setAddOpen(false);
      showToast(`Saved "${next.title}" to local vault`);
    }
  };

  if (locked) return <VaultLockScreen onUnlock={() => setLocked(false)} isLight={isLight} />;

  return (
      <SafeAreaView style={[styles.flex1, { backgroundColor: isLight ? '#f8fafc' : '#0b0c10' }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: isLight ? '#ffffff' : '#0b0c10', borderColor: isLight ? '#e2e8f0' : '#27272a', paddingTop: insets.top + 8 }]}>
        <View style={styles.rowBetween}>
          <View style={styles.rowGap}>
            <View style={styles.brandBadge}><ShieldCheck size={18} color="#ffffff" /></View>
            <View>
              <Text style={[styles.brandTitle, { color: isLight ? '#0f172a' : '#f4f4f5' }]}>DocVault</Text>
              <Text style={styles.mutedCaption}>{docs.length} private docs Â· Local-only demo</Text>
            </View>
          </View>
          <View style={styles.rowGap}>
            <Pressable onPress={() => setMaskThumbs(m => !m)} style={styles.iconBtn}>
              {maskThumbs ? <EyeOff size={16} color="#3b82f6" /> : <Eye size={16} color="#94a3b8" />}
            </Pressable>
            <Pressable onPress={() => setStageTheme(t => (t === 'dark' ? 'light' : 'dark'))} style={styles.iconBtn}>
              {isLight ? <Moon size={16} color="#334155" /> : <Sun size={16} color="#cbd5e1" />}
            </Pressable>
            <Pressable onPress={() => setLocked(true)} style={[styles.iconBtn, { backgroundColor: 'rgba(244,63,94,0.15)' }]}>
              <Lock size={16} color="#f43f5e" />
            </Pressable>
          </View>
        </View>

        <View style={[styles.rowGap, { marginTop: 10 }]}>
          <View style={[styles.searchBox, { backgroundColor: isLight ? '#f1f5f9' : '#18181b', borderColor: isLight ? '#e2e8f0' : '#27272a' }]}>
            <Search size={14} color="#94a3b8" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search Aadhaar, PAN, PDF..."
              placeholderTextColor="#94a3b8"
              style={[styles.flex1, { color: isLight ? '#0f172a' : '#f4f4f5', fontSize: 12 }]}
            />

        </View>
      </View>


        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
          {(['all', 'ids', 'tax', 'pdfs'] as const).map(chip => (
            <Pressable
              key={chip}
              onPress={() => setCategory(chip)}
              style={[styles.chip, { backgroundColor: category === chip ? '#2563eb' : isLight ? '#f1f5f9' : '#18181b' }]}
            >
              <Text style={{ color: category === chip ? '#ffffff' : '#94a3b8', fontSize: 11, fontWeight: '600' }}>
                {chip === 'all' ? 'All' : chip === 'ids' ? 'IDs' : chip === 'tax' ? 'Tax & PAN' : 'PDFs'}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 96, gap: 18 }}>
        {!!toast && (
          <View style={styles.toast}><Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '600' }}>{toast}</Text></View>
        )}

        {activeTab === 'folders' ? (
          <>
            {visibleShelves.map(shelf => {
              const shelfDocs = filteredDocs.filter(d => d.shelfId === shelf.id);
              const totalPages = Math.max(1, Math.ceil(shelfDocs.length / PAGE_SIZE));
              const page = Math.min(pageByShelf[shelf.id] || 0, totalPages - 1);
              const startIdx = page * PAGE_SIZE;
              const pageDocs = shelfDocs.slice(startIdx, startIdx + PAGE_SIZE);

              return (
                <View key={shelf.id} style={[styles.shelfCard, { backgroundColor: isLight ? '#ffffff' : '#09090b', borderColor: isLight ? '#e2e8f0' : '#27272a' }]}>
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={[styles.shelfTitle, { color: isLight ? '#0f172a' : '#f4f4f5' }]}>{shelf.label}</Text>
                      <Text style={styles.mutedCaption}>{shelf.subtitle} Â· {shelfDocs.length} doc{shelfDocs.length === 1 ? '' : 's'}</Text>
                    </View>
                    <View style={styles.rowGap}>
                      {shelfDocs.length > 0 && (
                        <Pressable onPress={() => setGridShelfId(shelf.id)} style={styles.smallBtn}>
                          <Text style={styles.smallBtnText}>View All ({shelfDocs.length})</Text>
                        </Pressable>
                      )}
                      <Pressable onPress={() => { setAddShelfId(shelf.id); setAddOpen(true); }} style={styles.smallBtn}>
                        <Text style={styles.smallBtnText}>+ Add</Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={{ paddingVertical: 16 }}>
                    <ReanimatedFolder
                      docs={pageDocs}
                      label={shelf.label}
                      mode="flap"
                      variant={shelf.variant}
                      color={shelf.color}
                      masked={maskThumbs}
                      isLight={isLight}
                      onItemPress={(doc) => { setZoom(1); setRotation(0); setRevealRef(!maskThumbs); setViewerDoc(doc); }}
                      onItemDrop={(doc, inside) => showToast(inside ? `Returned "${doc.title}"` : `Detached "${doc.title}"`)}
                    />
                  </View>

                  {totalPages > 1 && (
                    <View style={[styles.rowGap, { justifyContent: 'center' }]}>
                      <Pressable disabled={page === 0} onPress={() => setPageByShelf(p => ({ ...p, [shelf.id]: Math.max(0, page - 1) }))}>
                        <ChevronLeft size={16} color="#94a3b8" />
                      </Pressable>
                      <Text style={styles.mutedCaption}>{startIdx + 1}â€“{Math.min(startIdx + PAGE_SIZE, shelfDocs.length)} of {shelfDocs.length}</Text>
                      <Pressable disabled={page >= totalPages - 1} onPress={() => setPageByShelf(p => ({ ...p, [shelf.id]: Math.min(totalPages - 1, page + 1) }))}>
                        <ChevronRight size={16} color="#94a3b8" />
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })}

            {filteredDocs.map(doc => (
              <Pressable
                key={doc.id}
                onPress={() => { setZoom(1); setRotation(0); setRevealRef(!maskThumbs); setViewerDoc(doc); }}
                style={[styles.listRow, { backgroundColor: isLight ? '#ffffff' : '#09090b', borderColor: isLight ? '#e2e8f0' : '#27272a' }]}
              >
                <View>
                  <Text style={{ color: isLight ? '#0f172a' : '#f4f4f5', fontSize: 12, fontWeight: '600' }}>{doc.title}</Text>
                  <Text style={styles.mutedCaption}>{doc.docType} Â· {maskReference(doc.reference, !maskThumbs)}</Text>
                </View>
                <ChevronRight size={16} color="#94a3b8" />
              </Pressable>
            ))}
          </>
        ) : (
          <View style={[styles.shelfCard, { backgroundColor: isLight ? '#ffffff' : '#09090b', borderColor: isLight ? '#e2e8f0' : '#27272a', gap: 10 }]}>
            <View style={styles.rowGap}><Smartphone size={16} color="#3b82f6" /><Text style={[styles.shelfTitle, { color: isLight ? '#0f172a' : '#f4f4f5' }]}>Vault Privacy Controls</Text></View>
            <Text style={styles.mutedCaption}>For production KYC, use Keychain/Keystore + AES-GCM encryption and biometric unlock.</Text>
            <Pressable onPress={() => setLocked(true)} style={styles.primaryBtn}><Lock size={14} color="#fff" /><Text style={styles.primaryBtnText}>Lock Vault Now</Text></Pressable>

            <View style={{ height: 1, backgroundColor: isLight ? '#e2e8f0' : '#27272a', marginVertical: 4 }} />
            <Text style={[styles.shelfTitle, { color: isLight ? '#0f172a' : '#f4f4f5', fontSize: 14 }]}>Change 4-Digit PIN</Text>
            <TextInput
              value={newPin}
              onChangeText={(t) => setNewPin(t.replace(/\D/g, '').slice(0, 4))}
              placeholder="New 4-digit PIN"
              placeholderTextColor="#94a3b8"
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              style={[styles.input, { color: isLight ? '#0f172a' : '#f4f4f5', marginTop: 0 }]}
            />
            <Pressable
              onPress={async () => {
                if (!/^\d{4}$/.test(newPin)) {
                  setToast('Enter a valid 4-digit PIN.');
                  setTimeout(() => setToast(''), 1800);
                  return;
                }
                await setVaultPin(newPin);
                setNewPin('');
                setToast('PIN updated securely.');
                setTimeout(() => setToast(''), 1800);
              }}
              style={styles.primaryBtn}
            >
              <ShieldCheck size={14} color="#fff" />
              <Text style={styles.primaryBtnText}>Save PIN</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Bottom Tab Bar */}
      <View style={[styles.bottomNav, { backgroundColor: isLight ? '#ffffff' : '#0b0c10', borderColor: isLight ? '#e2e8f0' : '#27272a' }]}>
        <Pressable onPress={() => setActiveTab('folders')} style={styles.center}>
          <FolderIcon size={20} color={activeTab === 'folders' ? '#3b82f6' : '#94a3b8'} />
          <Text style={{ fontSize: 11, color: activeTab === 'folders' ? '#3b82f6' : '#94a3b8' }}>Folders</Text>
        </Pressable>
        <Pressable onPress={() => { setAddShelfId('identity'); setAddOpen(true); }} style={styles.fab}>
          <Plus size={24} color="#ffffff" />
        </Pressable>
        <Pressable onPress={() => setActiveTab('privacy')} style={styles.center}>
          <ShieldCheck size={20} color={activeTab === 'privacy' ? '#3b82f6' : '#94a3b8'} />
          <Text style={{ fontSize: 11, color: activeTab === 'privacy' ? '#3b82f6' : '#94a3b8' }}>Privacy</Text>
        </Pressable>
      </View>

      {/* Add Modal */}
      <Modal visible={addOpen} transparent animationType="slide" onRequestClose={() => setAddOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { backgroundColor: isLight ? '#ffffff' : '#09090b' }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.shelfTitle, { color: isLight ? '#0f172a' : '#f4f4f5' }]}>Add Private Document</Text>
              <Pressable onPress={() => setAddOpen(false)}><X size={18} color="#94a3b8" /></Pressable>
            </View>
            <View style={[styles.rowGap, { marginTop: 12 }]}>
              <Pressable onPress={pickMedia} style={[styles.primaryBtn, styles.flex1]}><Upload size={14} color="#fff" /><Text style={styles.primaryBtnText}>Photo / Scan</Text></Pressable>
              <Pressable onPress={pickPdf} style={[styles.secondaryBtn, styles.flex1]}><FileText size={14} color="#f59e0b" /><Text style={{ color: '#f59e0b', fontWeight: '600', fontSize: 12 }}>Pick PDF</Text></Pressable>
            </View>
            <TextInput value={newTitle} onChangeText={setNewTitle} placeholder="Title (e.g. Aadhaar Front)" placeholderTextColor="#94a3b8" style={[styles.input, { color: isLight ? '#0f172a' : '#f4f4f5' }]} />
            <TextInput value={newRef} onChangeText={setNewRef} placeholder="Reference / ID (optional)" placeholderTextColor="#94a3b8" style={[styles.input, { color: isLight ? '#0f172a' : '#f4f4f5' }]} />
            <View style={[styles.rowGap, { flexWrap: 'wrap' }]}>
              {DOC_TYPES.map(t => (
                <Pressable key={t} onPress={() => setNewType(t)} style={[styles.chip, { backgroundColor: newType === t ? '#2563eb' : '#27272a' }]}>
                  <Text style={{ color: '#fff', fontSize: 11 }}>{t}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Grid Modal */}
      <Modal visible={Boolean(gridShelfId)} transparent animationType="slide" onRequestClose={() => setGridShelfId(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { height: '82%', backgroundColor: isLight ? '#ffffff' : '#09090b' }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.shelfTitle, { color: isLight ? '#0f172a' : '#f4f4f5' }]}>
                {SHELVES.find(s => s.id === gridShelfId)?.label}
              </Text>
              <Pressable onPress={() => setGridShelfId(null)}><X size={18} color="#94a3b8" /></Pressable>
            </View>
            <FlatList
              data={filteredDocs.filter(d => d.shelfId === gridShelfId)}
              numColumns={3}
              keyExtractor={item => item.id}
              contentContainerStyle={{ gap: 8, paddingTop: 12 }}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => { setGridShelfId(null); setViewerDoc(item); }}
                  style={[styles.gridTile, { backgroundColor: isLight ? '#f1f5f9' : '#18181b' }]}
                >
                  {item.uri && item.mimeType !== 'application/pdf' ? (
                    <Image source={{ uri: item.uri }} style={{ width: '100%', height: 74, borderRadius: 6 }} blurRadius={maskThumbs ? 12 : 0} />
                  ) : (
                    <View style={[styles.center, { height: 74, backgroundColor: item.accent || '#27272a', borderRadius: 6 }]}>
                      <FileText size={20} color="#fff" />
                    </View>
                  )}
                  <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '600', color: isLight ? '#0f172a' : '#f4f4f5', marginTop: 4 }}>{item.title}</Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Viewer Modal */}
      <Modal visible={Boolean(viewerDoc)} transparent animationType="fade" onRequestClose={() => setViewerDoc(null)}>
        <View style={styles.modalBackdrop}>
          {viewerDoc && (
            <View style={[styles.sheet, { backgroundColor: isLight ? '#ffffff' : '#09090b', gap: 12 }]}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#3b82f6' }}>{viewerDoc.docType}</Text>
                  <Text style={[styles.shelfTitle, { color: isLight ? '#0f172a' : '#f4f4f5' }]}>{viewerDoc.title}</Text>
                </View>
                <Pressable onPress={() => setViewerDoc(null)}><X size={18} color="#94a3b8" /></Pressable>
              </View>

              <View style={[styles.center, { height: 220, backgroundColor: '#111827', borderRadius: 16, overflow: 'hidden' }]}>
                {viewerDoc.uri && viewerDoc.mimeType !== 'application/pdf' ? (
                  <Image
                    source={{ uri: viewerDoc.uri }}
                    blurRadius={maskThumbs && !revealRef ? 16 : 0}
                    style={{ width: 220, height: 190, resizeMode: 'contain', transform: [{ scale: zoom }, { rotate: `${rotation}deg` }] }}
                  />
                ) : (
                  <View style={styles.center}>
                    <FileText size={40} color="#f59e0b" />
                    <Text style={{ color: '#e5e7eb', fontSize: 12, marginTop: 6 }}>{viewerDoc.fileName}</Text>
                  </View>
                )}
              </View>

              <View style={styles.rowBetween}>
                <View style={styles.rowGap}>
                  <Pressable onPress={() => setZoom(z => Math.max(0.6, +(z - 0.25).toFixed(2)))} style={styles.iconBtn}><ZoomOut size={15} color="#94a3b8" /></Pressable>
                  <Text style={styles.mutedCaption}>{Math.round(zoom * 100)}%</Text>
                  <Pressable onPress={() => setZoom(z => Math.min(2.5, +(z + 0.25).toFixed(2)))} style={styles.iconBtn}><ZoomIn size={15} color="#94a3b8" /></Pressable>
                  <Pressable onPress={() => setRotation(r => (r + 90) % 360)} style={styles.iconBtn}><RotateCw size={15} color="#94a3b8" /></Pressable>
                </View>
                <Pressable onPress={() => setRevealRef(r => !r)} style={styles.iconBtn}>
                  {revealRef ? <EyeOff size={15} color="#3b82f6" /> : <Eye size={15} color="#3b82f6" />}
                </Pressable>
              </View>

              <View style={[styles.rowBetween, { padding: 10, borderRadius: 12, backgroundColor: isLight ? '#f1f5f9' : '#18181b' }]}>
                <Text style={{ fontSize: 12, color: isLight ? '#0f172a' : '#e4e4e7' }}>{maskReference(viewerDoc.reference, revealRef)}</Text>
                <Copy size={15} color="#3b82f6" />
              </View>

              <View style={styles.rowBetween}>
                <Pressable
                  onPress={() => {
                    const idx = SHELVES.findIndex(s => s.id === viewerDoc.shelfId);
                    const nextShelf = SHELVES[(idx + 1) % SHELVES.length];
                    const next = docs.map(d => (d.id === viewerDoc.id ? { ...d, shelfId: nextShelf.id } : d));
                    persistDocs(next);
                    setViewerDoc({ ...viewerDoc, shelfId: nextShelf.id });
                    showToast(`Moved to ${nextShelf.label}`);
                  }}
                  style={styles.smallBtn}
                >
                  <View style={styles.rowGap}><ArrowRightLeft size={13} color="#3b82f6" /><Text style={styles.smallBtnText}>Cycle Shelf</Text></View>
                </Pressable>
                <HoldToDeleteButton
                  isLight={isLight}
                  onConfirm={() => {
                    persistDocs(docs.filter(d => d.id !== viewerDoc.id));
                    setViewerDoc(null);
                    showToast('Document removed from vault');
                  }}
                />
              </View>
            </View>
          )}
        </View>
      </Modal>
      </SafeAreaView>
  );
}

const { width: SCREEN_W } = Dimensions.get('window');

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10, borderBottomWidth: 1 },
  brandBadge: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center' },
  brandTitle: { fontSize: 16, fontWeight: '700' },
  mutedCaption: { fontSize: 11, color: '#94a3b8' },
  iconBtn: { padding: 8, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(148,163,184,0.25)' },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  modeBtn: { paddingHorizontal: 10, paddingVertical: 9, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(148,163,184,0.25)' },
  chip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, marginRight: 6 },
  toast: { padding: 10, borderRadius: 12, backgroundColor: '#2563eb' },
  shelfCard: { borderRadius: 18, borderWidth: 1, padding: 14 },
  shelfTitle: { fontSize: 14, fontWeight: '700' },
  smallBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: 'rgba(59,130,246,0.15)' },
  smallBtnText: { color: '#60a5fa', fontSize: 11, fontWeight: '600' },
  listRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 14, borderWidth: 1 },
  bottomNav: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1 },
  fab: { width: 52, height: 52, borderRadius: 18, backgroundColor: '#2563eb', alignItems: 'center', justifyContent: 'center', marginTop: -24 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.65)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18 },
  input: { borderWidth: 1, borderColor: 'rgba(148,163,184,0.3)', borderRadius: 12, padding: 10, marginTop: 10, fontSize: 12 },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#2563eb', padding: 11, borderRadius: 12 },
  primaryBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  secondaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: 'rgba(245,158,11,0.15)', padding: 11, borderRadius: 12 },
  gridTile: { width: (SCREEN_W - 56) / 3, marginRight: 8, padding: 6, borderRadius: 10 },
  holdBtn: { overflow: 'hidden', borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 },
  holdBtnText: { color: '#fb7185', fontSize: 12, fontWeight: '700' },
  lockCard: { width: '88%', borderRadius: 24, borderWidth: 1, padding: 24 },
  title: { fontSize: 20, fontWeight: '700' },
  subtitle: { fontSize: 12, textAlign: 'center', marginTop: 4 },
  pinDots: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 8 },
  pinDot: { width: 14, height: 14, borderRadius: 7 },
  errorText: { color: '#f43f5e', fontSize: 12, textAlign: 'center', height: 20, marginBottom: 8 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginBottom: 14 },
  keyBtn: { width: '30%', height: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});




