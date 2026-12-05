import React, { useState } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Eye,
  EyeOff,
  Receipt,
  HandCoins,
  PieChart,
  Zap,
  BarChart3,
  Repeat,
  ChevronRight,
  Moon,
  Sun,
} from "lucide-react-native";
import { Caption, FinancialAmount } from "@/components/ui/typography";
import { QuickLogModal } from "@/components/QuickLogModal";
import { PaymentMethodsSetupModal } from "@/components/PaymentMethodsSetupModal";
import { SwipeTabView } from "@/components/SwipeTabView";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useThemeStore } from "@/store/useThemeStore";
import { useAppTheme } from "@/lib/theme";
import { formatCurrencyFromPaise } from "@/lib/utils";
import { WageLogo } from "@/components/ui/wage-logo";
import { Transaction, TransactionType } from "@/types";

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const [hideBalances, setHideBalances] = useState(false);
  const [quickModalType, setQuickModalType] = useState<TransactionType | null>(null);
  const [setupDismissed, setSetupDismissed] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const profile = useAuthStore((s) => s.profile);

  const isHydrated = useFinanceStore((s) => s.isHydrated);
  const accounts = useFinanceStore((s) => s.accounts);
  const transactions = useFinanceStore((s) => s.transactions);
  const addTransaction = useFinanceStore((s) => s.addTransaction);
  const budgets = useFinanceStore((s) => s.budgets);
  const overallMonthlyBudgets = useFinanceStore((s) => s.overallMonthlyBudgets);
  const debts = useFinanceStore((s) => s.debts);
  const subscriptions = useFinanceStore((s) => s.subscriptions);

  const activeSubs = subscriptions.filter((s) => s.status === "active");
  const monthlySubsPaise = activeSubs.reduce((sum, s) => {
    if (s.billing_cycle === "weekly") return sum + s.amount_paise * 4.33;
    if (s.billing_cycle === "quarterly") return sum + s.amount_paise / 3;
    if (s.billing_cycle === "yearly") return sum + s.amount_paise / 12;
    return sum + s.amount_paise;
  }, 0);

  const totalBalancePaise = accounts.reduce(
    (sum, acc) => sum + (acc.is_active ? acc.current_balance_paise : 0),
    0
  );

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const greeting =
    now.getHours() < 12 
      ? "Good morning"
      : now.getHours() < 17
      ? "Good afternoon"
      : "Good evening";

  const monthlyTransactions = transactions.filter((t) => {
    const d = new Date(t.transaction_date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const monthlyIncomePaise = monthlyTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount_paise, 0);

  const monthlyExpensesPaise = monthlyTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount_paise, 0);

  const netSavingsPaise = Math.max(0, monthlyIncomePaise - monthlyExpensesPaise);

  const monthKey = `${currentYear}-${currentMonth + 1}`;
  const totalBudgetPaise =
    overallMonthlyBudgets[monthKey] ??
    budgets
      .filter((b) => b.month === currentMonth + 1 && b.year === currentYear)
      .reduce((sum, b) => sum + b.limit_amount_paise, 0);

  const remainingBudgetPaise = Math.max(0, totalBudgetPaise - monthlyExpensesPaise);
  const budgetPct =
    totalBudgetPaise > 0
      ? Math.min(100, Math.round((monthlyExpensesPaise / totalBudgetPaise) * 100))
      : 0;

  const pendingDebts = debts.filter((d) => d.status !== "settled");
  const lentTotal = pendingDebts
    .filter((d) => d.direction === "given")
    .reduce((s, d) => s + (d.amount_paise - d.settled_paise), 0);
  const borrowedTotal = pendingDebts
    .filter((d) => d.direction === "taken")
    .reduce((s, d) => s + (d.amount_paise - d.settled_paise), 0);

  const recentTransactions = transactions.slice(0, 4);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const quickTemplates: Transaction[] = [];
  const seenKeys = new Set<string>();
  for (const tx of transactions) {
    if (tx.type === "transfer") continue;
    const key = `${tx.description.toLowerCase()}-${tx.amount_paise}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      quickTemplates.push(tx);
    }
    if (quickTemplates.length >= 4) break;
  }

  const handleRepeatTap = (tx: Transaction) => {
    const accountId = tx.account_id || accounts[0]?.id;
    if (!accountId) return;
    addTransaction({
      user_id: "local-user",
      account_id: accountId,
      category_id: tx.category_id ?? null,
      destination_account_id: null,
      amount_paise: tx.amount_paise,
      type: tx.type,
      description: tx.description,
      platform: tx.platform,
      payment_mode: tx.payment_mode || "upi",
      upi_app: tx.upi_app,
      transaction_date: new Date().toISOString(),
    });
    showToast(
      `Logged ${tx.description} (${formatCurrencyFromPaise(tx.amount_paise, {
        showDecimals: false,
      })})`
    );
  };

  return (
    <SwipeTabView tabIndex={0}>
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* Top Header */}
      <View
        style={{
          paddingTop: Math.max(insets.top, Platform.OS === "android" ? 44 : 20),
          paddingHorizontal: 20,
          paddingBottom: 12,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <WageLogo size={34} />
          <View>
            <Text style={{ fontSize: 11, fontWeight: "700", color: theme.textMuted, textTransform: "uppercase" }}>
              {greeting}, {profile?.name ? profile.name.split(" ")[0] : "there"}
            </Text>
            <Text style={{ fontSize: 14, fontWeight: "900", color: theme.text }}>
              {now.toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
              })}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <TouchableOpacity
            onPress={toggleTheme}
            activeOpacity={0.75}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: theme.card,
              borderWidth: 1,
              borderColor: theme.border,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {theme.isDark ? (
              <Sun size={16} color={theme.accent} />
            ) : (
              <Moon size={16} color={theme.text} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push("/analytics")}
            activeOpacity={0.75}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: theme.card,
              borderWidth: 1,
              borderColor: theme.border,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <BarChart3 size={16} color={theme.text} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setHideBalances(!hideBalances)}
            activeOpacity={0.75}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: theme.card,
              borderWidth: 1,
              borderColor: theme.border,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {hideBalances ? (
              <EyeOff size={16} color={theme.textMuted} />
            ) : (
              <Eye size={16} color={theme.text} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 115 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Hero Balance Card */}
        <View
          style={{
            backgroundColor: theme.card,
            borderRadius: 28,
            padding: 20,
            marginBottom: 14,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <TouchableOpacity
            onPress={() => router.push("/accounts")}
            activeOpacity={0.75}
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}
          >
            <Caption>TOTAL BALANCE</Caption>
            <Text style={{ fontSize: 11, fontWeight: "700", color: theme.textMuted }}>
              Methods ({accounts.length}) →
            </Text>
          </TouchableOpacity>

          {hideBalances ? (
            <Text style={{ fontSize: 30, fontWeight: "900", color: theme.text, marginBottom: 14 }}>
              ₹ ••••••••
            </Text>
          ) : (
            <FinancialAmount
              amountPaise={totalBalancePaise}
              type="neutral"
              className="text-3xl font-black mb-4"
            />
          )}

          {/* Monthly Cashflow Row */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 10,
              paddingHorizontal: 14,
              backgroundColor: theme.cardAlt,
              borderRadius: 16,
              marginBottom: 14,
            }}
          >
            <View>
              <Text style={{ fontSize: 10, fontWeight: "700", color: theme.textMuted, textTransform: "uppercase" }}>
                Income
              </Text>
              <Text style={{ fontSize: 13, fontWeight: "900", color: theme.income, marginTop: 2 }}>
                {hideBalances ? "₹ ••••" : `+${formatCurrencyFromPaise(monthlyIncomePaise, { showDecimals: false })}`}
              </Text>
            </View>

            <View style={{ width: 1, height: 22, backgroundColor: theme.border }} />

            <View>
              <Text style={{ fontSize: 10, fontWeight: "700", color: theme.textMuted, textTransform: "uppercase" }}>
                Spent
              </Text>
              <Text style={{ fontSize: 13, fontWeight: "900", color: theme.text, marginTop: 2 }}>
                {hideBalances ? "₹ ••••" : `-${formatCurrencyFromPaise(monthlyExpensesPaise, { showDecimals: false })}`}
              </Text>
            </View>

            <View style={{ width: 1, height: 22, backgroundColor: theme.border }} />

            <View>
              <Text style={{ fontSize: 10, fontWeight: "700", color: theme.textMuted, textTransform: "uppercase" }}>
                Saved
              </Text>
              <Text style={{ fontSize: 13, fontWeight: "900", color: theme.accent, marginTop: 2 }}>
                {hideBalances ? "₹ ••••" : formatCurrencyFromPaise(netSavingsPaise, { showDecimals: false })}
              </Text>
            </View>
          </View>

          {/* Compact Quick Actions */}
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity
              onPress={() => setQuickModalType("expense")}
              activeOpacity={0.85}
              style={{
                flex: 1,
                backgroundColor: theme.isDark ? theme.cardAlt : "#121214",
                paddingVertical: 11,
                borderRadius: 999,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                borderWidth: theme.isDark ? 1 : 0,
                borderColor: theme.border,
              }}
            >
              <ArrowUpRight size={15} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={{ fontSize: 13, fontWeight: "800", color: "#FFFFFF" }}>
                Expense
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setQuickModalType("income")}
              activeOpacity={0.85}
              style={{
                flex: 1,
                backgroundColor: theme.accent,
                paddingVertical: 11,
                borderRadius: 999,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <ArrowDownLeft size={15} color={theme.accentText} strokeWidth={2.4} />
              <Text style={{ fontSize: 13, fontWeight: "800", color: theme.accentText }}>
                Income
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setQuickModalType("transfer")}
              activeOpacity={0.85}
              style={{
                width: 42,
                height: 42,
                backgroundColor: theme.cardAlt,
                borderRadius: 21,
                borderWidth: 1,
                borderColor: theme.border,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ArrowLeftRight size={15} color={theme.text} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          {/* 1-Tap Repeat Chips */}
          {quickTemplates.length > 0 && (
            <View style={{ marginTop: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 7 }}>
                <Zap size={11} color={theme.accent} strokeWidth={2.6} />
                <Text style={{ fontSize: 10, fontWeight: "800", color: theme.textMuted, textTransform: "uppercase", letterSpacing: 0.6 }}>
                  1-Tap Repeat
                </Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {quickTemplates.map((tpl) => (
                  <TouchableOpacity
                    key={tpl.id}
                    onPress={() => handleRepeatTap(tpl)}
                    activeOpacity={0.75}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 5,
                      paddingHorizontal: 11,
                      paddingVertical: 6,
                      borderRadius: 999,
                      backgroundColor: theme.cardAlt,
                      borderWidth: 1,
                      borderColor: theme.border,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "800", color: theme.text }} numberOfLines={1}>
                      {tpl.description}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "900",
                        color: tpl.type === "income" ? theme.income : theme.text,
                      }}
                    >
                      {tpl.type === "income" ? "+" : ""}
                      {formatCurrencyFromPaise(tpl.amount_paise, { showDecimals: false })}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* 2. Glanceable 2-Column Pulse: Budgets + Debts */}
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/budgets")}
            style={{
              flex: 1,
              backgroundColor: theme.card,
              borderRadius: 22,
              padding: 14,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <PieChart size={14} color={theme.accent} />
                <Text style={{ fontSize: 11, fontWeight: "900", color: theme.text, textTransform: "uppercase" }}>
                  Budget
                </Text>
              </View>
              {totalBudgetPaise > 0 && (
                <Text style={{ fontSize: 11, fontWeight: "900", color: budgetPct > 90 ? theme.expense : theme.text }}>
                  {budgetPct}%
                </Text>
              )}
            </View>
            {totalBudgetPaise > 0 ? (
              <>
                <Text style={{ fontSize: 15, fontWeight: "900", color: theme.text }}>
                  {hideBalances ? "₹ ••••" : formatCurrencyFromPaise(remainingBudgetPaise, { showDecimals: false })}
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
                  left this month
                </Text>
              </>
            ) : (
              <>
                <Text style={{ fontSize: 13, fontWeight: "800", color: theme.text }}>
                  Set Ceiling
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
                  Tap to plan →
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.navigate("/(tabs)/debts")}
            style={{
              flex: 1,
              backgroundColor: theme.card,
              borderRadius: 22,
              padding: 14,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <HandCoins size={14} color={theme.accent} />
                <Text style={{ fontSize: 11, fontWeight: "900", color: theme.text, textTransform: "uppercase" }}>
                  Debts
                </Text>
              </View>
              <Text style={{ fontSize: 10, fontWeight: "700", color: theme.textMuted }}>
                {pendingDebts.length} open
              </Text>
            </View>
            <Text style={{ fontSize: 13, fontWeight: "900", color: theme.income }} numberOfLines={1}>
              +{hideBalances ? "••••" : formatCurrencyFromPaise(lentTotal, { showDecimals: false })} lent
            </Text>
            <Text style={{ fontSize: 12, fontWeight: "800", color: theme.expense, marginTop: 2 }} numberOfLines={1}>
              -{hideBalances ? "••••" : formatCurrencyFromPaise(borrowedTotal, { showDecimals: false })} owed
            </Text>
          </TouchableOpacity>
        </View>

        {/* Compact Subscriptions & Bills Bar */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push("/subscriptions")}
          style={{
            backgroundColor: theme.card,
            borderRadius: 20,
            paddingHorizontal: 14,
            paddingVertical: 12,
            marginBottom: 18,
            borderWidth: 1,
            borderColor: theme.border,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: theme.isDark ? "#1E2238" : "#EEF2FF",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Repeat size={15} color={theme.isDark ? "#818CF8" : "#4F46E5"} />
            </View>
            <View>
              <Text style={{ fontSize: 12, fontWeight: "800", color: theme.text }}>
                Subscriptions & Bills
              </Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>
                {activeSubs.length} active ·{" "}
                {hideBalances
                  ? "₹ ••••"
                  : `${formatCurrencyFromPaise(Math.round(monthlySubsPaise), { showDecimals: false })}/mo`}
              </Text>
            </View>
          </View>
          <ChevronRight size={16} color={theme.textFaint} />
        </TouchableOpacity>

        {/* 3. Recent Activity */}
        <View>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10, paddingHorizontal: 2 }}>
            <Text style={{ fontSize: 12, fontWeight: "900", color: theme.text, textTransform: "uppercase", letterSpacing: 0.5 }}>
              Recent Activity
            </Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/transactions")}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme.textMuted }}>
                See All →
              </Text>
            </TouchableOpacity>
          </View>

          {recentTransactions.length === 0 ? (
            <TouchableOpacity
              onPress={() => setQuickModalType("expense")}
              activeOpacity={0.8}
              style={{
                backgroundColor: theme.card,
                borderRadius: 22,
                alignItems: "center",
                paddingVertical: 28,
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              <Receipt size={22} color={theme.textFaint} />
              <Caption className="text-center mt-2">Tap + below to log your first expense</Caption>
            </TouchableOpacity>
          ) : (
            recentTransactions.map((tx) => {
              const isIncome = tx.type === "income";
              const isTransfer = tx.type === "transfer";
              return (
                <TouchableOpacity
                  key={tx.id}
                  activeOpacity={0.8}
                  onPress={() => router.push("/(tabs)/transactions")}
                  style={{
                    backgroundColor: theme.card,
                    borderRadius: 18,
                    padding: 13,
                    marginBottom: 8,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderWidth: 1,
                    borderColor: theme.border,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 11, flex: 1 }}>
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 12,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: isIncome
                          ? theme.incomeBg
                          : isTransfer
                          ? theme.transferBg
                          : theme.expenseBg,
                      }}
                    >
                      {isIncome ? (
                        <ArrowDownLeft size={16} color={theme.income} strokeWidth={2.4} />
                      ) : isTransfer ? (
                        <ArrowLeftRight size={16} color={theme.transfer} strokeWidth={2.4} />
                      ) : (
                        <ArrowUpRight size={16} color={theme.expense} strokeWidth={2.4} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: theme.text }} numberOfLines={1}>
                        {tx.description}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 1 }}>
                        {tx.account?.name || "Method"} •{" "}
                        {new Date(tx.transaction_date).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </Text>
                    </View>
                  </View>

                  <FinancialAmount
                    amountPaise={tx.amount_paise}
                    type={isIncome ? "income" : isTransfer ? "neutral" : "expense"}
                    prefix={isIncome ? "+" : isTransfer ? "" : "-"}
                    className="text-xs font-black"
                  />
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Instant Quick Log Bottom Sheet (Thumb Numpad) */}
      <QuickLogModal
        visible={quickModalType !== null}
        initialType={quickModalType ?? "expense"}
        onClose={() => setQuickModalType(null)}
        onSaved={(summary) => showToast(`Saved: ${summary}`)}
      />

      {/* Early Payment Methods Setup (shown when user has no methods configured) */}
      <PaymentMethodsSetupModal
        visible={isHydrated && accounts.length === 0 && !setupDismissed}
        onClose={() => setSetupDismissed(true)}
      />

      {/* Lightweight Toast Pill */}
      {toastMessage && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: 105,
            alignSelf: "center",
            backgroundColor: theme.navBg,
            borderWidth: 1,
            borderColor: theme.navBorder,
            paddingHorizontal: 18,
            paddingVertical: 10,
            borderRadius: 999,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.2,
            shadowRadius: 8,
            elevation: 6,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "800", color: theme.accent }}>
            ✓ {toastMessage}
          </Text>
        </View>
      )}
    </View>
    </SwipeTabView>
  );
}
