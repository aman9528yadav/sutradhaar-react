import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Modal,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../dashboard/theme/ThemeContext';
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
  Calendar,
  TrendingUp,
  TrendingDown,
  Calculator,
  Plus,
  Minus,
  RotateCcw,
  X,
  Star,
  BarChart3,
  Package,
  HelpCircle,
  Copy,
  Check,
} from 'lucide-react-native';
import { styles } from '../styles';
import { STATE_DISTRICTS, STORAGE_KEYS } from '../constants';
import type { MandiRecord } from '../types';
import { copyToClipboardSafe, formatINR, formatRateValue, readStorage, writeStorage } from '../utils';
import { SelectChipRow } from './SelectChipRow';

export function MandiCompareTabView({
  ui,
  isDarkEmerald,
  selectedState,
  selectedDistrict,
  availableDistricts,
  onDistrictChange,
  priceUnit,
  rates,
  onSendToWeigh,
}: any) {
  const stateRows: MandiRecord[] = useMemo(
    () => rates.filter((r: MandiRecord) => r.state === selectedState),
    [rates, selectedState]
  );

  const cropOptions = useMemo(() => {
    const set = new Set<string>();
    stateRows.forEach((r) => r.commodity && set.add(r.commodity));
    return Array.from(set);
  }, [stateRows]);

  const [selectedCrop, setSelectedCrop] = useState(() => cropOptions[0] || 'धान');
  useEffect(() => {
    if (cropOptions.length > 0 && !cropOptions.includes(selectedCrop)) setSelectedCrop(cropOptions[0]);
  }, [cropOptions, selectedCrop]);

  const varietyOptions = useMemo(() => {
    const set = new Set<string>();
    stateRows.forEach((r) => {
      if (r.commodity === selectedCrop && r.variety) set.add(r.variety);
    });
    return Array.from(set);
  }, [stateRows, selectedCrop]);

  const [selectedVariety, setSelectedVariety] = useState(() => varietyOptions[0] || '');
  useEffect(() => {
    if (varietyOptions.length === 0) setSelectedVariety('');
    else if (!varietyOptions.includes(selectedVariety)) setSelectedVariety(varietyOptions[0]);
  }, [varietyOptions, selectedVariety]);

  const [leftDistrict, setLeftDistrict] = useState(selectedDistrict);
  const leftMandis = useMemo(() => {
    const yards = STATE_DISTRICTS[selectedState]?.subMandis?.[leftDistrict] || [`${leftDistrict} मुख्य मंडी`];
    return ['सभी मंडियाँ', ...yards];
  }, [selectedState, leftDistrict]);
  const [leftMandi, setLeftMandi] = useState('बेवर मंडी');

  const defaultRightDistrict = availableDistricts.find((d: string) => d !== leftDistrict) || leftDistrict;
  const [rightDistrict, setRightDistrict] = useState(defaultRightDistrict);
  const rightMandis = useMemo(() => {
    const yards = STATE_DISTRICTS[selectedState]?.subMandis?.[rightDistrict] || [`${rightDistrict} मुख्य मंडी`];
    return ['सभी मंडियाँ', ...yards];
  }, [selectedState, rightDistrict]);
  const [rightMandi, setRightMandi] = useState('मैनपुरी मुख्य मंडी');

  const [freightPerQtl, setFreightPerQtl] = useState('60');
  const [estQuintals, setEstQuintals] = useState('10');

  const resolveSideRate = (distName: string, mandiName: string) => {
    const matches = stateRows.filter(
      (r) =>
        r.district === distName &&
        r.commodity === selectedCrop &&
        (!selectedVariety || r.variety === selectedVariety) &&
        (mandiName === 'सभी मंडियाँ' || r.market === mandiName)
    );
    if (matches.length === 0) return null;
    return matches.reduce((best, cur) => (cur.modalPrice > best.modalPrice ? cur : best), matches[0]);
  };

  const leftRecord = useMemo(() => resolveSideRate(leftDistrict, leftMandi), [stateRows, leftDistrict, leftMandi, selectedCrop, selectedVariety]);
  const rightRecord = useMemo(() => resolveSideRate(rightDistrict, rightMandi), [stateRows, rightDistrict, rightMandi, selectedCrop, selectedVariety]);

  const sideDiff = leftRecord && rightRecord ? leftRecord.modalPrice - rightRecord.modalPrice : null;
  const freightNum = Math.max(0, Number(freightPerQtl) || 0);
  const qtlNum = Math.max(0, Number(estQuintals) || 0);
  const leftNetTotal = leftRecord ? Math.max(0, leftRecord.modalPrice - freightNum) * qtlNum : null;
  const rightNetTotal = rightRecord ? Math.max(0, rightRecord.modalPrice - freightNum) * qtlNum : null;

  const comparisonRows = useMemo(
    () =>
      stateRows
        .filter((r) => r.commodity === selectedCrop && (!selectedVariety || r.variety === selectedVariety))
        .sort((a, b) => b.modalPrice - a.modalPrice),
    [stateRows, selectedCrop, selectedVariety]
  );

  const bestPrice = comparisonRows[0]?.modalPrice || 0;
  const lowestPrice = comparisonRows[comparisonRows.length - 1]?.modalPrice || 0;

  return (
    <View style={styles.sectionStack}>
      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[styles.sectionTitle, { color: ui.textPrimary }]}>मंडी से मंडी भाव तुलना</Text>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>
              फ़सल व किस्म चुनकर दो स्थानों की तुलना करें
            </Text>
          </View>
          <BarChart3 size={20} color={ui.accentPrice} />
        </View>

        <Text style={[styles.microLabel, { color: ui.textMuted }]}>1. फ़सल चुनें</Text>
        <SelectChipRow options={cropOptions} value={selectedCrop} onChange={setSelectedCrop} ui={ui} />

        <Text style={[styles.microLabel, { color: ui.textMuted }]}>2. किस्म चुनें</Text>
        <SelectChipRow options={varietyOptions} value={selectedVariety} onChange={setSelectedVariety} ui={ui} />

        <View style={styles.rowGap6}>
          <View style={[styles.compareCol, { backgroundColor: ui.compareABg, borderColor: ui.compareABorder }]}>
            <Text style={[styles.microLabel, { color: ui.accentPrice }]}>पहला स्थान (A)</Text>
            <SelectChipRow
              options={availableDistricts}
              value={leftDistrict}
              onChange={(d) => {
                setLeftDistrict(d);
                onDistrictChange(d);
              }}
              ui={ui}
            />
            <SelectChipRow options={leftMandis} value={leftMandi} onChange={setLeftMandi} ui={ui} />
            <Text style={[styles.priceMain, { color: ui.accentPrice }]}>
              {leftRecord ? formatRateValue(leftRecord.modalPrice, priceUnit) : '—'}
            </Text>
          </View>

          <View style={[styles.compareCol, { backgroundColor: ui.compareBBg, borderColor: ui.compareBBorder }]}>
            <Text style={[styles.microLabel, { color: ui.compareBText }]}>दूसरा स्थान (B)</Text>
            <SelectChipRow options={availableDistricts} value={rightDistrict} onChange={setRightDistrict} ui={ui} />
            <SelectChipRow options={rightMandis} value={rightMandi} onChange={setRightMandi} ui={ui} />
            <Text style={[styles.priceMain, { color: ui.compareBText }]}>
              {rightRecord ? formatRateValue(rightRecord.modalPrice, priceUnit) : '—'}
            </Text>
          </View>
        </View>

        {sideDiff !== null && (
          <View style={[styles.diffBanner, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
            <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>A और B का भाव अंतर:</Text>
            <Text style={[styles.boldLabel, { color: ui.accentPrice }]}>
              {sideDiff === 0
                ? 'बराबर भाव'
                : sideDiff > 0
                ? `A में ${formatRateValue(sideDiff, priceUnit)} अधिक`
                : `B में ${formatRateValue(Math.abs(sideDiff), priceUnit)} अधिक`}
            </Text>
          </View>
        )}

        <View style={[styles.rangeBox, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
          <View style={styles.rowGap6}>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>भाड़ा ₹/Qtl:</Text>
            <TextInput
              value={freightPerQtl}
              onChangeText={setFreightPerQtl}
              keyboardType="numeric"
              style={[styles.miniInput, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
            />
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>Qtl:</Text>
            <TextInput
              value={estQuintals}
              onChangeText={setEstQuintals}
              keyboardType="numeric"
              style={[styles.miniInput, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
            />
          </View>
          {leftNetTotal !== null && rightNetTotal !== null && (
            <View style={styles.alignEnd}>
              <Text style={[styles.microLabel, { color: ui.accentPrice }]}>A: {formatINR(leftNetTotal)}</Text>
              <Text style={[styles.microLabel, { color: ui.compareBText }]}>B: {formatINR(rightNetTotal)}</Text>
            </View>
          )}
        </View>

        {comparisonRows.length > 1 && (
          <View style={styles.rowBetween}>
            <Text style={[styles.microLabel, { color: ui.textSecondary }]}>अधिकतम-न्यूनतम अंतर:</Text>
            <Text style={[styles.boldLabel, { color: ui.accentPrice }]}>
              {formatRateValue(Math.max(0, bestPrice - lowestPrice), priceUnit)}
            </Text>
          </View>
        )}
      </View>

      {comparisonRows.map((row, idx) => {
        const isHighest = idx === 0 && comparisonRows.length > 1;
        return (
          <View
            key={row.id}
            style={[
              styles.card,
              styles.rowBetween,
              { backgroundColor: ui.cardBg, borderColor: isHighest ? ui.accentPillBorder : ui.cardBorder },
            ]}
          >
            <View style={styles.flex1}>
              <View style={styles.titleRow}>
                <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>{row.market}</Text>
                <Text style={[styles.microLabel, { color: ui.textMuted }]}>{row.district}</Text>
                {isHighest && (
                  <View style={[styles.mandiNoBadge, { backgroundColor: ui.accentPillBg, borderColor: ui.accentPillBorder }]}>
                    <Text style={[styles.mandiNoText, { color: ui.accentPillText }]}>सबसे अधिक भाव</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.microLabel, { color: ui.textMuted }]}>
                न्यूनतम {formatRateValue(row.minPrice, priceUnit)} • अधिकतम {formatRateValue(row.maxPrice, priceUnit)}
              </Text>
            </View>
            <View style={styles.alignEnd}>
              <Text style={[styles.boldLabel, { color: ui.accentPrice }]}>
                {formatRateValue(row.modalPrice, priceUnit)}
              </Text>
              <TouchableOpacity onPress={() => onSendToWeigh(row)}>
                <Text style={[styles.microLabel, { color: ui.compareBText }]}>तौल में भेजें →</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </View>
  );
}

// ============================================================================
// टैब 3: तौल हिसाब
// ============================================================================
export function LooseRateCalculatorView({ ui, isDarkEmerald, prefill, onClearPrefill }: any) {
  const [labelName, setLabelName] = useState('धान / आलू तौल');
  const [ratePerKg, setRatePerKg] = useState('25');
  const [bagCount, setBagCount] = useState('10');
  const [grossKg, setGrossKg] = useState('500');
  const [tarePerBagKg, setTarePerBagKg] = useState('0.7');
  const [freightAmt, setFreightAmt] = useState('150');
  const [commissionPct, setCommissionPct] = useState('2');
  const [budgetAmt, setBudgetAmt] = useState('1000');
  const [copiedSlip, setCopiedSlip] = useState(false);

  useEffect(() => {
    if (prefill) {
      if (prefill.cropName) setLabelName(prefill.cropName);
      if (prefill.ratePerKg) setRatePerKg(prefill.ratePerKg);
      onClearPrefill?.();
    }
  }, [prefill, onClearPrefill]);

  const numRate = Math.max(0, Number(ratePerKg) || 0);
  const numBags = Math.max(0, Number(bagCount) || 0);
  const numGross = Math.max(0, Number(grossKg) || 0);
  const numTare = Math.max(0, Number(tarePerBagKg) || 0);
  const numFreight = Math.max(0, Number(freightAmt) || 0);
  const numCommPct = Math.max(0, Number(commissionPct) || 0);
  const numBudget = Math.max(0, Number(budgetAmt) || 0);

  const totalTareKg = numBags * numTare;
  const netWeightKg = Math.max(0, numGross - totalTareKg);
  const baseGoodsAmount = netWeightKg * numRate;
  const commissionAmount = (baseGoodsAmount * numCommPct) / 100;
  const finalNetAmount = baseGoodsAmount + commissionAmount + numFreight;
  const qtyForBudgetKg = numRate > 0 ? numBudget / numRate : 0;

  const handleCopySlip = () => {
    const slipText = [
      `तौल पर्ची: ${labelName}`,
      `सकल वज़न: ${numGross} kg | बोरा: ${numBags} | बरदाना: -${totalTareKg.toFixed(2)} kg`,
      `शुद्ध तौल: ${Number(netWeightKg.toFixed(2))} kg @ ₹${numRate}/kg`,
      `आढ़त (${numCommPct}%): ${formatINR(commissionAmount)} | भाड़ा: ${formatINR(numFreight)}`,
      `कुल देय/प्राप्य राशि: ${formatINR(finalNetAmount)}`,
    ].join('\n');
    copyToClipboardSafe(slipText);
    setCopiedSlip(true);
    setTimeout(() => setCopiedSlip(false), 2000);
  };

  return (
    <View style={styles.sectionStack}>
      <View style={[styles.heroCard, { backgroundColor: isDarkEmerald ? '#0D4233' : '#064E3B' }]}>
        <View style={styles.rowBetween}>
          <Text style={styles.heroLabel}>{labelName}</Text>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>शुद्ध तौल: {Number(netWeightKg.toFixed(2))} kg</Text>
          </View>
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.heroAmount}>{formatINR(finalNetAmount)}</Text>
          <TouchableOpacity onPress={handleCopySlip} style={styles.copyBtn}>
            {copiedSlip ? <Check size={14} color="#6EE7B7" /> : <Copy size={14} color="#FCD34D" />}
            <Text style={styles.copyBtnText}>{copiedSlip ? 'कॉपी हो गया' : 'हिसाब कॉपी करें'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.inlineGap6}>
          <Package size={16} color={ui.accentPrice} />
          <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>तौल, बोरा/कट्टा व खर्च विवरण</Text>
        </View>

        <View style={styles.rowGap6}>
          {[
            { label: 'दर (₹/kg)', val: ratePerKg, set: setRatePerKg },
            { label: 'बोरा संख्या', val: bagCount, set: setBagCount },
          ].map((f) => (
            <View key={f.label} style={styles.flex1}>
              <Text style={[styles.microLabel, { color: ui.textSecondary }]}>{f.label}</Text>
              <TextInput
                value={f.val}
                onChangeText={f.set}
                keyboardType="numeric"
                style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
            </View>
          ))}
        </View>

        <View style={styles.rowGap6}>
          {[
            { label: 'सकल वज़न (kg)', val: grossKg, set: setGrossKg },
            { label: 'बरदाना/बोरा (kg)', val: tarePerBagKg, set: setTarePerBagKg },
          ].map((f) => (
            <View key={f.label} style={styles.flex1}>
              <Text style={[styles.microLabel, { color: ui.textSecondary }]}>{f.label}</Text>
              <TextInput
                value={f.val}
                onChangeText={f.set}
                keyboardType="numeric"
                style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
            </View>
          ))}
        </View>

        <View style={styles.rowGap6}>
          {[
            { label: 'आढ़त (%)', val: commissionPct, set: setCommissionPct },
            { label: 'भाड़ा / तुलाई (₹)', val: freightAmt, set: setFreightAmt },
          ].map((f) => (
            <View key={f.label} style={styles.flex1}>
              <Text style={[styles.microLabel, { color: ui.textSecondary }]}>{f.label}</Text>
              <TextInput
                value={f.val}
                onChangeText={f.set}
                keyboardType="numeric"
                style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
            </View>
          ))}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {[
            { label: '5 kg', kg: '5' },
            { label: '10 kg', kg: '10' },
            { label: '25 kg', kg: '25' },
            { label: '40 kg (कट्टा)', kg: '40' },
            { label: '100 kg (1 Qtl)', kg: '100' },
          ].map((p) => (
            <TouchableOpacity
              key={p.label}
              onPress={() => setGrossKg(p.kg)}
              style={[styles.chip, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}
            >
              <Text style={[styles.chipText, { color: ui.textSecondary }]}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View style={styles.inlineGap6}>
            <Calculator size={16} color={ui.compareBText} />
            <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>रकम से तौल निकालें (₹ → kg)</Text>
          </View>
          <Text style={[styles.boldLabel, { color: ui.compareBText }]}>
            {qtyForBudgetKg >= 1 ? `${qtyForBudgetKg.toFixed(2)} kg` : `${Math.round(qtyForBudgetKg * 1000)} g`}
          </Text>
        </View>
        <TextInput
          value={budgetAmt}
          onChangeText={setBudgetAmt}
          keyboardType="numeric"
          style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
        />
        <View style={styles.rowGap6}>
          {['200', '500', '1000', '2000', '5000'].map((amt) => (
            <TouchableOpacity
              key={amt}
              onPress={() => setBudgetAmt(amt)}
              style={[styles.presetBtn, { backgroundColor: ui.badgeIndigoBg }]}
            >
              <Text style={[styles.presetBtnText, { color: ui.badgeIndigoText }]}>₹{amt}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

// ============================================================================
// टैब 4: गल्ला हिसाब
// ============================================================================
export function GallaShiftTallyView({ ui, isDarkEmerald }: any) {
  const [openingCash, setOpeningCash] = useState('2000');
  const [countedNotesCash, setCountedNotesCash] = useState('6850');
  const [entries, setEntries] = useState<
    { id: string; type: 'in' | 'out'; amount: number; note: string; mode: string }[]
  >([
    { id: 'g1', type: 'in', amount: 4200, note: 'सुबह की परचून व किराना बिक्री', mode: 'नकद' },
    { id: 'g2', type: 'out', amount: 350, note: 'चाय, नाश्ता व पल्लेदारी', mode: 'नकद' },
    { id: 'g3', type: 'in', amount: 1000, note: 'ग्राहक उधार जमा', mode: 'नकद' },
  ]);
  const [entryType, setEntryType] = useState<'in' | 'out'>('in');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryNote, setEntryNote] = useState('');
  const [copiedGalla, setCopiedGalla] = useState(false);

  useEffect(() => {
    (async () => {
      const saved = await readStorage<any>(STORAGE_KEYS.GALLA, null);
      if (saved) {
        if (saved.openingCash !== undefined) setOpeningCash(saved.openingCash);
        if (saved.countedNotesCash !== undefined) setCountedNotesCash(saved.countedNotesCash);
        if (Array.isArray(saved.entries)) setEntries(saved.entries);
      }
    })();
  }, []);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.GALLA, { openingCash, countedNotesCash, entries });
  }, [openingCash, countedNotesCash, entries]);

  const numOpening = Math.max(0, Number(openingCash) || 0);
  const numCounted = Math.max(0, Number(countedNotesCash) || 0);
  const cashInTotal = useMemo(() => entries.filter((e) => e.type === 'in').reduce((s, e) => s + e.amount, 0), [entries]);
  const cashOutTotal = useMemo(() => entries.filter((e) => e.type === 'out').reduce((s, e) => s + e.amount, 0), [entries]);
  const expectedGalla = numOpening + cashInTotal - cashOutTotal;
  const difference = numCounted - expectedGalla;

  const handleAddEntry = () => {
    const amt = Number(entryAmount);
    if (!amt || amt <= 0) return;
    setEntries((prev) => [
      {
        id: `g-${Date.now()}`,
        type: entryType,
        amount: amt,
        note: entryNote.trim() || (entryType === 'in' ? 'गल्ला आवक एंट्री' : 'गल्ला खर्च एंट्री'),
        mode: 'नकद',
      },
      ...prev,
    ]);
    setEntryAmount('');
    setEntryNote('');
  };

  return (
    <View style={styles.sectionStack}>
      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>अनुमानित गल्ला रोकड़</Text>
            <Text style={[styles.heroAmount, { color: ui.textPrimary }]}>{formatINR(expectedGalla)}</Text>
          </View>
          <View style={styles.inlineGap6}>
            <TouchableOpacity
              onPress={() => {
                copyToClipboardSafe(
                  `गल्ला हिसाब: शुरुआती ${formatINR(numOpening)} | आवक +${formatINR(cashInTotal)} | खर्च -${formatINR(cashOutTotal)} | अनुमानित ${formatINR(expectedGalla)} | गिना ${formatINR(numCounted)}`
                );
                setCopiedGalla(true);
                setTimeout(() => setCopiedGalla(false), 2000);
              }}
              style={[styles.smallBtn, { backgroundColor: ui.accentPillBg, borderColor: ui.accentPillBorder }]}
            >
              {copiedGalla ? <Check size={13} color={ui.accentPillText} /> : <Copy size={13} color={ui.accentPillText} />}
              <Text style={[styles.smallBtnText, { color: ui.accentPillText }]}>कॉपी</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setEntries([]);
                setOpeningCash('0');
                setCountedNotesCash('0');
              }}
              style={[styles.smallBtn, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}
            >
              <RotateCcw size={13} color={ui.textSecondary} />
              <Text style={[styles.smallBtnText, { color: ui.textSecondary }]}>नई शिफ्ट</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.rowGap6}>
          <View style={[styles.summaryBox, { backgroundColor: ui.accentPillBg, borderColor: ui.accentPillBorder }]}>
            <Text style={[styles.microLabel, { color: ui.accentPrice }]}>कुल आवक</Text>
            <Text style={[styles.boldLabel, { color: ui.accentPrice }]}>+{formatINR(cashInTotal)}</Text>
          </View>
          <View style={[styles.summaryBox, { backgroundColor: isDarkEmerald ? '#2B1219' : '#FFF1F2', borderColor: '#FECDD3' }]}>
            <Text style={[styles.microLabel, { color: '#F43F5E' }]}>कुल खर्च</Text>
            <Text style={[styles.boldLabel, { color: '#F43F5E' }]}>-{formatINR(cashOutTotal)}</Text>
          </View>
        </View>

        <View style={styles.rowGap6}>
          <View style={styles.flex1}>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>शुरुआती गल्ला (₹)</Text>
            <TextInput
              value={openingCash}
              onChangeText={setOpeningCash}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>गिनी गई रोकड़ (₹)</Text>
            <TextInput
              value={countedNotesCash}
              onChangeText={setCountedNotesCash}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
            />
          </View>
        </View>

        <View style={[styles.diffBanner, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
          <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>गल्ला मिलान अंतर:</Text>
          <Text style={[styles.boldLabel, { color: difference < 0 ? '#F43F5E' : ui.accentPrice }]}>
            {difference === 0
              ? 'हिसाब बराबर (₹0)'
              : difference > 0
              ? `+${formatINR(difference)} अधिक`
              : `-${formatINR(Math.abs(difference))} कम`}
          </Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowGap6}>
          <TouchableOpacity
            onPress={() => setEntryType('in')}
            style={[styles.toggleHalf, { backgroundColor: entryType === 'in' ? '#059669' : ui.softSurface }]}
          >
            <Plus size={14} color={entryType === 'in' ? '#FFF' : ui.textSecondary} />
            <Text style={[styles.boldLabel, { color: entryType === 'in' ? '#FFF' : ui.textSecondary }]}>आवक</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setEntryType('out')}
            style={[styles.toggleHalf, { backgroundColor: entryType === 'out' ? '#E11D48' : ui.softSurface }]}
          >
            <Minus size={14} color={entryType === 'out' ? '#FFF' : ui.textSecondary} />
            <Text style={[styles.boldLabel, { color: entryType === 'out' ? '#FFF' : ui.textSecondary }]}>खर्च</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rowGap6}>
          <TextInput
            value={entryAmount}
            onChangeText={setEntryAmount}
            keyboardType="numeric"
            placeholder="राशि ₹"
            placeholderTextColor={ui.textMuted}
            style={[styles.input, { width: 100, backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
          />
          <TextInput
            value={entryNote}
            onChangeText={setEntryNote}
            placeholder="विवरण (जैसे किराना बिक्री / भाड़ा)"
            placeholderTextColor={ui.textMuted}
            style={[styles.input, styles.flex1, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
          />
        </View>

        <TouchableOpacity
          onPress={handleAddEntry}
          style={[styles.primaryBtn, { backgroundColor: entryType === 'in' ? '#059669' : '#E11D48' }]}
        >
          <Text style={styles.primaryBtnText}>{entryType === 'in' ? '+ आवक जोड़ें' : '- खर्च जोड़ें'}</Text>
        </TouchableOpacity>
      </View>

      {entries.map((item) => (
        <View
          key={item.id}
          style={[styles.card, styles.rowBetween, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}
        >
          <View style={styles.flex1}>
            <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>{item.note}</Text>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>{item.mode}</Text>
          </View>
          <Text style={[styles.boldLabel, { color: item.type === 'in' ? ui.accentPrice : '#F43F5E' }]}>
            {item.type === 'in' ? '+' : '-'}{formatINR(item.amount)}
          </Text>
        </View>
      ))}
    </View>
  );
}


