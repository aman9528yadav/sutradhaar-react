import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Animated,
  Platform,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../dashboard/theme/ThemeContext";
import {
  Percent,
  Landmark,
  Users,
  RotateCcw,
  Sparkles,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Minus,
  Calculator,
  Palette,
  X,
  ArrowLeft,
} from "lucide-react-native";
import { styles } from '../styles';
import { getThemeMode, formatMoney, formatCompactMoney, type CurrencyCode, type CurrencyConfig, type ThemeId, type ThemePalette, type TabId, CURRENCIES, COLOR_THEMES } from '../constants';

export function ToggleSwitch({
  value,
  onToggle,
  theme,
  thumbColor,
}: {
  value: boolean;
  onToggle: () => void;
  theme: ThemePalette;
  thumbColor?: string;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={[
        styles.switchTrack,
        {
          backgroundColor: value ? theme.switchActive : theme.switchInactive,
          justifyContent: value ? "flex-end" : "flex-start",
        },
      ]}
    >
      <View
        style={[
          styles.switchThumb,
          { backgroundColor: thumbColor ?? (theme.isDark ? "#ffffff" : "#f8fafc") },
        ]}
      />
    </TouchableOpacity>
  );
}

export function HeroGradientBox({
  theme,
  children,
  style,
}: {
  theme: ThemePalette;
  children: React.ReactNode;
  style?: object;
}) {
  return (
    <View
      style={[
        styles.heroCard,
        { backgroundColor: theme.heroStart, borderColor: "rgba(255,255,255,0.08)" },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={[styles.heroOrbTop, { backgroundColor: theme.heroMid }]}
      />
      <View
        pointerEvents="none"
        style={[styles.heroOrbBottom, { backgroundColor: theme.heroEnd }]}
      />
      {children}
    </View>
  );
}

export function TabHeaderStrip({
  label,
  isPreview,
  onClear,
  theme,
}: {
  label: string;
  isPreview: boolean;
  onClear: () => void;
  theme: ThemePalette;
}) {
  return (
    <View style={styles.tabStrip}>
      <View style={styles.rowGap}>
        <View
          style={[
            styles.badge,
            { backgroundColor: theme.accentSoftBg, borderColor: theme.accentSoftBorder },
          ]}
        >
          <Text style={[styles.badgeText, { color: theme.accentText }]}>{label}</Text>
        </View>
        {isPreview && (
          <View style={[styles.samplePill, { backgroundColor: theme.surfaceMuted }]}>
            <Text style={[styles.samplePillText, { color: theme.textMuted }]}>Sample</Text>
          </View>
        )}
      </View>
      <TouchableOpacity
        onPress={onClear}
        style={[styles.clearBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <RotateCcw size={13} color={theme.textSecondary} />
        <Text style={[styles.clearBtnText, { color: theme.textSecondary }]}>Clear</Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * 1. DISCOUNT CALCULATOR TAB
 */
export function DiscountTab({
  currencyObj,
  toastMessage,
  theme,
}: {
  currencyObj: CurrencyConfig;
  toastMessage: (msg: string) => void;
  theme: ThemePalette;
}) {
  const [originalPrice, setOriginalPrice] = useState("");
  const [discountPct, setDiscountPct] = useState("");
  const [hasExtraDiscount, setHasExtraDiscount] = useState(false);
  const [extraDiscountPct, setExtraDiscountPct] = useState("");
  const [hasTax, setHasTax] = useState(false);
  const [taxPct, setTaxPct] = useState("");

  const hasAnyInput =
    originalPrice.trim() !== "" ||
    discountPct.trim() !== "" ||
    (hasExtraDiscount && extraDiscountPct.trim() !== "") ||
    (hasTax && taxPct.trim() !== "");

  const calc = useMemo(() => {
    const isPreview = !hasAnyInput;
    const base = isPreview ? 2500 : Math.max(0, Number(originalPrice) || 0);
    const d1 = isPreview ? 20 : Math.min(100, Math.max(0, Number(discountPct) || 0));
    const firstDiscountAmt = (base * d1) / 100;
    const afterFirst = base - firstDiscountAmt;

    const d2 = isPreview
      ? 5
      : hasExtraDiscount
      ? Math.min(100, Math.max(0, Number(extraDiscountPct) || 0))
      : 0;
    const extraDiscountAmt = (afterFirst * d2) / 100;
    const discountedSubtotal = afterFirst - extraDiscountAmt;

    const totalDiscountAmt = firstDiscountAmt + extraDiscountAmt;
    const taxRate = isPreview
      ? 18
      : hasTax
      ? Math.max(0, Math.min(100, Number(taxPct) || 0))
      : 0;
    const taxAmt = (discountedSubtotal * taxRate) / 100;
    const finalPayable = discountedSubtotal + taxAmt;

    const netSavings = Math.max(0, base - finalPayable);
    const effectiveOffPct =
      base > 0 ? Math.min(100, Math.max(0, (netSavings / base) * 100)) : 0;

    return {
      isPreview,
      base,
      d1,
      d2,
      taxRate,
      totalDiscountAmt,
      taxAmt,
      finalPayable,
      netSavings,
      effectiveOffPct,
    };
  }, [
    hasAnyInput,
    originalPrice,
    discountPct,
    hasExtraDiscount,
    extraDiscountPct,
    hasTax,
    taxPct,
  ]);

  const handleClear = () => {
    setOriginalPrice("");
    setDiscountPct("");
    setHasExtraDiscount(false);
    setExtraDiscountPct("");
    setHasTax(false);
    setTaxPct("");
    toastMessage("Discount inputs cleared");
  };

  const showExtraRow = calc.isPreview || hasExtraDiscount;
  const showTaxRow = calc.isPreview || hasTax;

  return (
    <View style={styles.tabContent}>
      <TabHeaderStrip
        label="Discount Calculator"
        isPreview={calc.isPreview}
        onClear={handleClear}
        theme={theme}
      />

      <HeroGradientBox theme={theme}>
        <View style={styles.heroTopRow}>
          <Text style={[styles.heroLabel, { color: theme.heroSubtext }]}>
            Final Payable Price
          </Text>
          <View
            style={[
              styles.heroPill,
              {
                backgroundColor: theme.pillHighlightBg,
                borderColor: theme.pillHighlightBorder,
              },
            ]}
          >
            <Sparkles size={12} color={theme.pillHighlightText} />
            <Text style={[styles.heroPillText, { color: theme.pillHighlightText }]}>
              Saved{" "}
              {formatMoney(calc.netSavings, currencyObj, calc.netSavings % 1 === 0 ? 0 : 2)}
            </Text>
          </View>
        </View>

        <Text style={styles.heroAmount}>
          {formatMoney(calc.finalPayable, currencyObj, calc.finalPayable % 1 === 0 ? 0 : 2)}
        </Text>

        <View style={styles.heroBreakdown}>
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { color: theme.heroSubtext }]}>
              Original Price
            </Text>
            <Text style={styles.breakdownValueWhite}>
              {formatMoney(calc.base, currencyObj, calc.base % 1 === 0 ? 0 : 2)}
            </Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { color: theme.barPrimaryText }]}>
              Discount ({calc.d1}%{showExtraRow ? ` + ${calc.d2}% extra` : ""})
            </Text>
            <Text style={[styles.breakdownValueBold, { color: theme.barPrimaryText }]}>
              -
              {formatMoney(
                calc.totalDiscountAmt,
                currencyObj,
                calc.totalDiscountAmt % 1 === 0 ? 0 : 2
              )}
            </Text>
          </View>
          {showTaxRow && (
            <View style={styles.breakdownRow}>
              <Text style={[styles.breakdownLabel, { color: theme.barSecondaryText }]}>
                Tax / GST ({calc.taxRate}%)
              </Text>
              <Text style={[styles.breakdownValueWhite, { color: theme.barSecondaryText }]}>
                +{formatMoney(calc.taxAmt, currencyObj, calc.taxAmt % 1 === 0 ? 0 : 2)}
              </Text>
            </View>
          )}
          <View style={[styles.breakdownRow, { marginTop: 2 }]}>
            <Text style={[styles.breakdownLabel, { color: theme.heroSubtext }]}>
              Effective Savings
            </Text>
            <View style={styles.savingsTag}>
              <Text style={styles.savingsTagText}>{`${calc.effectiveOffPct.toFixed(1)}% OFF`}</Text>
            </View>
          </View>
        </View>
      </HeroGradientBox>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Original Price</Text>
        <View
          style={[
            styles.inputWrap,
            { backgroundColor: theme.surfaceInput, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.prefixSymbol, { color: theme.textMuted }]}>
            {currencyObj.symbol}
          </Text>
          <TextInput
            keyboardType="decimal-pad"
            placeholder="2500"
            placeholderTextColor={theme.textMuted}
            value={originalPrice}
            onChangeText={setOriginalPrice}
            style={[styles.inputField, styles.inputWithPrefix, { color: theme.textPrimary }]}
          />
        </View>

        <Text style={[styles.fieldLabel, { color: theme.textSecondary, marginTop: 16 }]}>
          Discount Percentage (%)
        </Text>
        <View
          style={[
            styles.inputWrap,
            { backgroundColor: theme.surfaceInput, borderColor: theme.border },
          ]}
        >
          <TextInput
            keyboardType="decimal-pad"
            placeholder="20"
            placeholderTextColor={theme.textMuted}
            value={discountPct}
            onChangeText={setDiscountPct}
            style={[styles.inputField, styles.inputWithSuffix, { color: theme.textPrimary }]}
          />
          <Text style={[styles.suffixSymbol, { color: theme.textMuted }]}>%</Text>
        </View>

        <View style={[styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <View style={styles.toggleRow}>
            <View style={styles.flex1}>
              <Text style={[styles.toggleTitle, { color: theme.textPrimary }]}>
                Extra Coupon / Card Discount
              </Text>
              <Text style={[styles.toggleSub, { color: theme.textMuted }]}>
                Applied sequentially after main discount
              </Text>
            </View>
            <ToggleSwitch
              value={hasExtraDiscount}
              onToggle={() => setHasExtraDiscount((prev) => !prev)}
              theme={theme}
              thumbColor="#ffffff"
            />
          </View>

          {hasExtraDiscount && (
            <View
              style={[
                styles.inlineBox,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.borderSubtle },
              ]}
            >
              <Text style={[styles.inlineLabel, { color: theme.textSecondary }]}>
                Extra Discount (%)
              </Text>
              <View
                style={[
                  styles.smallInputWrap,
                  { backgroundColor: theme.surfaceInput, borderColor: theme.border },
                ]}
              >
                <TextInput
                  keyboardType="decimal-pad"
                  placeholder="5"
                  placeholderTextColor={theme.textMuted}
                  value={extraDiscountPct}
                  onChangeText={setExtraDiscountPct}
                  style={[styles.smallInput, { color: theme.textPrimary }]}
                />
                <Text style={[styles.smallSuffix, { color: theme.textMuted }]}>%</Text>
              </View>
            </View>
          )}
        </View>

        <View style={[styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <View style={styles.toggleRow}>
            <View style={styles.flex1}>
              <Text style={[styles.toggleTitle, { color: theme.textPrimary }]}>Add Tax / GST</Text>
              <Text style={[styles.toggleSub, { color: theme.textMuted }]}>
                Calculated on discounted subtotal
              </Text>
            </View>
            <ToggleSwitch
              value={hasTax}
              onToggle={() => setHasTax((prev) => !prev)}
              theme={theme}
            />
          </View>

          {hasTax && (
            <View
              style={[
                styles.inlineBox,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.borderSubtle },
              ]}
            >
              <Text style={[styles.inlineLabel, { color: theme.textSecondary }]}>Tax Rate (%)</Text>
              <View
                style={[
                  styles.smallInputWrap,
                  { backgroundColor: theme.surfaceInput, borderColor: theme.border },
                ]}
              >
                <TextInput
                  keyboardType="decimal-pad"
                  placeholder="18"
                  placeholderTextColor={theme.textMuted}
                  value={taxPct}
                  onChangeText={setTaxPct}
                  style={[styles.smallInput, { color: theme.textPrimary }]}
                />
                <Text style={[styles.smallSuffix, { color: theme.textMuted }]}>%</Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

/**
 * 2. LOAN EMI CALCULATOR TAB
 */
export function LoanEmiTab({
  currencyObj,
  toastMessage,
  theme,
}: {
  currencyObj: CurrencyConfig;
  toastMessage: (msg: string) => void;
  theme: ThemePalette;
}) {
  const [loanAmount, setLoanAmount] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [tenureUnit, setTenureUnit] = useState<"years" | "months">("months");
  const [tenureValue, setTenureValue] = useState("");
  const [showSchedule, setShowSchedule] = useState(false);

  const hasAnyInput =
    loanAmount.trim() !== "" || interestRate.trim() !== "" || tenureValue.trim() !== "";

  const emiData = useMemo(() => {
    const isPreview = !hasAnyInput;
    const P = isPreview ? 500000 : Math.max(0, Number(loanAmount) || 0);
    const annualRate = isPreview ? 8.5 : Math.max(0, Number(interestRate) || 0);
    const rawTenure = isPreview ? 36 : Math.max(0, Number(tenureValue) || 0);
    const n = isPreview
      ? 36
      : tenureUnit === "years"
      ? Math.max(0, Math.round(rawTenure * 12))
      : Math.max(0, Math.round(rawTenure));

    const r = annualRate / 12 / 100;
    let emi = 0;
    if (P > 0 && n > 0) {
      if (r === 0) {
        emi = P / n;
      } else {
        const factor = Math.pow(1 + r, n);
        emi = (P * r * factor) / (factor - 1);
      }
    }

    const totalPayment = emi * n;
    const totalInterest = Math.max(0, totalPayment - P);
    const principalSharePct = totalPayment > 0 ? (P / totalPayment) * 100 : 0;
    const interestSharePct = totalPayment > 0 ? Math.max(0, 100 - principalSharePct) : 0;

    let balance = P;
    const firstThreeMonths: Array<{
      month: number;
      principal: number;
      interest: number;
      balance: number;
    }> = [];
    let year1Principal = 0;
    let year1Interest = 0;
    const previewMonths = Math.min(n, 12);

    if (P > 0 && n > 0) {
      for (let month = 1; month <= previewMonths; month++) {
        const interestForMonth = r === 0 ? 0 : balance * r;
        const principalForMonth = Math.min(balance, Math.max(0, emi - interestForMonth));
        balance = Math.max(0, balance - principalForMonth);
        year1Principal += principalForMonth;
        year1Interest += interestForMonth;
        if (month <= 3) {
          firstThreeMonths.push({
            month,
            principal: principalForMonth,
            interest: interestForMonth,
            balance,
          });
        }
      }
    }

    return {
      isPreview,
      P,
      n,
      emi,
      totalPayment,
      totalInterest,
      principalSharePct,
      interestSharePct,
      firstThreeMonths,
      year1Principal,
      year1Interest,
      year1MonthsCount: previewMonths,
    };
  }, [hasAnyInput, loanAmount, interestRate, tenureUnit, tenureValue]);

  const handleClear = () => {
    setLoanAmount("");
    setInterestRate("");
    setTenureValue("");
    setShowSchedule(false);
    toastMessage("Loan EMI inputs cleared");
  };

  return (
    <View style={styles.tabContent}>
      <TabHeaderStrip
        label="Loan EMI Calculator"
        isPreview={emiData.isPreview}
        onClear={handleClear}
        theme={theme}
      />

      <HeroGradientBox theme={theme}>
        <View style={styles.heroTopRow}>
          <Text style={[styles.heroLabel, { color: theme.heroSubtext }]}>Monthly EMI</Text>
          <View style={styles.heroBadgeDark}>
            <Text style={styles.heroBadgeDarkText}>
              {emiData.n} {emiData.n === 1 ? "month" : "months"}
            </Text>
          </View>
        </View>

        <View style={styles.rowBaseline}>
          <Text style={styles.heroAmount}>
            {formatMoney(emiData.emi, currencyObj, emiData.emi % 1 === 0 ? 0 : 2)}
          </Text>
          <Text style={styles.perMonth}>/mo</Text>
        </View>

        <View style={styles.barSection}>
          <View style={styles.barLabels}>
            <View style={styles.rowGapSmall}>
              <View style={[styles.dot, { backgroundColor: theme.barPrimary }]} />
              <Text style={[styles.barLabelText, { color: theme.barPrimaryText }]}>
                Principal {emiData.principalSharePct.toFixed(1)}%
              </Text>
            </View>
            <View style={styles.rowGapSmall}>
              <View style={[styles.dot, { backgroundColor: theme.barSecondary }]} />
              <Text style={[styles.barLabelText, { color: theme.barSecondaryText }]}>
                Interest {emiData.interestSharePct.toFixed(1)}%
              </Text>
            </View>
          </View>
          <View style={styles.barTrack}>
            <View
              style={{
                flex: Math.max(0.01, emiData.principalSharePct),
                backgroundColor: theme.barPrimary,
              }}
            />
            <View
              style={{
                flex: Math.max(0.01, emiData.interestSharePct),
                backgroundColor: theme.barSecondary,
              }}
            />
          </View>
        </View>

        <View style={styles.metricsGrid}>
          <View style={styles.metricTile}>
            <Text style={styles.metricCaption}>Principal</Text>
            <Text style={styles.metricValue} numberOfLines={1}>
              {formatCompactMoney(emiData.P, currencyObj)}
            </Text>
          </View>
          <View style={styles.metricTile}>
            <Text style={styles.metricCaption}>Total Interest</Text>
            <Text style={[styles.metricValue, { color: theme.barSecondaryText }]} numberOfLines={1}>
              {formatCompactMoney(emiData.totalInterest, currencyObj)}
            </Text>
          </View>
          <View style={styles.metricTile}>
            <Text style={styles.metricCaption}>Total Payable</Text>
            <Text style={[styles.metricValue, { color: theme.barPrimaryText }]} numberOfLines={1}>
              {formatCompactMoney(emiData.totalPayment, currencyObj)}
            </Text>
          </View>
        </View>

        {emiData.firstThreeMonths.length > 0 && (
          <View style={styles.scheduleWrap}>
            <TouchableOpacity
              onPress={() => setShowSchedule((prev) => !prev)}
              style={styles.scheduleToggle}
            >
              <Text style={styles.scheduleToggleText}>
                {showSchedule ? "Hide Schedule Snippet" : "Preview First 3 Months & Year 1"}
              </Text>
              {showSchedule ? (
                <ChevronUp size={15} color="#ffffff" />
              ) : (
                <ChevronDown size={15} color="#ffffff" />
              )}
            </TouchableOpacity>

            {showSchedule && (
              <View style={styles.scheduleBox}>
                <Text style={styles.scheduleSummary}>
                  First {emiData.year1MonthsCount}{" "}
                  {emiData.year1MonthsCount === 1 ? "Mo" : "Mos"} Total: Prin{" "}
                  <Text style={{ color: theme.barPrimaryText, fontWeight: "700" }}>
                    {formatCompactMoney(emiData.year1Principal, currencyObj)}
                  </Text>{" "}
                  • Int{" "}
                  <Text style={{ color: theme.barSecondaryText, fontWeight: "700" }}>
                    {formatCompactMoney(emiData.year1Interest, currencyObj)}
                  </Text>
                </Text>
                {emiData.firstThreeMonths.map((row) => (
                  <View key={row.month} style={styles.scheduleRow}>
                    <Text style={styles.scheduleMonth}>Mo {row.month}</Text>
                    <Text style={[styles.scheduleCell, { color: theme.barPrimaryText }]}>
                      P: {formatCompactMoney(row.principal, currencyObj)}
                    </Text>
                    <Text style={[styles.scheduleCell, { color: theme.barSecondaryText }]}>
                      I: {formatCompactMoney(row.interest, currencyObj)}
                    </Text>
                    <Text style={styles.scheduleBal}>
                      Bal: {formatCompactMoney(row.balance, currencyObj)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </HeroGradientBox>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Loan Amount</Text>
        <View
          style={[
            styles.inputWrap,
            { backgroundColor: theme.surfaceInput, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.prefixSymbol, { color: theme.textMuted }]}>
            {currencyObj.symbol}
          </Text>
          <TextInput
            keyboardType="decimal-pad"
            placeholder="500000"
            placeholderTextColor={theme.textMuted}
            value={loanAmount}
            onChangeText={setLoanAmount}
            style={[styles.inputField, styles.inputWithPrefix, { color: theme.textPrimary }]}
          />
        </View>

        <View style={[styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            Annual Interest Rate (%)
          </Text>
          <View
            style={[
              styles.inputWrap,
              { backgroundColor: theme.surfaceInput, borderColor: theme.border },
            ]}
          >
            <TextInput
              keyboardType="decimal-pad"
              placeholder="8.5"
              placeholderTextColor={theme.textMuted}
              value={interestRate}
              onChangeText={setInterestRate}
              style={[styles.inputField, styles.inputWithSuffix, { color: theme.textPrimary }]}
            />
            <Text style={[styles.suffixSymbol, { color: theme.textMuted }]}>%</Text>
          </View>
        </View>

        <View style={[styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <View style={styles.tenureHeader}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary, marginBottom: 0 }]}>
              Loan Tenure
            </Text>
            <View
              style={[
                styles.segmentRow,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.borderSubtle },
              ]}
            >
              {(["months", "years"] as const).map((unit) => {
                const active = tenureUnit === unit;
                return (
                  <TouchableOpacity
                    key={unit}
                    onPress={() => setTenureUnit(unit)}
                    style={[
                      styles.segmentBtn,
                      active && { backgroundColor: theme.surface },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? theme.textPrimary : theme.textMuted },
                      ]}
                    >
                      {unit === "months" ? "Months" : "Years"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View
            style={[
              styles.inputWrap,
              { backgroundColor: theme.surfaceInput, borderColor: theme.border },
            ]}
          >
            <TextInput
              keyboardType="decimal-pad"
              placeholder={tenureUnit === "years" ? "3" : "36"}
              placeholderTextColor={theme.textMuted}
              value={tenureValue}
              onChangeText={setTenureValue}
              style={[styles.inputField, styles.inputWithUnit, { color: theme.textPrimary }]}
            />
            <Text style={[styles.unitLabel, { color: theme.textMuted }]}>
              {tenureUnit === "years" ? "Years" : "Months"}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * 3. SPLIT BILL CALCULATOR TAB
 */
export interface SplitPerson {
  id: number;
  name: string;
  weight: number;
  excluded: boolean;
  settled: boolean;
}

export function SplitBillTab({
  currencyObj,
  toastMessage,
  theme,
}: {
  currencyObj: CurrencyConfig;
  toastMessage: (msg: string) => void;
  theme: ThemePalette;
}) {
  const [billAmount, setBillAmount] = useState("");
  const [tipPct, setTipPct] = useState("");
  const [taxPct, setTaxPct] = useState("");
  const [peopleCountInput, setPeopleCountInput] = useState("");
  const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal");
  const [people, setPeople] = useState<SplitPerson[]>([]);

  const hasAnyInput =
    billAmount.trim() !== "" ||
    tipPct.trim() !== "" ||
    taxPct.trim() !== "" ||
    peopleCountInput.trim() !== "" ||
    people.length > 0;

  const addPerson = () => {
    setPeople((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        name: "",
        weight: 1,
        excluded: false,
        settled: false,
      },
    ]);
  };

  const removePerson = (id: number) => {
    setPeople((prev) => prev.filter((p) => p.id !== id));
  };

  const updatePerson = (id: number, patch: Partial<SplitPerson>) => {
    setPeople((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const splitSummary = useMemo(() => {
    const isPreview = !hasAnyInput;
    const subtotal = isPreview ? 3600 : Math.max(0, Number(billAmount) || 0);
    const tipRate = isPreview ? 10 : Math.max(0, Number(tipPct) || 0);
    const taxRate = isPreview ? 5 : Math.max(0, Number(taxPct) || 0);
    const tipAmount = (subtotal * tipRate) / 100;
    const taxAmount = (subtotal * taxRate) / 100;
    const grandTotal = subtotal + tipAmount + taxAmount;

    const activeParticipants = people.filter((p) => !p.excluded);
    const typedPeopleCount = Math.max(0, Math.floor(Number(peopleCountInput) || 0));

    let perPersonShares = people.map((p) => ({ ...p, share: 0 }));

    if (activeParticipants.length > 0 && grandTotal > 0) {
      if (splitMode === "equal") {
        const equalShare = grandTotal / activeParticipants.length;
        perPersonShares = people.map((p) => ({
          ...p,
          share: p.excluded ? 0 : equalShare,
        }));
      } else {
        const totalWeight = activeParticipants.reduce(
          (sum, p) => sum + Math.max(0, Number(p.weight) || 0),
          0
        );
        if (totalWeight > 0) {
          perPersonShares = people.map((p) => {
            if (p.excluded) return { ...p, share: 0 };
            const w = Math.max(0, Number(p.weight) || 0);
            return { ...p, share: (grandTotal * w) / totalWeight };
          });
        } else {
          const fallbackShare = grandTotal / activeParticipants.length;
          perPersonShares = people.map((p) => ({
            ...p,
            share: p.excluded ? 0 : fallbackShare,
          }));
        }
      }
    }

    const settledAmount = perPersonShares
      .filter((p) => p.settled && !p.excluded)
      .reduce((acc, p) => acc + p.share, 0);

    const remainingToCollect = Math.max(0, grandTotal - settledAmount);

    let effectivePeopleCount = activeParticipants.length;
    let representativeShare = 0;

    if (isPreview) {
      effectivePeopleCount = 4;
      representativeShare = grandTotal / 4;
    } else if (activeParticipants.length > 0) {
      effectivePeopleCount = activeParticipants.length;
      representativeShare = perPersonShares.find((p) => !p.excluded)?.share || 0;
    } else if (typedPeopleCount > 0) {
      effectivePeopleCount = typedPeopleCount;
      representativeShare = grandTotal / typedPeopleCount;
    }

    return {
      isPreview,
      subtotal,
      tipRate,
      tipAmount,
      taxRate,
      taxAmount,
      grandTotal,
      activeCount: effectivePeopleCount,
      perPersonShares,
      settledAmount,
      remainingToCollect,
      representativeShare,
    };
  }, [hasAnyInput, billAmount, tipPct, taxPct, peopleCountInput, people, splitMode]);

  const handleClear = () => {
    setBillAmount("");
    setTipPct("");
    setTaxPct("");
    setPeopleCountInput("");
    setSplitMode("equal");
    setPeople([]);
    toastMessage("Split Bill inputs cleared");
  };

  return (
    <View style={styles.tabContent}>
      <TabHeaderStrip
        label="Split Bill Calculator"
        isPreview={splitSummary.isPreview}
        onClear={handleClear}
        theme={theme}
      />

      <HeroGradientBox theme={theme}>
        <View style={styles.heroTopRow}>
          <Text style={[styles.heroLabel, { color: theme.heroSubtext }]}>
            {splitMode === "equal" ? "Per-Person Share" : "Base Share (1x)"}
          </Text>
          <View
            style={[
              styles.heroPill,
              {
                backgroundColor: theme.pillHighlightBg,
                borderColor: theme.pillHighlightBorder,
              },
            ]}
          >
            <Text style={[styles.heroPillText, { color: theme.pillHighlightText }]}>
              {splitSummary.activeCount} {splitSummary.activeCount === 1 ? "person" : "people"}
            </Text>
          </View>
        </View>

        <Text style={styles.heroAmount}>
          {formatMoney(
            splitSummary.representativeShare,
            currencyObj,
            splitSummary.representativeShare % 1 === 0 ? 0 : 2
          )}
        </Text>

        <View style={styles.heroBreakdown}>
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { color: theme.heroSubtext }]}>Bill Subtotal</Text>
            <Text style={styles.breakdownValueWhite}>
              {formatMoney(
                splitSummary.subtotal,
                currencyObj,
                splitSummary.subtotal % 1 === 0 ? 0 : 2
              )}
            </Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { color: theme.barPrimaryText }]}>
              Tip ({splitSummary.tipRate}%)
            </Text>
            <Text style={[styles.breakdownValueBold, { color: theme.barPrimaryText }]}>
              +
              {formatMoney(
                splitSummary.tipAmount,
                currencyObj,
                splitSummary.tipAmount % 1 === 0 ? 0 : 2
              )}
            </Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { color: theme.barSecondaryText }]}>
              Tax ({splitSummary.taxRate}%)
            </Text>
            <Text style={[styles.breakdownValueBold, { color: theme.barSecondaryText }]}>
              +
              {formatMoney(
                splitSummary.taxAmount,
                currencyObj,
                splitSummary.taxAmount % 1 === 0 ? 0 : 2
              )}
            </Text>
          </View>
          <View style={[styles.breakdownRow, styles.grandTotalRow]}>
            <Text style={styles.grandTotalText}>Grand Total</Text>
            <Text style={styles.grandTotalText}>
              {formatMoney(
                splitSummary.grandTotal,
                currencyObj,
                splitSummary.grandTotal % 1 === 0 ? 0 : 2
              )}
            </Text>
          </View>
        </View>

        <View style={styles.settlementRow}>
          <Text style={[styles.settlementText, { color: theme.heroSubtext }]}>
            Collected:{" "}
            <Text style={{ color: theme.barPrimaryText, fontWeight: "700" }}>
              {formatMoney(
                splitSummary.settledAmount,
                currencyObj,
                splitSummary.settledAmount % 1 === 0 ? 0 : 2
              )}
            </Text>
          </Text>
          <Text style={[styles.settlementText, { color: theme.heroSubtext }]}>
            Pending:{" "}
            <Text style={{ color: theme.barSecondaryText, fontWeight: "700" }}>
              {formatMoney(
                splitSummary.remainingToCollect,
                currencyObj,
                splitSummary.remainingToCollect % 1 === 0 ? 0 : 2
              )}
            </Text>
          </Text>
        </View>
      </HeroGradientBox>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Bill Subtotal</Text>
        <View
          style={[
            styles.inputWrap,
            { backgroundColor: theme.surfaceInput, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.prefixSymbol, { color: theme.textMuted }]}>
            {currencyObj.symbol}
          </Text>
          <TextInput
            keyboardType="decimal-pad"
            placeholder="3600"
            placeholderTextColor={theme.textMuted}
            value={billAmount}
            onChangeText={setBillAmount}
            style={[styles.inputField, styles.inputWithPrefix, { color: theme.textPrimary }]}
          />
        </View>

        <View style={[styles.twoCol, styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Tip (%)</Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.surfaceInput, borderColor: theme.border },
              ]}
            >
              <TextInput
                keyboardType="decimal-pad"
                placeholder="10"
                placeholderTextColor={theme.textMuted}
                value={tipPct}
                onChangeText={setTipPct}
                style={[styles.inputField, styles.inputWithSuffix, { color: theme.textPrimary }]}
              />
              <Text style={[styles.suffixSymbol, { color: theme.textMuted }]}>%</Text>
            </View>
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Tax (%)</Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.surfaceInput, borderColor: theme.border },
              ]}
            >
              <TextInput
                keyboardType="decimal-pad"
                placeholder="5"
                placeholderTextColor={theme.textMuted}
                value={taxPct}
                onChangeText={setTaxPct}
                style={[styles.inputField, styles.inputWithSuffix, { color: theme.textPrimary }]}
              />
              <Text style={[styles.suffixSymbol, { color: theme.textMuted }]}>%</Text>
            </View>
          </View>
        </View>

        <View style={[styles.twoCol, styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Number of People
            </Text>
            <TextInput
              keyboardType="number-pad"
              placeholder="4"
              placeholderTextColor={theme.textMuted}
              value={peopleCountInput}
              onChangeText={setPeopleCountInput}
              style={[
                styles.plainInput,
                {
                  backgroundColor: theme.surfaceInput,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
            />
          </View>
          <TouchableOpacity
            onPress={addPerson}
            style={[styles.addBtn, { backgroundColor: theme.accentSolid }]}
          >
            <Plus size={14} color={theme.accentSolidText} />
            <Text style={[styles.addBtnText, { color: theme.accentSolidText }]}>Add Person</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Split Mode</Text>
          <View style={[styles.modeGrid, { backgroundColor: theme.surfaceMuted }]}>
            {(["equal", "custom"] as const).map((mode) => {
              const active = splitMode === mode;
              return (
                <TouchableOpacity
                  key={mode}
                  onPress={() => setSplitMode(mode)}
                  style={[styles.modeBtn, active && { backgroundColor: theme.surface }]}
                >
                  <Text
                    style={[
                      styles.modeBtnText,
                      { color: active ? theme.textPrimary : theme.textMuted },
                    ]}
                  >
                    {mode === "equal" ? "Equal Split" : "Custom / Weights"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.sectionHeadingRow}>
          <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>
            PER-PERSON BREAKDOWN
          </Text>
          <Text style={[styles.sectionCount, { color: theme.textMuted }]}>
            {people.length} total
          </Text>
        </View>

        {people.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: theme.textSecondary }]}>
              No people added yet
            </Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              Use &ldquo;Add Person&rdquo; above to split the bill.
            </Text>
          </View>
        ) : (
          <View style={styles.peopleList}>
            {splitSummary.perPersonShares.map((person, index) => (
              <View
                key={person.id}
                style={[
                  styles.personCard,
                  {
                    backgroundColor: person.settled ? theme.accentSoftBg : theme.surfaceMuted,
                    borderColor: person.settled ? theme.accentSoftBorder : theme.borderSubtle,
                    opacity: person.excluded ? 0.75 : 1,
                  },
                ]}
              >
                <View style={styles.personTop}>
                  <View style={styles.personLeft}>
                    <View
                      style={[
                        styles.avatar,
                        {
                          backgroundColor: person.settled
                            ? theme.accentSolid
                            : theme.accentSoftBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarText,
                          {
                            color: person.settled ? theme.accentSolidText : theme.accentText,
                          },
                        ]}
                      >
                        {index + 1}
                      </Text>
                    </View>
                    <TextInput
                      value={person.name}
                      placeholder={`Person ${index + 1}`}
                      placeholderTextColor={theme.textMuted}
                      onChangeText={(name) => updatePerson(person.id, { name })}
                      style={[styles.personNameInput, { color: theme.textPrimary }]}
                    />
                  </View>

                  <View style={styles.personRight}>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={[styles.personShare, { color: theme.textPrimary }]}>
                        {person.excluded
                          ? formatMoney(0, currencyObj, 0)
                          : formatMoney(
                              person.share,
                              currencyObj,
                              person.share % 1 === 0 ? 0 : 2
                            )}
                      </Text>
                      {person.excluded && (
                        <Text style={styles.excludedLabel}>Excluded</Text>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => removePerson(person.id)}
                      style={[
                        styles.removeBtn,
                        { backgroundColor: theme.surfaceInput, borderColor: theme.border },
                      ]}
                    >
                      <Minus size={13} color={theme.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={[styles.personBottom, { borderTopColor: theme.borderSubtle }]}>
                  <View style={styles.rowGapSmall}>
                    {splitMode === "custom" && (
                      <>
                        <Text style={[styles.weightLabel, { color: theme.textMuted }]}>
                          Weight:
                        </Text>
                        <TextInput
                          keyboardType="decimal-pad"
                          editable={!person.excluded}
                          value={String(person.weight)}
                          onChangeText={(txt) =>
                            updatePerson(person.id, {
                              weight: Math.max(0, Number(txt) || 0),
                            })
                          }
                          style={[
                            styles.weightInput,
                            {
                              backgroundColor: theme.surfaceInput,
                              borderColor: theme.border,
                              color: theme.textPrimary,
                            },
                          ]}
                        />
                      </>
                    )}
                    <TouchableOpacity
                      onPress={() =>
                        updatePerson(person.id, {
                          excluded: !person.excluded,
                          settled: !person.excluded ? false : person.settled,
                        })
                      }
                      style={[
                        styles.excludeBtn,
                        person.excluded
                          ? styles.excludeBtnActive
                          : {
                              backgroundColor: theme.surfaceInput,
                              borderColor: theme.border,
                            },
                      ]}
                    >
                      <Text
                        style={[
                          styles.excludeBtnText,
                          { color: person.excluded ? "#b45309" : theme.textSecondary },
                        ]}
                      >
                        {person.excluded ? "Include" : "Exclude"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {!person.excluded && (
                    <TouchableOpacity
                      onPress={() => updatePerson(person.id, { settled: !person.settled })}
                      style={[
                        styles.paidBtn,
                        person.settled
                          ? { backgroundColor: theme.accentSolid }
                          : {
                              backgroundColor: theme.surfaceInput,
                              borderColor: theme.border,
                              borderWidth: 1,
                            },
                      ]}
                    >
                      {person.settled && <Check size={12} color={theme.accentSolidText} />}
                      <Text
                        style={[
                          styles.paidBtnText,
                          {
                            color: person.settled ? theme.accentSolidText : theme.textSecondary,
                          },
                        ]}
                      >
                        {person.settled ? "Settled" : "Mark Paid"}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

/**
 * Main PocketCalc Native App
 */
