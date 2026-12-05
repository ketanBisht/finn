import React, { useState } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  Alert,
  Platform,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Plus,
  Trash2,
  Calendar,
  Edit3,
  X,
  Repeat,
} from "lucide-react-native";
import { Input } from "@/components/ui/input";
import { Caption, FinancialAmount } from "@/components/ui/typography";
import { SwipeableRow } from "@/components/ui/swipeable-row";
import { SwipeTabView } from "@/components/SwipeTabView";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useAppTheme } from "@/lib/theme";
import { rupeesToPaise } from "@/lib/utils";
import { Transaction } from "@/types";

export default function TransactionsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "expense" | "income" | "transfer">("all");
  const [selectedAccountFilter, setSelectedAccountFilter] = useState<string>("all");
  const [showAccountFilter, setShowAccountFilter] = useState(false);

  const transactions = useFinanceStore((s) => s.transactions);
  const accounts = useFinanceStore((s) => s.accounts);
  const addTransaction = useFinanceStore((s) => s.addTransaction);
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction);
  const updateTransaction = useFinanceStore((s) => s.updateTransaction);

  // Edit Modal State
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editDesc, setEditDesc] = useState("");
  const [editAmountStr, setEditAmountStr] = useState("");
  const [editPlatform, setEditPlatform] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const openEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setEditDesc(tx.description);
    setEditAmountStr(String(tx.amount_paise / 100));
    setEditPlatform(tx.platform ?? "");
    setEditNotes(tx.notes ?? "");
  };

  const handleSaveEdit = () => {
    if (!editingTx) return;
    const desc = editDesc.trim();
    const paise = rupeesToPaise(parseFloat(editAmountStr) || 0);
    if (!desc) {
      Alert.alert("Required", "Please enter a description.");
      return;
    }
    if (paise <= 0) {
      Alert.alert("Required", "Please enter a valid amount in ₹.");
      return;
    }
    updateTransaction(editingTx.id, {
      description: desc,
      amount_paise: paise,
      platform: editPlatform.trim() || undefined,
      notes: editNotes.trim() || undefined,
    });
    setEditingTx(null);
  };

  const filteredTransactions = transactions.filter((t) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      t.description.toLowerCase().includes(q) ||
      (t.platform && t.platform.toLowerCase().includes(q)) ||
      (t.notes && t.notes.toLowerCase().includes(q));
    const matchesType = typeFilter === "all" || t.type === typeFilter;
    const matchesAccount =
      selectedAccountFilter === "all" ||
      t.account_id === selectedAccountFilter ||
      t.destination_account_id === selectedAccountFilter;
    return matchesSearch && matchesType && matchesAccount;
  });

  const handleRepeat = (tx: Transaction) => {
    addTransaction({
      user_id: "local-user",
      account_id: tx.account_id,
      category_id: tx.category_id ?? null,
      destination_account_id: tx.destination_account_id ?? null,
      amount_paise: tx.amount_paise,
      type: tx.type,
      description: tx.description,
      notes: tx.notes,
      platform: tx.platform,
      payment_mode: tx.payment_mode || "upi",
      upi_app: tx.upi_app,
      transaction_date: new Date().toISOString(),
    });
    Alert.alert("Repeated", `Logged "${tx.description}" again for today.`);
  };

  const handleDelete = (id: string, desc: string) => {
    Alert.alert(
      "Delete Transaction",
      `Delete "${desc}"? The account balance will be adjusted.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => deleteTransaction(id) },
      ]
    );
  };

  return (
    <SwipeTabView tabIndex={2}>
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* Header */}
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
        <View>
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: theme.textMuted,
              textTransform: "uppercase",
              letterSpacing: 1,
            }}
          >
            ACTIVITY
          </Text>
          <Text style={{ fontSize: 20, fontWeight: "900", color: theme.text }}>
            Transactions
          </Text>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {accounts.length > 1 && (
            <TouchableOpacity
              onPress={() => setShowAccountFilter((v) => !v)}
              style={{
                paddingHorizontal: 12,
                height: 36,
                backgroundColor: showAccountFilter || selectedAccountFilter !== "all" ? "#121214" : "#FFFFFF",
                borderRadius: 18,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: showAccountFilter || selectedAccountFilter !== "all" ? "#121214" : "#EAEAE5",
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "800",
                  color: showAccountFilter || selectedAccountFilter !== "all" ? "#FFFFFF" : "#121214",
                }}
              >
                {selectedAccountFilter === "all"
                  ? "Account ▾"
                  : accounts.find((a) => a.id === selectedAccountFilter)?.name || "Account"}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={() => router.push("/calendar")}
            style={{
              width: 36,
              height: 36,
              backgroundColor: "#FFFFFF",
              borderRadius: 18,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: "#EAEAE5",
            }}
          >
            <Calendar size={17} color="#121214" strokeWidth={2.4} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View style={{ paddingHorizontal: 20, marginTop: 4 }}>
        <Input
          placeholder="Search description, merchant, notes..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          leftElement={<Search size={15} color="#A1A1AA" />}
          containerClassName="mb-3"
        />
      </View>

      {/* Type Filter Pills */}
      <View style={{ paddingHorizontal: 20, marginBottom: 10 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {(["all", "expense", "income", "transfer"] as const).map((id) => {
            const labels = { all: "All", expense: "Expenses", income: "Income", transfer: "Transfers" };
            const isActive = typeFilter === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => setTypeFilter(id)}
                style={{
                  paddingVertical: 7,
                  paddingHorizontal: 16,
                  borderRadius: 999,
                  marginRight: 8,
                  backgroundColor: isActive ? theme.accent : theme.card,
                  borderWidth: 1,
                  borderColor: isActive ? theme.accentBorder : theme.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: isActive ? "800" : "600",
                    color: isActive ? theme.accentText : theme.textMuted,
                  }}
                >
                  {labels[id]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Account Quick Filters (toggled via header chip) */}
      {accounts.length > 1 && showAccountFilter && (
        <View style={{ paddingHorizontal: 20, marginBottom: 8 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {["all", ...accounts.map((a) => a.id)].map((id) => {
              const isActive = selectedAccountFilter === id;
              const label = id === "all" ? "All Accounts" : accounts.find((a) => a.id === id)?.name ?? id;
              return (
                <TouchableOpacity
                  key={id}
                  onPress={() => setSelectedAccountFilter(id)}
                  style={{
                    paddingVertical: 5,
                    paddingHorizontal: 12,
                    borderRadius: 999,
                    marginRight: 6,
                    backgroundColor: isActive ? "#121214" : "#EAEAE5",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "700",
                      color: isActive ? "#FFFFFF" : "#71717A",
                    }}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Transaction Count */}
      {filteredTransactions.length > 0 && (
        <View style={{ paddingHorizontal: 20, marginBottom: 6 }}>
          <Text style={{ fontSize: 11, color: "#A1A1AA", fontWeight: "600" }}>
            {filteredTransactions.length} transaction{filteredTransactions.length !== 1 ? "s" : ""}
          </Text>
        </View>
      )}

      {/* Transaction List */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {filteredTransactions.length === 0 ? (
          <View
            style={{
              backgroundColor: theme.card,
              borderRadius: 24,
              padding: 48,
              alignItems: "center",
              borderWidth: 1,
              borderColor: theme.border,
              marginTop: 4,
            }}
          >
            <Search size={28} color={theme.textFaint} />
            <Text
              style={{
                fontSize: 14,
                fontWeight: "700",
                color: theme.textMuted,
                marginTop: 12,
              }}
            >
              {searchQuery ? "No matches found" : "No transactions yet"}
            </Text>
            <Text style={{ fontSize: 12, color: theme.textFaint, marginTop: 4, textAlign: "center" }}>
              {searchQuery
                ? "Try a different keyword or clear the filter"
                : "Tap + to record your first transaction"}
            </Text>
          </View>
        ) : (
          <>
            <Text style={{ fontSize: 10, fontWeight: "700", color: "#A1A1AA", textAlign: "center", marginBottom: 8 }}>
              Tip: Tap a row to edit · Swipe right to repeat · Swipe left to delete
            </Text>
            {filteredTransactions.map((tx) => {
              const isIncome = tx.type === "income";
              const isTransfer = tx.type === "transfer";

              return (
                <SwipeableRow
                  key={tx.id}
                  leftAction={{
                    label: "Repeat",
                    color: "#FFC83B",
                    textColor: "#121214",
                    icon: <Repeat size={16} color="#121214" />,
                    onPress: () => handleRepeat(tx),
                  }}
                  rightAction={{
                    label: "Delete",
                    color: "#EF4444",
                    textColor: "#FFFFFF",
                    icon: <Trash2 size={16} color="#FFFFFF" />,
                    onPress: () => handleDelete(tx.id, tx.description),
                  }}
                >
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => openEdit(tx)}
                    style={{
                      backgroundColor: theme.card,
                      borderRadius: 24,
                      padding: 14,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      borderWidth: 1,
                      borderColor: theme.border,
                    }}
                  >
                    {/* Left: icon + details */}
                    <View style={{ flexDirection: "row", alignItems: "center", flex: 1, gap: 12 }}>
                      <View
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 16,
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: isIncome ? theme.incomeBg : isTransfer ? theme.transferBg : theme.expenseBg,
                        }}
                      >
                        {isIncome ? (
                          <ArrowDownLeft size={18} color={theme.income} />
                        ) : isTransfer ? (
                          <ArrowLeftRight size={18} color={theme.transfer} />
                        ) : (
                          <ArrowUpRight size={18} color={theme.expense} />
                        )}
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text
                          style={{ fontSize: 13, fontWeight: "700", color: theme.text }}
                          numberOfLines={1}
                        >
                          {tx.description}
                        </Text>
                        <Text style={{ fontSize: 11, color: "#A1A1AA", marginTop: 2 }}>
                          {tx.account?.name ?? "Account"} ·{" "}
                          {new Date(tx.transaction_date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </Text>

                        {/* Platform & UPI badges */}
                        {(tx.platform || tx.upi_app || tx.payment_mode) && (
                          <View
                            style={{
                              flexDirection: "row",
                              gap: 6,
                              marginTop: 5,
                              flexWrap: "wrap",
                            }}
                          >
                            {tx.platform && (
                              <View
                                style={{
                                  backgroundColor: "#F7F7F5",
                                  paddingHorizontal: 8,
                                  paddingVertical: 2,
                                  borderRadius: 999,
                                  borderWidth: 1,
                                  borderColor: "#EAEAE5",
                                }}
                              >
                                <Text style={{ fontSize: 10, fontWeight: "700", color: "#52525B" }}>
                                  {tx.platform}
                                </Text>
                              </View>
                            )}
                            {tx.upi_app ? (
                              <View
                                style={{
                                  backgroundColor: "#FFF4D2",
                                  paddingHorizontal: 8,
                                  paddingVertical: 2,
                                  borderRadius: 999,
                                }}
                              >
                                <Text style={{ fontSize: 10, fontWeight: "800", color: "#B45309" }}>
                                  {tx.upi_app === "gpay"
                                    ? "GPay"
                                    : tx.upi_app === "phonepe"
                                    ? "PhonePe"
                                    : (tx.upi_app as string).toUpperCase()}
                                </Text>
                              </View>
                            ) : tx.payment_mode ? (
                              <View
                                style={{
                                  backgroundColor: "#F0EFEA",
                                  paddingHorizontal: 8,
                                  paddingVertical: 2,
                                  borderRadius: 999,
                                }}
                              >
                                <Text
                                  style={{
                                    fontSize: 10,
                                    fontWeight: "600",
                                    color: "#71717A",
                                    textTransform: "capitalize",
                                  }}
                                >
                                  {tx.payment_mode}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        )}

                        {tx.notes ? (
                          <Text
                            style={{
                              fontSize: 11,
                              color: "#A1A1AA",
                              fontStyle: "italic",
                              marginTop: 3,
                            }}
                            numberOfLines={1}
                          >
                            "{tx.notes}"
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    {/* Right: amount */}
                    <View style={{ alignItems: "flex-end", paddingLeft: 8 }}>
                      <FinancialAmount
                        amountPaise={tx.amount_paise}
                        type={isIncome ? "income" : isTransfer ? "neutral" : "expense"}
                        prefix={isIncome ? "+" : isTransfer ? "" : "-"}
                        className="text-sm font-black"
                      />
                      <Text style={{ fontSize: 10, fontWeight: "700", color: "#A1A1AA", marginTop: 4 }}>
                        Tap to edit
                      </Text>
                    </View>
                  </TouchableOpacity>
                </SwipeableRow>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* Edit Transaction Modal */}
      <Modal
        visible={editingTx !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setEditingTx(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}>
            <View
              style={{
                backgroundColor: theme.card,
                borderTopLeftRadius: 32,
                borderTopRightRadius: 32,
                padding: 24,
                paddingBottom: 36,
                maxHeight: "90%",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <View>
                  <Text style={{ fontSize: 18, fontWeight: "900", color: theme.text }}>
                    Edit Transaction
                  </Text>
                  <Caption>Update description, amount or notes</Caption>
                </View>
                <TouchableOpacity
                  onPress={() => setEditingTx(null)}
                  style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: theme.cardAlt, alignItems: "center", justifyContent: "center" }}
                >
                  <X size={16} color={theme.text} />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets={true}
              >
                <Input
                  label="Description"
                  placeholder="e.g. Swiggy Lunch, Uber ride"
                  value={editDesc}
                  onChangeText={setEditDesc}
                />

                <Input
                  label="Amount (₹)"
                  placeholder="0"
                  keyboardType="numeric"
                  value={editAmountStr}
                  onChangeText={setEditAmountStr}
                />

                <Input
                  label="Platform / Merchant (optional)"
                  placeholder="e.g. Swiggy, Amazon, Uber"
                  value={editPlatform}
                  onChangeText={setEditPlatform}
                />

                <Input
                  label="Notes (optional)"
                  placeholder="e.g. Team lunch"
                  value={editNotes}
                  onChangeText={setEditNotes}
                  containerClassName="mb-6"
                />

                <TouchableOpacity
                  onPress={handleSaveEdit}
                  style={{
                    backgroundColor: theme.primaryBtn,
                    paddingVertical: 14,
                    borderRadius: 999,
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "800", color: theme.primaryBtnText }}>
                    Update Transaction
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
    </SwipeTabView>
  );
}
