import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Linking,
  Platform,
  ActivityIndicator,
} from 'react-native';
import {
  Search,
  RefreshCw,
  Wifi,
  WifiOff,
  Scale,
  Wallet,
  Wheat,
  ArrowUpDown,
  MapPin,
  TrendingUp,
  TrendingDown,
  Plus,
  X,
  Star,
  BarChart3,
  Copy,
  Calendar,
} from 'lucide-react-native';
import { CROP_SEASON_TIPS, DISTRICT_WEATHER_ADVISORY, STATE_DISTRICTS } from '../constants';
import type { LocalBuyer, MandiRecord } from '../types';
import { copyToClipboardSafe, formatINR, formatRateValue, formatIsoToDisplayDate, getCurrentLocalIsoDate, shiftIsoDate } from '../utils';
import { getDistrictMandiNo, getDistrictOfficeContact } from '../data';
import { styles } from '../styles';
import { SelectChipRow } from './SelectChipRow';

export function MandiRatesTabView(props: any) {
  const {
    ui,
    isDarkEmerald,
    selectedState,
    selectedDistrict,
    selectedSubMandi,
    selectedDate,
    availableDistricts,
    availableSubMandis,
    onStateChange,
    onDistrictChange,
    onSubMandiChange,
    onDateChange,
    priceUnit,
    onTogglePriceUnit,
    rates,
    favoriteKeys,
    onToggleFavorite,
    targetAlerts,
    onSetTargetAlert,
    localBuyers,
    onAddLocalBuyer,
    onDeleteLocalBuyer,
    isRefreshing,
    statusBanner,
    onDismissBanner,
    onRefresh,
    onOpenCompare,
    onSendToWeigh,
  } = props;

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('सभी');
  const [selectedCropFilter, setSelectedCropFilter] = useState('सभी फ़सलें');
  const [selectedVarietyFilter, setSelectedVarietyFilter] = useState('सभी किस्में');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortOrder, setSortOrder] = useState<'high' | 'low' | 'name'>('high');
  const [editingAlertKey, setEditingAlertKey] = useState<string | null>(null);
  const [alertDraftInput, setAlertDraftInput] = useState('');
  const [expandedTipId, setExpandedTipId] = useState<string | null>(null);
  const [showBuyerBox, setShowBuyerBox] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerCropFocus, setBuyerCropFocus] = useState('धान / आलू');

  const categories = ['सभी', 'अनाज', 'तिलहन', 'सब्ज़ी', 'मसाला'];

  const districtRecords: MandiRecord[] = useMemo(
    () => rates.filter((r: MandiRecord) => r.state === selectedState && r.district === selectedDistrict),
    [rates, selectedState, selectedDistrict]
  );

  const cropOptions = useMemo(() => {
    const set = new Set<string>();
    districtRecords.forEach((r) => r.commodity && set.add(r.commodity));
    return ['सभी फ़सलें', ...Array.from(set)];
  }, [districtRecords]);

  const varietyOptions = useMemo(() => {
    const set = new Set<string>();
    districtRecords.forEach((r) => {
      if (selectedCropFilter === 'सभी फ़सलें' || r.commodity === selectedCropFilter) {
        if (r.variety) set.add(r.variety);
      }
    });
    return ['सभी किस्में', ...Array.from(set)];
  }, [districtRecords, selectedCropFilter]);

  const weatherNote =
    DISTRICT_WEATHER_ADVISORY[selectedDistrict] ||
    `${selectedDistrict} मंडी में ताज़ा आवक व मौसम अनुसार फ़सल सुखाकर लाएँ।`;
  const officeContact = getDistrictOfficeContact(selectedDistrict);

  const matchingBuyers: LocalBuyer[] = useMemo(
    () =>
      localBuyers.filter(
        (b: LocalBuyer) =>
          b.district === selectedDistrict &&
          (selectedSubMandi === 'सभी मंडियाँ' || b.subMandi === selectedSubMandi || b.subMandi === 'सभी मंडियाँ')
      ),
    [localBuyers, selectedDistrict, selectedSubMandi]
  );

  const handleBuyerSubmit = () => {
    if (!buyerName.trim() || !buyerPhone.trim()) return;
    onAddLocalBuyer({
      name: buyerName,
      phone: buyerPhone,
      cropFocus: buyerCropFocus,
      district: selectedDistrict,
      subMandi: selectedSubMandi,
    });
    setBuyerName('');
    setBuyerPhone('');
  };

  const filteredRates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return districtRecords
      .filter((r) => {
        if (selectedSubMandi !== 'सभी मंडियाँ' && r.market !== selectedSubMandi) return false;
        if (selectedCategory !== 'सभी' && r.category !== selectedCategory) return false;
        if (selectedCropFilter !== 'सभी फ़सलें' && r.commodity !== selectedCropFilter) return false;
        if (selectedVarietyFilter !== 'सभी किस्में' && r.variety !== selectedVarietyFilter) return false;
        if (onlyFavorites && !favoriteKeys.includes(`${r.commodity}::${r.variety}`)) return false;
        if (!q) return true;
        return (
          r.commodity.toLowerCase().includes(q) ||
          r.variety.toLowerCase().includes(q) ||
          r.market.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortOrder === 'low') return a.modalPrice - b.modalPrice;
        if (sortOrder === 'name') return `${a.commodity} ${a.variety}`.localeCompare(`${b.commodity} ${b.variety}`, 'hi');
        return b.modalPrice - a.modalPrice;
      });
  }, [
    districtRecords,
    selectedSubMandi,
    selectedCategory,
    selectedCropFilter,
    selectedVarietyFilter,
    onlyFavorites,
    favoriteKeys,
    searchTerm,
    sortOrder,
  ]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    selectedCategory !== 'सभी' ||
    selectedCropFilter !== 'सभी फ़सलें' ||
    selectedVarietyFilter !== 'सभी किस्में' ||
    onlyFavorites;

  return (
    <FlatList
      style={styles.flex1}
      data={filteredRates}
      keyExtractor={(item: MandiRecord) => item.id}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={5}
      removeClippedSubviews={Platform.OS === 'android'}
      ListHeaderComponent={
        <View style={styles.sectionStack}>
      {statusBanner && (
        <View style={[styles.banner, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
          <Text style={[styles.bannerText, { color: ui.textPrimary }]}>{statusBanner.text}</Text>
          <TouchableOpacity onPress={onDismissBanner}>
            <X size={14} color={ui.textMuted} />
          </TouchableOpacity>
        </View>
      )}

      {/* राज्य व ज़िला चयन कार्ड */}
      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View style={styles.inlineCenter}>
            <MapPin size={14} color={ui.accentPrice} />
            <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>राज्य व ज़िला चुनें</Text>
          </View>
          <View style={styles.inlineGap6}>
            <TouchableOpacity
              onPress={onOpenCompare}
              style={[styles.smallBtn, { backgroundColor: ui.badgeIndigoBg, borderColor: ui.badgeIndigoBorder }]}
            >
              <Text style={[styles.smallBtnText, { color: ui.badgeIndigoText }]}>मंडी तुलना</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onRefresh}
              disabled={isRefreshing}
              style={[styles.smallBtn, { backgroundColor: ui.accentPillBg, borderColor: ui.accentPillBorder }]}
            >
              {isRefreshing ? (
                <ActivityIndicator size="small" color={ui.accentPillText} />
              ) : (
                <RefreshCw size={12} color={ui.accentPillText} />
              )}
              <Text style={[styles.smallBtnText, { color: ui.accentPillText }]}>
                {isRefreshing ? 'अपडेट...' : 'रीफ़्रेश'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.microLabel, { color: ui.textMuted }]}>राज्य</Text>
        <SelectChipRow options={Object.keys(STATE_DISTRICTS)} value={selectedState} onChange={onStateChange} ui={ui} />

        <Text style={[styles.microLabel, { color: ui.textMuted }]}>ज़िला</Text>
        <SelectChipRow options={availableDistricts} value={selectedDistrict} onChange={onDistrictChange} ui={ui} />

        {/* तारीख नियंत्रण */}
        <View style={styles.rowBetween}>
          <View style={styles.inlineGap6}>
            <Calendar size={14} color={ui.accentPrice} />
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>
              तारीख: {formatIsoToDisplayDate(selectedDate)}
            </Text>
          </View>
          <View style={styles.inlineGap6}>
            <TouchableOpacity
              onPress={() => onDateChange(shiftIsoDate(selectedDate, -1))}
              style={[styles.tinyChip, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}
            >
              <Text style={[styles.tinyChipText, { color: ui.textSecondary }]}>-1 दिन</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onDateChange(getCurrentLocalIsoDate())}
              style={[
                styles.tinyChip,
                {
                  backgroundColor: selectedDate === getCurrentLocalIsoDate() ? ui.activeChipBg : ui.softSurface,
                  borderColor: selectedDate === getCurrentLocalIsoDate() ? ui.activeChipBorder : ui.softBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.tinyChipText,
                  { color: selectedDate === getCurrentLocalIsoDate() ? ui.activeChipText : ui.textSecondary },
                ]}
              >
                ताज़ा
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* उप-मंडी */}
        <Text style={[styles.microLabel, { color: ui.textMuted }]}>
          उप-मंडी / केंद्र ({selectedDistrict} • {getDistrictMandiNo(selectedDistrict)})
        </Text>
        <SelectChipRow options={availableSubMandis} value={selectedSubMandi} onChange={onSubMandiChange} ui={ui} />

        {/* खोज, क्रम, इकाई */}
        <View style={styles.inlineGap6}>
          <View style={[styles.searchBox, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
            <Search size={14} color={ui.textMuted} />
            <TextInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder="फ़सल या किस्म (2652, 1692, आलू)..."
              placeholderTextColor={ui.textMuted}
              style={[styles.searchInput, { color: ui.textPrimary }]}
            />
            {searchTerm ? (
              <TouchableOpacity onPress={() => setSearchTerm('')}>
                <X size={14} color={ui.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            onPress={() => setSortOrder((prev) => (prev === 'high' ? 'low' : prev === 'low' ? 'name' : 'high'))}
            style={[styles.sortBtn, { backgroundColor: ui.cardBg, borderColor: ui.softBorder }]}
          >
            <ArrowUpDown size={12} color={ui.accentPrice} />
            <Text style={[styles.sortBtnText, { color: ui.textSecondary }]}>
              {sortOrder === 'high' ? 'भाव ↑' : sortOrder === 'low' ? 'भाव ↓' : 'नाम'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onTogglePriceUnit} style={styles.unitBtn}>
            <Text style={styles.unitBtnText}>{priceUnit === 'Qtl' ? '₹/Qtl' : '₹/kg'}</Text>
          </TouchableOpacity>
        </View>

        {/* 1. फ़सल / 2. किस्म */}
        <Text style={[styles.microLabel, { color: ui.textMuted }]}>1. फ़सल चुनें</Text>
        <SelectChipRow
          options={cropOptions}
          value={selectedCropFilter}
          onChange={(c) => {
            setSelectedCropFilter(c);
            setSelectedVarietyFilter('सभी किस्में');
          }}
          ui={ui}
        />
        <Text style={[styles.microLabel, { color: ui.textMuted }]}>2. किस्म चुनें</Text>
        <SelectChipRow options={varietyOptions} value={selectedVarietyFilter} onChange={setSelectedVarietyFilter} ui={ui} />
      </View>

      {/* श्रेणी चिप्स */}
      <View style={styles.rowBetween}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <TouchableOpacity
            onPress={() => setOnlyFavorites((prev) => !prev)}
            style={[
              styles.chip,
              {
                backgroundColor: onlyFavorites ? '#FBBF24' : ui.cardBg,
                borderColor: onlyFavorites ? '#FBBF24' : ui.cardBorder,
              },
            ]}
          >
            <Star size={12} color={onlyFavorites ? '#020617' : ui.textSecondary} />
            <Text style={[styles.chipText, { color: onlyFavorites ? '#020617' : ui.textSecondary }]}>
              पसंदीदा ({favoriteKeys.length})
            </Text>
          </TouchableOpacity>

          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? ui.activeChipBg : ui.cardBg,
                    borderColor: active ? ui.activeChipBorder : ui.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? ui.activeChipText : ui.textMuted }]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.inlineGap6}>
          {hasActiveFilters && (
            <TouchableOpacity
              onPress={() => {
                setSearchTerm('');
                setSelectedCategory('सभी');
                setSelectedCropFilter('सभी फ़सलें');
                setSelectedVarietyFilter('सभी किस्में');
                setOnlyFavorites(false);
              }}
            >
              <Text style={styles.clearLink}>साफ़ करें</Text>
            </TouchableOpacity>
          )}
          <Text style={[styles.countText, { color: ui.textMuted }]}>{filteredRates.length} भाव</Text>
        </View>
      </View>

      {/* मौसम व हेल्पलाइन */}
      <View style={[styles.weatherBar, { backgroundColor: ui.weatherBg, borderColor: ui.weatherBorder }]}>
        <Text style={[styles.weatherText, { color: ui.weatherText, flex: 1 }]}>
          मौसम व मंडी सलाह ({selectedDistrict}): {weatherNote}
        </Text>
        <TouchableOpacity onPress={() => Linking.openURL('tel:18001801551')} style={styles.helplineChip}>
          <Text style={styles.helplineChipText}>1800-180-1551</Text>
        </TouchableOpacity>
      </View>

      {/* मंडी समिति संपर्क व स्थानीय खरीदार */}
      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View style={styles.flex1}>
            <TouchableOpacity onPress={() => Linking.openURL(`tel:${officeContact.phone}`)}>
              <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>
                {officeContact.officeLabel} • <Text style={{ color: ui.accentPrice }}>{officeContact.phone}</Text>
              </Text>
            </TouchableOpacity>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>{officeContact.note}</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowBuyerBox((prev) => !prev)}
            style={[styles.smallBtn, { backgroundColor: ui.badgeIndigoBg, borderColor: ui.badgeIndigoBorder }]}
          >
            <Text style={[styles.smallBtnText, { color: ui.badgeIndigoText }]}>
              {showBuyerBox ? 'बंद करें' : `+ खरीदार (${matchingBuyers.length})`}
            </Text>
          </TouchableOpacity>
        </View>

        {showBuyerBox && (
          <View style={[styles.buyerBox, { borderTopColor: ui.softBorder }]}>
            <View style={styles.rowGap6}>
              <TextInput
                value={buyerName}
                onChangeText={setBuyerName}
                placeholder="खरीदार का नाम"
                placeholderTextColor={ui.textMuted}
                style={[styles.input, styles.flex1, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
              <TextInput
                value={buyerPhone}
                onChangeText={setBuyerPhone}
                placeholder="फ़ोन नंबर"
                placeholderTextColor={ui.textMuted}
                keyboardType="phone-pad"
                style={[styles.input, styles.flex1, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
            </View>
            <View style={styles.rowGap6}>
              <TextInput
                value={buyerCropFocus}
                onChangeText={setBuyerCropFocus}
                placeholder="खरीद फ़सल"
                placeholderTextColor={ui.textMuted}
                style={[styles.input, styles.flex1, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
              <TouchableOpacity onPress={handleBuyerSubmit} style={styles.saveMiniBtn}>
                <Text style={styles.saveMiniBtnText}>सहेजें</Text>
              </TouchableOpacity>
            </View>
            {matchingBuyers.map((buyer) => (
              <View key={buyer.id} style={[styles.buyerRow, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
                <View style={styles.flex1}>
                  <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>
                    {buyer.name} • {buyer.phone}
                  </Text>
                  <Text style={[styles.microLabel, { color: ui.textMuted }]}>
                    {buyer.cropFocus} • {buyer.subMandi}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => onDeleteLocalBuyer(buyer.id)}>
                  <Text style={styles.deleteText}>हटाएँ</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>

        </View>
      }
      ListEmptyComponent={
        <View style={[styles.emptyCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder, marginHorizontal: 12 }]}>
          <Wheat size={30} color={ui.textMuted} />
          <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>कोई भाव नहीं मिला</Text>
        </View>
      }
      renderItem={({ item }: { item: MandiRecord }) => {
          const isUp = item.trend === 'up';
          const pairKey = `${item.commodity}::${item.variety}`;
          const isFav = favoriteKeys.includes(pairKey);
          const savedTargetQtl = targetAlerts[pairKey] || 0;
          const isTargetHit = savedTargetQtl > 0 && item.modalPrice >= savedTargetQtl;
          const isEditingAlert = editingAlertKey === pairKey;
          const isTipOpen = expandedTipId === item.id;
          const seasonTip =
            CROP_SEASON_TIPS[item.commodity] ||
            `${item.commodity} (${item.variety}) की ताज़ा मंडी आवक व बोली दर देखें।`;

          return (
            <View style={styles.listItemWrap}>
              <View
                style={[
                  styles.card,
                  { backgroundColor: ui.cardBg, borderColor: isTargetHit ? '#FBBF24' : ui.cardBorder },
                ]}
              >
              <View style={styles.rowBetweenStart}>
                <View style={styles.flex1}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.cropTitle, { color: ui.textPrimary }]}>{item.commodity}</Text>
                    <View style={[styles.varietyPill, { backgroundColor: ui.badgeIndigoBg, borderColor: ui.badgeIndigoBorder }]}>
                      <Text style={[styles.varietyPillText, { color: ui.badgeIndigoText }]}>{item.variety}</Text>
                    </View>
                    <View style={[styles.catPill, { backgroundColor: ui.softSurface }]}>
                      <Text style={[styles.catPillText, { color: ui.textMuted }]}>{item.category}</Text>
                    </View>
                  </View>

                  {isTargetHit && (
                    <View style={styles.hitBadge}>
                      <Text style={styles.hitBadgeText}>
                        लक्ष्य पार! (≥ {formatRateValue(savedTargetQtl, priceUnit)})
                      </Text>
                    </View>
                  )}

                  <View style={[styles.titleRow, styles.mt4]}>
                    <Text style={[styles.marketText, { color: ui.accentPrice }]}>{item.market}</Text>
                    <View style={[styles.mandiNoBadge, { backgroundColor: ui.accentPillBg, borderColor: ui.accentPillBorder }]}>
                      <Text style={[styles.mandiNoText, { color: ui.accentPillText }]}>
                        {item.mandiNo || getDistrictMandiNo(item.district)}
                      </Text>
                    </View>
                    <Text style={[styles.arrivalText, { color: ui.textSecondary }]}>• आवक: {item.arrivalQtl} Qtl</Text>
                  </View>

                  <Text style={[styles.microLabel, { color: ui.textMuted }]}>{item.arrivalDate}</Text>
                </View>

                <View style={styles.inlineGap6}>
                  <TouchableOpacity
                    onPress={() => onToggleFavorite(item.commodity, item.variety)}
                    style={[
                      styles.favBtn,
                      {
                        backgroundColor: isFav ? '#FEF3C7' : ui.softSurface,
                        borderColor: isFav ? '#FCD34D' : ui.softBorder,
                      },
                    ]}
                  >
                    <Star size={14} color={isFav ? '#D97706' : ui.textMuted} fill={isFav ? '#F59E0B' : 'none'} />
                  </TouchableOpacity>
                  <View style={styles.alignEnd}>
                    <Text style={[styles.priceMain, { color: ui.accentPrice }]}>
                      {formatRateValue(item.modalPrice, priceUnit)}
                    </Text>
                    <View style={styles.inlineCenter}>
                      {isUp ? <TrendingUp size={12} color={ui.accentPrice} /> : <TrendingDown size={12} color="#F43F5E" />}
                      <Text style={[styles.deltaText, { color: isUp ? ui.accentPrice : '#F43F5E' }]}>
                        {isUp ? '+' : '-'}{item.changePct}%
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <View style={[styles.rangeBox, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
                <View style={styles.rowGap12}>
                  <View>
                    <Text style={[styles.microLabel, { color: ui.textMuted }]}>न्यूनतम</Text>
                    <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>
                      {formatRateValue(item.minPrice, priceUnit)}
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.microLabel, { color: ui.textMuted }]}>अधिकतम</Text>
                    <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>
                      {formatRateValue(item.maxPrice, priceUnit)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => onSendToWeigh(item)}
                  style={[styles.weighActionBtn, { backgroundColor: isDarkEmerald ? '#125240' : '#D1FAE5' }]}
                >
                  <Text style={[styles.weighActionText, { color: isDarkEmerald ? '#34D399' : '#065F46' }]}>
                    तौल करें →
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.tipBox, { backgroundColor: ui.tipBg, borderColor: ui.tipBorder }]}>
                <View style={styles.rowBetween}>
                  <TouchableOpacity
                    onPress={() => setExpandedTipId(isTipOpen ? null : item.id)}
                    style={[styles.flex1, styles.inlineGap6]}
                  >
                    <Text style={[styles.tipBadge, { color: isDarkEmerald ? '#FCD34D' : '#022C22' }]}>
                      मौसम व मंडी सलाह
                    </Text>
                    <Text style={[styles.tipPreview, { color: ui.textSecondary }]} numberOfLines={isTipOpen ? 5 : 1}>
                      {seasonTip}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      if (isEditingAlert) setEditingAlertKey(null);
                      else {
                        setEditingAlertKey(pairKey);
                        const currentDisplay = savedTargetQtl
                          ? priceUnit === 'kg'
                            ? String(Number((savedTargetQtl / 100).toFixed(2)))
                            : String(savedTargetQtl)
                          : '';
                        setAlertDraftInput(currentDisplay);
                      }
                    }}
                    style={[styles.alertChip, { backgroundColor: ui.cardBg, borderColor: ui.softBorder }]}
                  >
                    <Text style={[styles.alertChipText, { color: isDarkEmerald ? '#FCD34D' : '#0F172A' }]}>
                      {savedTargetQtl > 0 ? `लक्ष्य: ${formatRateValue(savedTargetQtl, priceUnit)}` : '+ लक्ष्य भाव'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {Array.isArray(item.weeklyTrend) && item.weeklyTrend.length > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    <Text style={[styles.microLabel, { color: ui.textSecondary }]}>7-दिन रुझान:</Text>
                    {item.weeklyTrend.map((pt) => (
                      <View
                        key={pt.day}
                        style={[styles.trendPill, { backgroundColor: ui.cardBg, borderColor: ui.softBorder }]}
                      >
                        <Text style={[styles.trendPillText, { color: ui.textSecondary }]}>
                          {pt.day}: ₹{pt.price}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                )}
              </View>

              {isEditingAlert && (
                <View style={styles.rowGap6}>
                  <TextInput
                    value={alertDraftInput}
                    onChangeText={setAlertDraftInput}
                    keyboardType="numeric"
                    placeholder={priceUnit === 'kg' ? 'लक्ष्य ₹/kg' : 'लक्ष्य ₹/Qtl'}
                    placeholderTextColor={ui.textMuted}
                    style={[styles.input, styles.flex1, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
                  />
                  <TouchableOpacity
                    onPress={() => {
                      const rawNum = Number(alertDraftInput);
                      const qtlVal = priceUnit === 'kg' ? rawNum * 100 : rawNum;
                      onSetTargetAlert(item.commodity, item.variety, qtlVal);
                      setEditingAlertKey(null);
                    }}
                    style={styles.saveMiniBtn}
                  >
                    <Text style={styles.saveMiniBtnText}>सहेजें</Text>
                  </TouchableOpacity>
                  {savedTargetQtl > 0 && (
                    <TouchableOpacity
                      onPress={() => {
                        onSetTargetAlert(item.commodity, item.variety, 0);
                        setEditingAlertKey(null);
                      }}
                      style={styles.deleteMiniBtn}
                    >
                      <Text style={styles.deleteText}>हटाएँ</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
              </View>
            </View>
          );
      }}
    />
  );
}

// ============================================================================
// टैब 2: भाव तुलना
// ============================================================================
