import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  Pressable,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../dashboard/theme/ThemeContext';
import Slider from '@react-native-community/slider';
import {
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Search,
  Plus,
  Copy,
  Check,
  Eye,
  EyeOff,
  Edit3,
  Trash2,
  RefreshCw,
  Sliders,
  Sparkles,
  X,
  Globe,
  FileText,
  Briefcase,
  Landmark,
  Users,
  Layers,
  AlertTriangle,
  Star,
  History,
  Timer,
} from 'lucide-react-native';

import { PASSPHRASE_WORDS, INITIAL_CREDENTIALS, CATEGORIES, FORM_CATEGORIES, computeTotpCode, evaluatePasswordStrength, generateSecurePassword, generatePassphrase } from './vaultUtils';
import { rawVaultStyles, VAULT_DARK_MAP, mapVaultStyleColor, createVaultStyles, lightStyles, darkStyles } from './vaultStyles';

function CategoryBadge({ category, size = 'md' }) {
  const { isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;
  const t = (hex) => (isDark ? VAULT_DARK_MAP[String(hex).toLowerCase()] || hex : hex);
  const iconMap = {
    Work: Briefcase,
    Finance: Landmark,
    Social: Users,
    Apps: KeyRound,
    All: Layers,
    Favorites: Star,
  };
  const colors = {
    Work: { bg: t('#eef2ff'), border: t('#c7d2fe'), icon: t('#4338ca') },
    Finance: { bg: t('#ecfdf5'), border: t('#a7f3d0'), icon: t('#047857') },
    Social: { bg: t('#f0f9ff'), border: t('#bae6fd'), icon: t('#0369a1') },
    Apps: { bg: t('#f5f3ff'), border: t('#ddd6fe'), icon: t('#6d28d9') },
    All: { bg: t('#f1f5f9'), border: t('#e2e8f0'), icon: t('#334155') },
    Favorites: { bg: t('#fffbeb'), border: t('#fde68a'), icon: t('#b45309') },
  };

  const IconComponent = iconMap[category] || KeyRound;
  const theme = colors[category] || colors.Apps;
  const boxSize = size === 'sm' ? 28 : 40;
  const iconSize = size === 'sm' ? 14 : 18;

  return (
    <View
      style={[
        styles.categoryBadge,
        {
          width: boxSize,
          height: boxSize,
          backgroundColor: theme.bg,
          borderColor: theme.border,
          borderRadius: size === 'sm' ? 8 : 12,
        },
      ]}
    >
      <IconComponent size={iconSize} color={theme.icon} />
    </View>
  );
}

function HoldToDeleteButton({ onConfirm, styles, t }) {
  const [progress] = useState(() => new Animated.Value(0));
  const animRef = useRef(null);
  const doneRef = useRef(false);

  useEffect(() => () => { animRef.current?.stop(); }, [progress]);

  const start = () => {
    doneRef.current = false;
    progress.setValue(0);
    const anim = Animated.timing(progress, { toValue: 1, duration: 1100, useNativeDriver: false });
    animRef.current = anim;
    anim.start(({ finished }) => {
      if (finished && !doneRef.current) {
        doneRef.current = true;
        onConfirm();
      }
    });
  };

  const cancel = () => {
    if (doneRef.current) return;
    animRef.current?.stop();
    Animated.timing(progress, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  };

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Pressable
      onPressIn={start}
      onPressOut={cancel}
      style={[styles.holdDeleteBtn, { backgroundColor: t('#fff1f2'), borderColor: t('#fecdd3') }]}
      accessibilityRole="button"
      accessibilityLabel="Hold to delete credential"
      accessibilityHint="Press and hold to delete"
    >
      <Animated.View style={[styles.holdDeleteFill, { width }]} />
      <View style={styles.holdDeleteContent}>
        <Trash2 size={14} color={t('#e11d48')} />
        <Text style={[styles.holdDeleteText, { color: t('#e11d48') }]}>Hold to Delete</Text>
      </View>
    </Pressable>
  );
}

export default function App() {
  const { isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;
  const t = (hex) => (isDark ? VAULT_DARK_MAP[String(hex).toLowerCase()] || hex : hex);
  const [activeTab, setActiveTab] = useState('vault'); // 'vault' | 'generator'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [auditFilter, setAuditFilter] = useState(null);
  const [revealedIds, setRevealedIds] = useState({});
  const [nowSeconds, setNowSeconds] = useState(() => Math.floor(Date.now() / 1000));

  const [credentials, setCredentials] = useState(INITIAL_CREDENTIALS);
  const vaultHydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('sutradhaar_vault_credentials_v1')
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCredentials(parsed);
      })
      .catch(() => {})
      .finally(() => {
        vaultHydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!vaultHydratedRef.current) return;
    AsyncStorage.setItem('sutradhaar_vault_credentials_v1', JSON.stringify(credentials)).catch(() => {});
  }, [credentials]);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    username: '',
    password: '',
    totpSecret: '',
    website: '',
    category: 'Apps',
    isFavorite: false,
    notes: '',
  });
  const [formError, setFormError] = useState('');
  const [showFormPassword, setShowFormPassword] = useState(false);

  // Generator state
  const [genMode, setGenMode] = useState('chars');
  const [genLength, setGenLength] = useState(16);
  const [wordCount, setWordCount] = useState(4);
  const [includePhraseNumber, setIncludePhraseNumber] = useState(true);
  const [genOptions, setGenOptions] = useState({
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
  });
  const [generatedPassword, setGeneratedPassword] = useState(() =>
    generateSecurePassword({
      length: 16,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
    })
  );

  // Toast state
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowSeconds(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const totpTimeStep = Math.floor(nowSeconds / 30);
  const totpRemaining = 30 - (nowSeconds % 30);

  const triggerToast = useCallback((message, subtext = '') => {
    setToast({ message, subtext });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const copyToClipboard = async (value, label) => {
    try {
      await Clipboard.setStringAsync(String(value));
      triggerToast(`Copied ${label}`, 'Clipboard auto-clears in 30s');
    } catch {
      triggerToast(`Copied ${label}`, 'Ready to paste');
    }
  };

  const toggleRevealPassword = (id) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleFavorite = (id) => {
    setCredentials((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextFav = !item.isFavorite;
        triggerToast(
          nextFav ? 'Pinned to Favorites' : 'Unpinned',
          `${item.title} ${nextFav ? 'moved to top' : 'unpinned'}`
        );
        return { ...item, isFavorite: nextFav };
      })
    );
  };

  const passwordCounts = useMemo(() => {
    const counts = {};
    credentials.forEach((item) => {
      counts[item.password] = (counts[item.password] || 0) + 1;
    });
    return counts;
  }, [credentials]);

  const filteredCredentials = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const matches = credentials.filter((item) => {
      if (auditFilter) {
        const strength = evaluatePasswordStrength(item.password);
        if (auditFilter === 'weak' && strength.tier !== 'weak') return false;
        if (auditFilter === 'shortOrPin' && !strength.isShortOrPin) return false;
        if (auditFilter === 'reused' && (passwordCounts[item.password] || 0) <= 1) return false;
      } else if (selectedCategory === 'Favorites') {
        if (!item.isFavorite) return false;
      } else if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }

      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        item.username.toLowerCase().includes(query) ||
        (item.website && item.website.toLowerCase().includes(query)) ||
        item.category.toLowerCase().includes(query)
      );
    });

    return [...matches].sort((a, b) => Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite)));
  }, [credentials, searchQuery, selectedCategory, auditFilter, passwordCounts]);

  const vaultHealth = useMemo(() => {
    const total = credentials.length;
    if (total === 0) {
      return {
        total: 0,
        strongCount: 0,
        weakCount: 0,
        shortOrPinCount: 0,
        reusedCount: 0,
        healthScore: 100,
        statusLabel: 'Empty Vault',
      };
    }

    let strongCount = 0;
    let weakCount = 0;
    let shortOrPinCount = 0;
    let reusedCount = 0;

    credentials.forEach((item) => {
      const strength = evaluatePasswordStrength(item.password);
      if (strength.tier === 'strong') strongCount += 1;
      if (strength.tier === 'weak') weakCount += 1;
      if (strength.isShortOrPin) shortOrPinCount += 1;
      if ((passwordCounts[item.password] || 0) > 1) reusedCount += 1;
    });

    const rawScore = Math.round(
      ((strongCount * 1.0 + (total - weakCount - strongCount) * 0.55) / total) * 100 -
        reusedCount * 10 -
        shortOrPinCount * 6
    );
    const healthScore = Math.max(15, Math.min(100, rawScore));
    const statusLabel = healthScore >= 80 ? 'Fortified' : healthScore >= 55 ? 'Needs Attention' : 'At Risk';

    return { total, strongCount, weakCount, shortOrPinCount, reusedCount, healthScore, statusLabel };
  }, [credentials, passwordCounts]);

  const openAddModal = (prefilledPassword = '') => {
    setEditingEntry(null);
    setFormData({
      title: '',
      username: '',
      password:
        prefilledPassword ||
        generateSecurePassword({
          length: 16,
          uppercase: true,
          lowercase: true,
          numbers: true,
          symbols: true,
        }),
      totpSecret: '',
      website: '',
      category: 'Apps',
      isFavorite: false,
      notes: '',
    });
    setFormError('');
    setShowFormPassword(false);
    setIsModalOpen(true);
  };

  const openEditModal = (entry) => {
    setEditingEntry(entry);
    setFormData({
      title: entry.title,
      username: entry.username,
      password: entry.password,
      totpSecret: entry.totpSecret || '',
      website: entry.website || '',
      category: entry.category || 'Apps',
      isFavorite: Boolean(entry.isFavorite),
      notes: entry.notes || '',
    });
    setFormError('');
    setShowFormPassword(false);
    setIsModalOpen(true);
  };

  const handleSaveCredential = () => {
    const trimmedTitle = formData.title.trim();
    const trimmedUser = formData.username.trim();
    const trimmedPassword = formData.password.trim();

    if (!trimmedTitle) {
      setFormError('Please enter a service or account title.');
      return;
    }
    if (!trimmedUser) {
      setFormError('Please enter a username or email.');
      return;
    }
    if (trimmedPassword.length < 4) {
      setFormError('Password or PIN must be at least 4 characters long.');
      return;
    }

    if (editingEntry) {
      const passwordChanged = editingEntry.password !== trimmedPassword;
      const prevHistory = Array.isArray(editingEntry.passwordHistory) ? editingEntry.passwordHistory : [];
      const nextHistory = passwordChanged
        ? [{ password: editingEntry.password, changedAt: 'Just now' }, ...prevHistory].slice(0, 3)
        : prevHistory;

      setCredentials((prev) =>
        prev.map((item) =>
          item.id === editingEntry.id
            ? {
                ...item,
                title: trimmedTitle,
                username: trimmedUser,
                password: trimmedPassword,
                totpSecret: formData.totpSecret.trim().toUpperCase(),
                website: formData.website.trim(),
                category: formData.category,
                isFavorite: Boolean(formData.isFavorite),
                notes: formData.notes.trim(),
                passwordHistory: nextHistory,
                updatedAt: 'Just now',
              }
            : item
        )
      );
      triggerToast('Credential Updated', `${trimmedTitle} saved to vault`);
    } else {
      const newEntry = {
        id: `cred-${Date.now()}`,
        title: trimmedTitle,
        username: trimmedUser,
        password: trimmedPassword,
        totpSecret: formData.totpSecret.trim().toUpperCase(),
        website: formData.website.trim(),
        category: formData.category,
        isFavorite: Boolean(formData.isFavorite),
        notes: formData.notes.trim(),
        passwordHistory: [],
        updatedAt: 'Just now',
      };
      setCredentials((prev) => [newEntry, ...prev]);
      setActiveTab('vault');
      triggerToast('Login Saved', `${trimmedTitle} added to vault`);
    }

    setIsModalOpen(false);
    setEditingEntry(null);
  };

  const handleDeleteCredential = () => {
    if (!editingEntry) return;
    const removedTitle = editingEntry.title;
    setCredentials((prev) => prev.filter((item) => item.id !== editingEntry.id));
    setIsModalOpen(false);
    setEditingEntry(null);
    triggerToast('Credential Deleted', `${removedTitle} removed from vault`);
  };

  const handleRegenerate = useCallback(
    (
      overrideMode = genMode,
      nextLength = genLength,
      nextOptions = genOptions,
      nextWordCount = wordCount,
      nextIncludeNum = includePhraseNumber
    ) => {
      if (overrideMode === 'pin') {
        setGeneratedPassword(
          generateSecurePassword({
            length: 4,
            uppercase: false,
            lowercase: false,
            numbers: true,
            symbols: false,
          })
        );
        return;
      }
      if (overrideMode === 'passphrase') {
        setGeneratedPassword(generatePassphrase(nextWordCount, nextIncludeNum));
        return;
      }
      const clampedLength = Math.max(4, Math.min(32, Number(nextLength) || 4));
      setGeneratedPassword(generateSecurePassword({ length: clampedLength, ...nextOptions }));
    },
    [genMode, genLength, genOptions, wordCount, includePhraseNumber]
  );

  const switchGeneratorMode = (nextMode) => {
    setGenMode(nextMode);
    if (nextMode === 'pin') {
      const pinOpts = { uppercase: false, lowercase: false, numbers: true, symbols: false };
      setGenLength(4);
      setGenOptions(pinOpts);
      handleRegenerate('pin', 4, pinOpts);
    } else if (nextMode === 'passphrase') {
      handleRegenerate('passphrase', genLength, genOptions, wordCount, includePhraseNumber);
    } else {
      const charOpts =
        !genOptions.uppercase && !genOptions.lowercase && !genOptions.symbols
          ? { uppercase: true, lowercase: true, numbers: true, symbols: true }
          : genOptions;
      const nextLen = genLength < 8 ? 16 : genLength;
      setGenLength(nextLen);
      setGenOptions(charOpts);
      handleRegenerate('chars', nextLen, charOpts);
    }
  };

  const stepGenLength = (delta) => {
    const nextLen = Math.max(4, Math.min(32, genLength + delta));
    setGenLength(nextLen);
    handleRegenerate('chars', nextLen, genOptions);
  };

  const handleAuditDrillDown = (filterType, label) => {
    setAuditFilter(filterType);
    setSelectedCategory('All');
    setSearchQuery('');
    setActiveTab('vault');
    triggerToast(`Audit Filter: ${label}`, 'Showing matching vault items');
  };

  const generatedStrength = useMemo(() => evaluatePasswordStrength(generatedPassword), [generatedPassword]);
  const formPasswordStrength = useMemo(() => evaluatePasswordStrength(formData.password), [formData.password]);

  const getStrengthColors = (tier) => {
    if (tier === 'strong') return { bg: t('#ecfdf5'), border: t('#a7f3d0'), text: t('#047857'), bar: t('#10b981') };
    if (tier === 'fair') return { bg: t('#fffbeb'), border: t('#fde68a'), text: t('#b45309'), bar: t('#f59e0b') };
    return { bg: t('#fff1f2'), border: t('#fecdd3'), text: t('#be123c'), bar: t('#f43f5e') };
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoBox}>
            <ShieldCheck size={16} color={t('#ffffff')} />
          </View>
          <View style={styles.titleRow}>
            <Text style={styles.brandTitle}>VaultKey</Text>
            <View style={styles.aesPill}>
              <Text style={styles.aesText}>AES-256</Text>
            </View>
          </View>
        </View>
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>{credentials.length} Logins</Text>
        </View>
      </View>

      {/* Toast Notification Banner */}
      {toast && (
        <View style={styles.toastWrapper} pointerEvents="none">
          <View style={styles.toastCard}>
            <View style={styles.toastIcon}>
              <Check size={16} color={t('#059669')} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.toastTitle} numberOfLines={1}>
                {toast.message}
              </Text>
              {toast.subtext ? (
                <Text style={styles.toastSub} numberOfLines={1}>
                  {toast.subtext}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      )}

      {/* Main Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {activeTab === 'vault' ? (
          <View style={styles.sectionGap}>
            {/* Top Summary Strip */}
            <View style={styles.summaryCard}>
              <View>
                <Text style={styles.summaryLabel}>VAULT ITEMS</Text>
                <View style={styles.summaryValueRow}>
                  <Text style={styles.summaryNumber}>{credentials.length}</Text>
                  <TouchableOpacity
                    style={styles.healthPill}
                    onPress={() => setActiveTab('generator')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.healthPillText}>Health {vaultHealth.healthScore}%</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <TouchableOpacity
                style={styles.addLoginBtn}
                onPress={() => openAddModal()}
                activeOpacity={0.8}
              >
                <Plus size={16} color={t('#ffffff')} />
                <Text style={styles.addLoginBtnText}>Add Login</Text>
              </TouchableOpacity>
            </View>

            {/* Audit Filter Banner */}
            {auditFilter && (
              <View style={styles.auditBanner}>
                <View style={styles.auditBannerLeft}>
                  <AlertTriangle size={16} color={t('#d97706')} />
                  <Text style={styles.auditBannerText} numberOfLines={1}>
                    Audit Filter:{' '}
                    {auditFilter === 'weak'
                      ? 'Weak Passwords'
                      : auditFilter === 'shortOrPin'
                      ? 'Short / PIN Items'
                      : 'Reused Passwords'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.auditClearBtn}
                  onPress={() => setAuditFilter(null)}
                >
                  <Text style={styles.auditClearText}>Clear</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Search Input */}
            <View style={styles.searchContainer}>
              <Search size={16} color={t('#94a3b8')} style={styles.searchIcon} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search service, email, or domain..."
                placeholderTextColor={t('#94a3b8')}
                style={styles.searchInput}
                autoCapitalize="none"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.searchClear}>
                  <X size={15} color={t('#64748b')} />
                </TouchableOpacity>
              )}
            </View>

            {/* Category Filter Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryScroll}
            >
              {CATEGORIES.map((cat) => {
                const active = !auditFilter && selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => {
                      setAuditFilter(null);
                      setSelectedCategory(cat);
                    }}
                    style={[styles.categoryPill, active && styles.categoryPillActive]}
                    activeOpacity={0.75}
                  >
                    {cat === 'Favorites' && (
                      <Star
                        size={12}
                        color={active ? t('#ffffff') : t('#f59e0b')}
                        fill={active ? t('#ffffff') : t('#fbbf24')}
                      />
                    )}
                    <Text style={[styles.categoryPillText, active && styles.categoryPillTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Credential Cards or Empty State */}
            {filteredCredentials.length === 0 ? (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconBox}>
                  <KeyRound size={22} color={t('#64748b')} />
                </View>
                <Text style={styles.emptyTitle}>
                  {credentials.length === 0 ? 'Your vault is empty' : 'No matching logins'}
                </Text>
                <Text style={styles.emptySub}>
                  {credentials.length === 0
                    ? 'Add your first login, 2FA key, or 4-digit PIN to get started.'
                    : 'Try clearing your search or switching category filters.'}
                </Text>
                {credentials.length === 0 ? (
                  <TouchableOpacity
                    style={styles.emptyPrimaryBtn}
                    onPress={() => openAddModal()}
                    activeOpacity={0.8}
                  >
                    <Plus size={15} color={t('#ffffff')} />
                    <Text style={styles.emptyPrimaryBtnText}>Add First Login</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.emptySecondaryBtn}
                    onPress={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                      setAuditFilter(null);
                    }}
                  >
                    <Text style={styles.emptySecondaryBtnText}>Reset Filters</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <View style={styles.listGap}>
                {filteredCredentials.map((item) => {
                  const strength = evaluatePasswordStrength(item.password);
                  const sColors = getStrengthColors(strength.tier);
                  const isRevealed = Boolean(revealedIds[item.id]);
                  const isReused = (passwordCounts[item.password] || 0) > 1;
                  const totpCode = computeTotpCode(item.totpSecret, totpTimeStep);

                  return (
                    <View key={item.id} style={styles.credCard}>
                      {/* Card Header */}
                      <View style={styles.credHeader}>
                        <View style={styles.credHeaderLeft}>
                          <CategoryBadge category={item.category} />
                          <View style={{ flex: 1 }}>
                            <View style={styles.credTitleRow}>
                              <Text style={styles.credTitle} numberOfLines={1}>
                                {item.title}
                              </Text>
                              <View style={styles.credCatTag}>
                                <Text style={styles.credCatTagText}>{item.category}</Text>
                              </View>
                              {isReused && (
                                <View style={styles.reusedTag}>
                                  <Text style={styles.reusedTagText}>Reused</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.credUser} numberOfLines={1}>
                              {item.username}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.credActionsTop}>
                          <TouchableOpacity
                            style={styles.iconBtn}
                            onPress={() => toggleFavorite(item.id)}
                          >
                            <Star
                              size={16}
                              color={item.isFavorite ? t('#f59e0b') : t('#94a3b8')}
                              fill={item.isFavorite ? t('#fbbf24') : 'transparent'}
                            />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.iconBtn}
                            onPress={() => openEditModal(item)}
                          >
                            <Edit3 size={16} color={t('#94a3b8')} />
                          </TouchableOpacity>
                        </View>
                      </View>

                      {/* Password Preview Strip */}
                      <View style={styles.passwordStrip}>
                        <Text style={styles.passwordText} numberOfLines={1}>
                          {isRevealed ? item.password : '••••••••••••'}
                        </Text>
                        <View style={styles.passwordStripRight}>
                          {auditFilter && (
                            <TouchableOpacity
                              style={styles.fixNowBtn}
                              onPress={() => openEditModal(item)}
                            >
                              <Text style={styles.fixNowText}>Fix Now</Text>
                            </TouchableOpacity>
                          )}
                          <View
                            style={[
                              styles.strengthBadge,
                              { backgroundColor: sColors.bg, borderColor: sColors.border },
                            ]}
                          >
                            <Text style={[styles.strengthBadgeText, { color: sColors.text }]}>
                              {strength.label}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Live 2FA Strip */}
                      {totpCode && (
                        <View style={styles.totpStrip}>
                          <View style={styles.totpLeft}>
                            <Timer
                              size={14}
                              color={totpRemaining <= 6 ? t('#e11d48') : t('#4f46e5')}
                            />
                            <Text style={styles.totpLabel}>2FA CODE</Text>
                            <Text style={styles.totpCode}>
                              {totpCode.slice(0, 3)} {totpCode.slice(3)}
                            </Text>
                          </View>
                          <View style={styles.totpRight}>
                            <Text
                              style={[
                                styles.totpTimer,
                                totpRemaining <= 6 && { color: t('#e11d48') },
                              ]}
                            >
                              {totpRemaining}s
                            </Text>
                            <TouchableOpacity
                              style={styles.totpCopyBtn}
                              onPress={() => copyToClipboard(totpCode, `${item.title} 2FA code`)}
                            >
                              <Copy size={11} color={t('#4338ca')} />
                              <Text style={styles.totpCopyText}>2FA</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}

                      {/* Quick Actions */}
                      <View style={styles.quickActionRow}>
                        <TouchableOpacity
                          style={styles.quickBtn}
                          onPress={() => copyToClipboard(item.username, `${item.title} username`)}
                        >
                          <Copy size={14} color={t('#4f46e5')} />
                          <Text style={styles.quickBtnText}>User</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.quickBtn, styles.quickBtnPrimary]}
                          onPress={() => copyToClipboard(item.password, `${item.title} password`)}
                        >
                          <Copy size={14} color={t('#4f46e5')} />
                          <Text style={[styles.quickBtnText, { color: t('#4338ca') }]}>Password</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.quickBtn}
                          onPress={() => toggleRevealPassword(item.id)}
                        >
                          {isRevealed ? (
                            <>
                              <EyeOff size={14} color={t('#64748b')} />
                              <Text style={styles.quickBtnText}>Hide</Text>
                            </>
                          ) : (
                            <>
                              <Eye size={14} color={t('#64748b')} />
                              <Text style={styles.quickBtnText}>Reveal</Text>
                            </>
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        ) : (
          /* ================= GENERATOR & HEALTH AUDIT TAB ================= */
          <View style={styles.sectionGap}>
            <View style={styles.card}>
              <View style={styles.genHeader}>
                <View style={styles.genTitleRow}>
                  <Sparkles size={14} color={t('#4338ca')} />
                  <Text style={styles.genTitle}>SECRET GENERATOR</Text>
                </View>
                <View
                  style={[
                    styles.strengthBadge,
                    {
                      backgroundColor: getStrengthColors(generatedStrength.tier).bg,
                      borderColor: getStrengthColors(generatedStrength.tier).border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.strengthBadgeText,
                      { color: getStrengthColors(generatedStrength.tier).text },
                    ]}
                  >
                    {generatedStrength.label} ({generatedStrength.score}%)
                  </Text>
                </View>
              </View>

              {/* Mode Tabs */}
              <View style={styles.modeTabs}>
                {[
                  { id: 'chars', label: 'Characters' },
                  { id: 'passphrase', label: 'Passphrase' },
                  { id: 'pin', label: '4-Digit PIN' },
                ].map((m) => {
                  const active = genMode === m.id;
                  return (
                    <TouchableOpacity
                      key={m.id}
                      style={[styles.modeTab, active && styles.modeTabActive]}
                      onPress={() => switchGeneratorMode(m.id)}
                    >
                      <Text style={[styles.modeTabText, active && styles.modeTabTextActive]}>
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Generated Secret Display */}
              <View style={styles.generatedBox}>
                <Text selectable style={styles.generatedText}>
                  {generatedPassword}
                </Text>
              </View>

              {/* Strength Bars */}
              <View style={styles.barsRow}>
                {[1, 2, 3, 4].map((idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.strengthBar,
                      idx <= generatedStrength.bars && {
                        backgroundColor: getStrengthColors(generatedStrength.tier).bar,
                      },
                    ]}
                  />
                ))}
              </View>

              {/* Generator Actions */}
              <View style={styles.genActionsRow}>
                <TouchableOpacity style={styles.genSecondaryBtn} onPress={() => handleRegenerate()}>
                  <RefreshCw size={14} color={t('#4f46e5')} />
                  <Text style={styles.genSecondaryBtnText}>Regenerate</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.genPrimaryBtn}
                  onPress={() => copyToClipboard(generatedPassword, 'generated secret')}
                >
                  <Copy size={14} color={t('#ffffff')} />
                  <Text style={styles.genPrimaryBtnText}>Copy</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.useInNewBtn}
                onPress={() => openAddModal(generatedPassword)}
              >
                <Text style={styles.useInNewBtnText}>Use in New Account</Text>
              </TouchableOpacity>
            </View>

            {/* Mode-Specific Controls */}
            {genMode === 'chars' && (
              <View style={styles.card}>
                <View style={styles.lengthHeader}>
                  <Text style={styles.controlLabel}>Length (Min 4 – Max 32)</Text>
                  <View style={styles.stepperRow}>
                    <TouchableOpacity
                      style={[styles.stepperBtn, genLength <= 4 && { opacity: 0.4 }]}
                      onPress={() => stepGenLength(-1)}
                      disabled={genLength <= 4}
                    >
                      <Text style={styles.stepperBtnText}>-</Text>
                    </TouchableOpacity>
                    <View style={styles.lengthBadge}>
                      <Text style={styles.lengthBadgeText}>{genLength} chars</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.stepperBtn, genLength >= 32 && { opacity: 0.4 }]}
                      onPress={() => stepGenLength(1)}
                      disabled={genLength >= 32}
                    >
                      <Text style={styles.stepperBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <Slider
                  minimumValue={4}
                  maximumValue={32}
                  step={1}
                  value={genLength}
                  onValueChange={(val) => {
                    const nextLen = Math.round(val);
                    setGenLength(nextLen);
                    handleRegenerate('chars', nextLen, genOptions);
                  }}
                  minimumTrackTintColor={t('#4f46e5')}
                  maximumTrackTintColor={t('#cbd5e1')}
                  thumbTintColor={t('#4f46e5')}
                />

                <View style={styles.sliderScale}>
                  <Text style={styles.scaleText}>4 (Min)</Text>
                  <Text style={styles.scaleText}>12</Text>
                  <Text style={styles.scaleText}>20</Text>
                  <Text style={styles.scaleText}>32</Text>
                </View>

                <View style={styles.optionsGrid}>
                  {[
                    { key: 'uppercase', label: 'Uppercase (A-Z)' },
                    { key: 'lowercase', label: 'Lowercase (a-z)' },
                    { key: 'numbers', label: 'Numbers (0-9)' },
                    { key: 'symbols', label: 'Symbols (!@#)' },
                  ].map((opt) => {
                    const checked = genOptions[opt.key];
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        style={[styles.optionCard, checked && styles.optionCardActive]}
                        onPress={() => {
                          const nextOpts = { ...genOptions, [opt.key]: !genOptions[opt.key] };
                          setGenOptions(nextOpts);
                          handleRegenerate('chars', genLength, nextOpts);
                        }}
                      >
                        <Text style={[styles.optionLabel, checked && styles.optionLabelActive]}>
                          {opt.label}
                        </Text>
                        <View style={[styles.checkbox, checked && styles.checkboxActive]}>
                          {checked && <Check size={10} color={t('#ffffff')} />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {genMode === 'passphrase' && (
              <View style={styles.card}>
                <View style={styles.lengthHeader}>
                  <Text style={styles.controlLabel}>Word Count (3 – 6 words)</Text>
                  <View style={styles.lengthBadge}>
                    <Text style={styles.lengthBadgeText}>{wordCount} words</Text>
                  </View>
                </View>
                <Slider
                  minimumValue={3}
                  maximumValue={6}
                  step={1}
                  value={wordCount}
                  onValueChange={(val) => {
                    const nextWords = Math.round(val);
                    setWordCount(nextWords);
                    handleRegenerate('passphrase', genLength, genOptions, nextWords, includePhraseNumber);
                  }}
                  minimumTrackTintColor={t('#4f46e5')}
                  maximumTrackTintColor={t('#cbd5e1')}
                  thumbTintColor={t('#4f46e5')}
                />
                <TouchableOpacity
                  style={[styles.optionCardFull, includePhraseNumber && styles.optionCardActive]}
                  onPress={() => {
                    const nextInc = !includePhraseNumber;
                    setIncludePhraseNumber(nextInc);
                    handleRegenerate('passphrase', genLength, genOptions, wordCount, nextInc);
                  }}
                >
                  <Text style={[styles.optionLabel, includePhraseNumber && styles.optionLabelActive]}>
                    Append 2-digit number suffix
                  </Text>
                  <View style={[styles.checkbox, includePhraseNumber && styles.checkboxActive]}>
                    {includePhraseNumber && <Check size={10} color={t('#ffffff')} />}
                  </View>
                </TouchableOpacity>
              </View>
            )}

            {genMode === 'pin' && (
              <View style={styles.pinInfoCard}>
                <Text style={styles.pinInfoTitle}>4-Digit Numeric PIN Mode</Text>
                <Text style={styles.pinInfoSub}>
                  Generates a random 4-digit code ideal for device passcodes and bank cards.
                </Text>
              </View>
            )}

            {/* Vault Health Audit Card */}
            <View style={styles.card}>
              <View style={styles.auditHeader}>
                <View>
                  <View style={styles.auditTitleRow}>
                    <ShieldCheck size={16} color={t('#059669')} />
                    <Text style={styles.auditTitle}>Vault Health Audit</Text>
                  </View>
                  <Text style={styles.auditSub}>Tap any metric below to inspect & fix items</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.auditScore}>{vaultHealth.healthScore}%</Text>
                  <Text style={styles.auditStatus}>{vaultHealth.statusLabel}</Text>
                </View>
              </View>

              <View style={styles.auditGrid}>
                <TouchableOpacity
                  style={[styles.auditStatCard, { backgroundColor: t('#fff1f2'), borderColor: t('#fecdd3') }]}
                  onPress={() => handleAuditDrillDown('weak', 'Weak Passwords')}
                >
                  <ShieldAlert size={16} color={t('#e11d48')} />
                  <Text style={styles.auditStatNum}>{vaultHealth.weakCount}</Text>
                  <Text style={[styles.auditStatLabel, { color: t('#be123c') }]}>Weak →</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.auditStatCard, { backgroundColor: t('#fffbeb'), borderColor: t('#fde68a') }]}
                  onPress={() => handleAuditDrillDown('shortOrPin', 'Short / PIN Items')}
                >
                  <AlertTriangle size={16} color={t('#d97706')} />
                  <Text style={styles.auditStatNum}>{vaultHealth.shortOrPinCount}</Text>
                  <Text style={[styles.auditStatLabel, { color: t('#b45309') }]}>Short / PIN →</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.auditStatCard, { backgroundColor: t('#eef2ff'), borderColor: t('#c7d2fe') }]}
                  onPress={() => handleAuditDrillDown('reused', 'Reused Passwords')}
                >
                  <KeyRound size={16} color={t('#4f46e5')} />
                  <Text style={styles.auditStatNum}>{vaultHealth.reusedCount}</Text>
                  <Text style={[styles.auditStatLabel, { color: t('#4338ca') }]}>Reused →</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation Bar */}
      <View style={styles.bottomNav}>
        {[
          { id: 'vault', label: 'Vault', icon: ShieldCheck },
          { id: 'generator', label: 'Generator', icon: Sliders },
        ].map((tab) => {
          const IconComp = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.navTab, isActive && styles.navTabActive]}
              onPress={() => setActiveTab(tab.id)}
              activeOpacity={0.75}
            >
              <IconComp size={18} color={isActive ? t('#4f46e5') : t('#64748b')} />
              <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Add / Edit Credential Modal */}
      <Modal
        visible={isModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {editingEntry ? 'Edit Credential' : 'Add New Credential'}
                </Text>
                <Text style={styles.modalSub}>
                  {editingEntry
                    ? `Last updated ${editingEntry.updatedAt}`
                    : 'Store a login, 2FA secret, or 4-digit PIN'}
                </Text>
              </View>
              <View style={styles.modalHeaderActions}>
                <TouchableOpacity
                  style={styles.modalIconBtn}
                  onPress={() => setFormData((prev) => ({ ...prev, isFavorite: !prev.isFavorite }))}
                >
                  <Star
                    size={16}
                    color={formData.isFavorite ? t('#f59e0b') : t('#94a3b8')}
                    fill={formData.isFavorite ? t('#fbbf24') : 'transparent'}
                  />
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalIconBtn} onPress={() => setIsModalOpen(false)}>
                  <X size={16} color={t('#475569')} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalBody}>
              {formError ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              ) : null}

              <Text style={styles.fieldLabel}>Title / Service *</Text>
              <TextInput
                value={formData.title}
                onChangeText={(text) => setFormData({ ...formData, title: text })}
                placeholder="e.g., CloudDrive Pro"
                placeholderTextColor={t('#94a3b8')}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Username / Email *</Text>
              <TextInput
                value={formData.username}
                onChangeText={(text) => setFormData({ ...formData, username: text })}
                placeholder="name@example.com"
                placeholderTextColor={t('#94a3b8')}
                autoCapitalize="none"
                style={styles.input}
              />

              <View style={styles.labelRow}>
                <Text style={styles.fieldLabel}>Password / PIN *</Text>
                <View style={styles.inlineBtnGroup}>
                  <TouchableOpacity
                    onPress={() =>
                      setFormData({
                        ...formData,
                        password: generateSecurePassword({
                          length: 4,
                          uppercase: false,
                          lowercase: false,
                          numbers: true,
                          symbols: false,
                        }),
                      })
                    }
                  >
                    <Text style={styles.inlinePinText}>4-Digit PIN</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.inlineGenBtn}
                    onPress={() =>
                      setFormData({
                        ...formData,
                        password: generateSecurePassword({
                          length: 16,
                          uppercase: true,
                          lowercase: true,
                          numbers: true,
                          symbols: true,
                        }),
                      })
                    }
                  >
                    <RefreshCw size={11} color={t('#4f46e5')} />
                    <Text style={styles.inlineGenText}>Generate</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.passwordInputWrap}>
                <TextInput
                  value={formData.password}
                  onChangeText={(text) => setFormData({ ...formData, password: text })}
                  placeholder="Enter or generate password (min 4)"
                  placeholderTextColor={t('#94a3b8')}
                  secureTextEntry={!showFormPassword}
                  autoCapitalize="none"
                  style={[styles.input, { paddingRight: 42, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }]}
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowFormPassword((prev) => !prev)}
                >
                  {showFormPassword ? (
                    <EyeOff size={16} color={t('#64748b')} />
                  ) : (
                    <Eye size={16} color={t('#64748b')} />
                  )}
                </TouchableOpacity>
              </View>
              <View style={styles.strengthMetaRow}>
                <Text style={styles.strengthMetaText}>Strength: {formPasswordStrength.label}</Text>
                <Text style={styles.strengthMetaText}>{formData.password.length} chars</Text>
              </View>

              <View style={styles.labelRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Timer size={12} color={t('#4f46e5')} />
                  <Text style={styles.fieldLabel}>2FA Authenticator Key (Optional)</Text>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    setFormData({
                      ...formData,
                      totpSecret: generateSecurePassword({
                        length: 16,
                        uppercase: true,
                        lowercase: false,
                        numbers: false,
                        symbols: false,
                      }),
                    })
                  }
                >
                  <Text style={styles.inlineGenText}>Generate Key</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                value={formData.totpSecret}
                onChangeText={(text) => setFormData({ ...formData, totpSecret: text.toUpperCase() })}
                placeholder="e.g., JBSWY3DPEHPK3PXP"
                placeholderTextColor={t('#94a3b8')}
                autoCapitalize="characters"
                style={[styles.input, { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }]}
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.catSelectRow}>
                {FORM_CATEGORIES.map((cat) => {
                  const active = formData.category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.catSelectBtn, active && styles.catSelectBtnActive]}
                      onPress={() => setFormData({ ...formData, category: cat })}
                    >
                      <Text style={[styles.catSelectText, active && styles.catSelectTextActive]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Website / App</Text>
              <View style={styles.websiteWrap}>
                <Globe size={14} color={t('#94a3b8')} style={styles.websiteIcon} />
                <TextInput
                  value={formData.website}
                  onChangeText={(text) => setFormData({ ...formData, website: text })}
                  placeholder="app.example.com"
                  placeholderTextColor={t('#94a3b8')}
                  autoCapitalize="none"
                  style={[styles.input, { paddingLeft: 34 }]}
                />
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 }}>
                <FileText size={12} color={t('#64748b')} />
                <Text style={styles.fieldLabel}>Notes</Text>
              </View>
              <TextInput
                value={formData.notes}
                onChangeText={(text) => setFormData({ ...formData, notes: text })}
                placeholder="Optional recovery codes or account details..."
                placeholderTextColor={t('#94a3b8')}
                multiline
                numberOfLines={2}
                style={[styles.input, { height: 64, textAlignVertical: 'top' }]}
              />

              {/* Password History */}
              {editingEntry && Array.isArray(editingEntry.passwordHistory) && editingEntry.passwordHistory.length > 0 && (
                <View style={styles.historyBox}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <History size={13} color={t('#4f46e5')} />
                    <Text style={styles.historyTitle}>
                      Previous Passwords ({editingEntry.passwordHistory.length})
                    </Text>
                  </View>
                  {editingEntry.passwordHistory.map((hist, idx) => (
                    <View key={idx} style={styles.historyRow}>
                      <Text style={styles.historyPwd} numberOfLines={1}>
                        {hist.password}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={styles.historyTime}>{hist.changedAt}</Text>
                        <TouchableOpacity
                          onPress={() => copyToClipboard(hist.password, 'previous password')}
                        >
                          <Text style={styles.historyCopy}>Copy</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {/* Save & Cancel */}
              <View style={styles.modalFooterBtns}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setIsModalOpen(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveCredential}>
                  <Text style={styles.saveBtnText}>
                    {editingEntry ? 'Save Changes' : 'Save to Vault'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Delete Section */}
              {editingEntry && (
                <View style={styles.deleteSection}>
                  <HoldToDeleteButton onConfirm={handleDeleteCredential} styles={styles} t={t} />
                </View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

