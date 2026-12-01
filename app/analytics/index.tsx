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
  ArrowLeft,
  PieChart,
  Globe,
  Smartphone,
  TrendingDown,
  Calendar,
  Sparkles,
  Zap,
  CreditCard,
  Building2,
  Coins,
} from "lucide-react-native";
import { Caption, FinancialAmount } from "@/components/ui/typography";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useAppTheme } from "@/lib/theme";
import { formatCurrencyFromPaise } from "@/lib/utils";

export default function AnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const [activeTab, setActiveTab] = useState<"platforms" | "upi" | "categories">("platforms");

  const transactions = useFinanceStore((s) => s.transactions);
  const categories = useFinanceStore((s) => s.categories);

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  // Monthly expense transactions
  const monthlyExpenses = transactions.filter((t) => {
    const d = new Date(t.transaction_date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear && t.type === "expense";
  });

  const totalMonthlySpendPaise = monthlyExpenses.reduce((sum, t) => sum + t.amount_paise, 0);

  // 1. Platform Analytics
  const platformSpendMap: Record<string, { totalPaise: number; count: number }> = {};
  monthlyExpenses.forEach((t) => {
    const plat = t.platform || "In-Store / Direct";
    if (!platformSpendMap[plat]) {
      platformSpendMap[plat] = { totalPaise: 0, count: 0 };
    }
    platformSpendMap[plat].totalPaise += t.amount_paise;
    platformSpendMap[plat].count += 1;
  });

  const platformAnalytics = Object.entries(platformSpendMap)
    .map(([platform, data]) => ({
      platform,
      totalPaise: data.totalPaise,
      count: data.count,
      percent: totalMonthlySpendPaise > 0 ? Math.round((data.totalPaise / totalMonthlySpendPaise) * 100) : 0,
    }))
    .sort((a, b) => b.totalPaise - a.totalPaise);

  // 2. UPI App & Payment Mode Analytics
  const upiSpendMap: Record<string, { totalPaise: number; count: number }> = {};
  monthlyExpenses.forEach((t) => {
    const mode = t.upi_app
      ? t.upi_app === "gpay"
        ? "Google Pay"
        : t.upi_app === "phonepe"
        ? "PhonePe"
        : t.upi_app === "paytm"
        ? "Paytm"
        : t.upi_app === "cred"
        ? "CRED UPI"
        : t.upi_app.toUpperCase()
      : t.payment_mode
      ? t.payment_mode.toUpperCase()
      : "Cash / Other";

    if (!upiSpendMap[mode]) {
      upiSpendMap[mode] = { totalPaise: 0, count: 0 };
    }
    upiSpendMap[mode].totalPaise += t.amount_paise;
    upiSpendMap[mode].count += 1;
  });

  const upiAnalytics = Object.entries(upiSpendMap)
    .map(([mode, data]) => ({
      mode,
      totalPaise: data.totalPaise,
      count: data.count,
      percent: totalMonthlySpendPaise > 0 ? Math.round((data.totalPaise / totalMonthlySpendPaise) * 100) : 0,
    }))
    .sort((a, b) => b.totalPaise - a.totalPaise);

  // 3. Category Analytics
  const categoryAnalytics = categories
    .filter((c) => c.type === "expense")
    .map((cat) => {
      const catSpent = monthlyExpenses
        .filter((t) => t.category_id === cat.id)
        .reduce((sum, t) => sum + t.amount_paise, 0);
      return {
        ...cat,
        spentPaise: catSpent,
        percent: totalMonthlySpendPaise > 0 ? Math.round((catSpent / totalMonthlySpendPaise) * 100) : 0,
      };
    })
    .filter((c) => c.spentPaise > 0)
    .sort((a, b) => b.spentPaise - a.spentPaise);

  // Velocity Metrics
  const avgSpendPerTx =
    monthlyExpenses.length > 0 ? Math.round(totalMonthlySpendPaise / monthlyExpenses.length) : 0;

  const largestTx = monthlyExpenses.reduce(
    (max, t) => (t.amount_paise > (max?.amount_paise || 0) ? t : max),
    null as typeof monthlyExpenses[0] | null
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* Top Header - Guaranteed Notch Clearance */}
      <View
        style={{
          paddingTop: Math.max(insets.top, Platform.OS === "android" ? 44 : 20),
          paddingHorizontal: 20,
          paddingBottom: 10,
          backgroundColor: theme.bg,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <TouchableOpacity
            onPress={() => router.back()}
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
            <ArrowLeft size={18} color={theme.text} />
          </TouchableOpacity>
          <View>
            <Caption>SPEND INTELLIGENCE</Caption>
            <Text style={{ fontSize: 20, fontWeight: "900", color: theme.text }}>
              Analytics & Insights
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Warm Golden Summary Banner */}
        <View
          style={{
            backgroundColor: "#F6CB68",
            borderRadius: 28,
            padding: 20,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: "#E8BC52",
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: "800", color: "#121214", opacity: 0.7, textTransform: "uppercase" }}>
            Total Outflow Tracked
          </Text>
          <Text style={{ fontSize: 26, fontWeight: "900", color: "#121214", marginTop: 2, marginBottom: 12 }}>
            {formatCurrencyFromPaise(totalMonthlySpendPaise)}
          </Text>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <View
              style={{
                flex: 1,
                backgroundColor: "#FFFFFF",
                borderRadius: 16,
                paddingVertical: 8,
                paddingHorizontal: 10,
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "700", color: "#71717A" }}>Total Orders</Text>
              <Text style={{ fontSize: 14, fontWeight: "900", color: "#121214", marginTop: 1 }}>
                {monthlyExpenses.length} Txns
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: "#FFFFFF",
                borderRadius: 16,
                paddingVertical: 8,
                paddingHorizontal: 10,
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "700", color: "#71717A" }}>Avg Ticket</Text>
              <Text style={{ fontSize: 14, fontWeight: "900", color: "#121214", marginTop: 1 }}>
                {formatCurrencyFromPaise(avgSpendPerTx, { showDecimals: false })}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: "#FFFFFF",
                borderRadius: 16,
                paddingVertical: 8,
                paddingHorizontal: 10,
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "700", color: "#71717A" }}>Top Order</Text>
              <Text style={{ fontSize: 14, fontWeight: "900", color: "#EF4444", marginTop: 1 }}>
                {largestTx ? formatCurrencyFromPaise(largestTx.amount_paise, { showDecimals: false }) : "₹0"}
              </Text>
            </View>
          </View>
        </View>

        {/* Analytics Mode Tabs */}
        <View style={{ flexDirection: "row", padding: 4, backgroundColor: theme.cardAlt, borderRadius: 9999, marginBottom: 16 }}>
          <TouchableOpacity
            onPress={() => setActiveTab("platforms")}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 9999,
              alignItems: "center",
              backgroundColor: activeTab === "platforms" ? theme.accent : "transparent",
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: "800", color: activeTab === "platforms" ? theme.accentText : theme.textMuted }}>
              Methods ({platformAnalytics.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab("upi")}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 9999,
              alignItems: "center",
              backgroundColor: activeTab === "upi" ? theme.accent : "transparent",
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: "800", color: activeTab === "upi" ? theme.accentText : theme.textMuted }}>
              Payment Mode
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab("categories")}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 9999,
              alignItems: "center",
              backgroundColor: activeTab === "categories" ? theme.accent : "transparent",
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "800",
                color: activeTab === "categories" ? theme.accentText : theme.textMuted,
              }}
            >
              Categories
            </Text>
          </TouchableOpacity>
        </View>

        {/* 1. Platforms Analytics View */}
        {activeTab === "platforms" && (
          <View style={{ backgroundColor: theme.card, borderRadius: 26, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: theme.border }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <Globe size={16} color={theme.text} />
              <Text style={{ fontSize: 12, fontWeight: "900", color: theme.text, textTransform: "uppercase", letterSpacing: 0.6 }}>
                Spending by Merchant & App
              </Text>
            </View>

            {platformAnalytics.map((item, idx) => (
              <View key={item.platform} style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 12, fontWeight: "900", color: theme.textMuted }}>#{idx + 1}</Text>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: theme.text }}>{item.platform}</Text>
                    <View style={{ backgroundColor: theme.cardAlt, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, borderWidth: 1, borderColor: theme.border }}>
                      <Text style={{ fontSize: 10, fontWeight: "700", color: theme.textMuted }}>{item.count} txns</Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: "900", color: theme.text }}>
                    {formatCurrencyFromPaise(item.totalPaise)} ({item.percent}%)
                  </Text>
                </View>
                <View style={{ width: "100%", backgroundColor: theme.cardAlt, borderRadius: 999, height: 8, overflow: "hidden" }}>
                  <View
                    style={{ height: 8, borderRadius: 999, backgroundColor: theme.accent, width: `${item.percent}%` }}
                  />
                </View>
              </View>
            ))}
          </View>
        )}

        {/* 2. UPI & Payment Mode Analytics View */}
        {activeTab === "upi" && (
          <View style={{ backgroundColor: theme.card, borderRadius: 26, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: theme.border }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <Smartphone size={16} color={theme.text} />
              <Text style={{ fontSize: 12, fontWeight: "900", color: theme.text, textTransform: "uppercase", letterSpacing: 0.6 }}>
                Payment Mode Breakdown
              </Text>
            </View>

            {upiAnalytics.map((item) => (
              <View key={item.mode} style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: theme.text }}>{item.mode}</Text>
                    <Text style={{ fontSize: 12, color: theme.textMuted }}>({item.count} txns)</Text>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: "900", color: theme.text }}>
                    {formatCurrencyFromPaise(item.totalPaise)} ({item.percent}%)
                  </Text>
                </View>
                <View style={{ width: "100%", backgroundColor: theme.cardAlt, borderRadius: 999, height: 8, overflow: "hidden" }}>
                  <View
                    style={{ height: 8, borderRadius: 999, backgroundColor: theme.accent, width: `${item.percent}%` }}
                  />
                </View>
              </View>
            ))}
          </View>
        )}

        {/* 3. Category Analytics View */}
        {activeTab === "categories" && (
          <View style={{ backgroundColor: theme.card, borderRadius: 26, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: theme.border }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <PieChart size={16} color={theme.text} />
              <Text style={{ fontSize: 12, fontWeight: "900", color: theme.text, textTransform: "uppercase", letterSpacing: 0.6 }}>
                Category Expense Share
              </Text>
            </View>

            {categoryAnalytics.map((cat) => (
              <View key={cat.id} style={{ marginBottom: 14 }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <View
                      style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: cat.color || theme.accent }}
                    />
                    <Text style={{ fontSize: 12, fontWeight: "700", color: theme.text }}>{cat.name}</Text>
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: "900", color: theme.text }}>
                    {formatCurrencyFromPaise(cat.spentPaise)} ({cat.percent}%)
                  </Text>
                </View>
                <View style={{ width: "100%", backgroundColor: theme.cardAlt, borderRadius: 999, height: 8, overflow: "hidden" }}>
                  <View
                    style={{
                      height: 8,
                      borderRadius: 999,
                      width: `${cat.percent}%`,
                      backgroundColor: cat.color || theme.accent,
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

