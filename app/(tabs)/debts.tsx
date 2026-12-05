import React, { useState } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  Plus,
  X,
  ArrowLeft,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  Trash2,
  Clock,
  TrendingDown,
  TrendingUp,
  HandCoins,
  Edit3,
} from "lucide-react-native";
import { Caption } from "@/components/ui/typography";
import { Input } from "@/components/ui/input";
import { SwipeableRow } from "@/components/ui/swipeable-row";
import { SwipeTabView } from "@/components/SwipeTabView";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useAppTheme } from "@/lib/theme";
import { accountTypeToPaymentMode, formatCurrencyFromPaise, rupeesToPaise } from "@/lib/utils";
import { Debt, DebtDirection } from "@/types";

export default function DebtsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const [tab, setTab] = useState<"all" | "given" | "taken">("all");
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [addMoreDebt, setAddMoreDebt] = useState<Debt | null>(null);
  const [settleModalVisible, setSettleModalVisible] = useState<string | null>(null);
  const [settleAmountStr, setSettleAmountStr] = useState("");

  // Add form
  const [direction, setDirection] = useState<DebtDirection>("given");
  const [personName, setPersonName] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [settleAccountId, setSettleAccountId] = useState<string>("");

  const debts = useFinanceStore((s) => s.debts);
  const accounts = useFinanceStore((s) => s.accounts);
  const addDebt = useFinanceStore((s) => s.addDebt);
  const updateDebt = useFinanceStore((s) => s.updateDebt);
  const settleDebt = useFinanceStore((s) => s.settleDebt);
  const deleteDebt = useFinanceStore((s) => s.deleteDebt);
  const addTransaction = useFinanceStore((s) => s.addTransaction);

  const filtered = debts.filter((d) => {
    if (tab === "all") return true;
    return d.direction === tab;
  });

  const pendingOnly = debts.filter((d) => d.status !== "settled");
  const givenTotal = pendingOnly
    .filter((d) => d.direction === "given")
    .reduce((s, d) => s + (d.amount_paise - d.settled_paise), 0);
  const takenTotal = pendingOnly
    .filter((d) => d.direction === "taken")
    .reduce((s, d) => s + (d.amount_paise - d.settled_paise), 0);

  const resetForm = () => {
    setEditingDebt(null);
    setAddMoreDebt(null);
    setPersonName("");
    setAmountStr("");
    setDueDate("");
    setNotes("");
    setDirection("given");
    setSelectedAccountId(accounts[0]?.id || "");
  };

  const openAdd = () => {
    resetForm();
    setAddModalVisible(true);
  };

  const openAddMore = (debt: Debt) => {
    setEditingDebt(null);
    setAddMoreDebt(debt);
    setPersonName(debt.person_name);
    setAmountStr("");
    setDirection(debt.direction);
    setDueDate(debt.due_date ?? "");
    setNotes("");
    setSelectedAccountId(debt.account_id ?? accounts[0]?.id ?? "");
    setAddModalVisible(true);
  };

  const openEdit = (debt: Debt) => {
    setAddMoreDebt(null);
    setEditingDebt(debt);
    setPersonName(debt.person_name);
    setAmountStr(String(debt.amount_paise / 100));
    setDirection(debt.direction);
    setDueDate(debt.due_date ?? "");
    setNotes(debt.notes ?? "");
    setSelectedAccountId(debt.account_id ?? accounts[0]?.id ?? "");
    setAddModalVisible(true);
  };

  const handleAdd = () => {
    if (!personName.trim()) {
      Alert.alert("Required", "Please enter a person's name.");
      return;
    }
    const paise = rupeesToPaise(parseFloat(amountStr) || 0);
    if (paise <= 0) {
      Alert.alert("Required", "Please enter an amount greater than 0.");
      return;
    }
    if (addMoreDebt) {
      const nextTotal = addMoreDebt.amount_paise + paise;
      const nextStatus = addMoreDebt.settled_paise > 0 ? "partially_settled" : "pending";
      const newNote = notes.trim();
      const combinedNotes = newNote
        ? addMoreDebt.notes?.trim()
          ? `${addMoreDebt.notes.trim()} • ${newNote}`
          : newNote
        : addMoreDebt.notes;
      updateDebt(addMoreDebt.id, {
        amount_paise: nextTotal,
        status: nextStatus,
        notes: combinedNotes || undefined,
        account_id: selectedAccountId || addMoreDebt.account_id,
      });

      if (selectedAccountId) {
        const isLending = addMoreDebt.direction === "given";
        const chosenMethod = accounts.find((a) => a.id === selectedAccountId);
        addTransaction({
          user_id: "local-user",
          account_id: selectedAccountId,
          category_id: null,
          destination_account_id: null,
          amount_paise: paise,
          type: isLending ? "expense" : "income",
          description: isLending
            ? `Added to loan for ${addMoreDebt.person_name}`
            : `Borrowed more from ${addMoreDebt.person_name}`,
          notes: notes.trim() || undefined,
          platform: "Debts",
          payment_mode: accountTypeToPaymentMode(chosenMethod?.type),
          transaction_date: new Date().toISOString(),
        });
      }
    } else if (editingDebt) {
      updateDebt(editingDebt.id, {
        person_name: personName.trim(),
        amount_paise: paise,
        direction,
        due_date: dueDate.trim() || undefined,
        notes: notes.trim() || undefined,
        account_id: selectedAccountId || undefined,
      });
    } else {
      addDebt({
        user_id: "local-user",
        direction,
        person_name: personName.trim(),
        amount_paise: paise,
        settled_paise: 0,
        due_date: dueDate.trim() || undefined,
        notes: notes.trim() || undefined,
        account_id: selectedAccountId || undefined,
        status: "pending",
      });

      // Automatically create corresponding transaction if a payment method was chosen
      if (selectedAccountId) {
        const isLending = direction === "given";
        const chosenMethod = accounts.find((a) => a.id === selectedAccountId);
        addTransaction({
          user_id: "local-user",
          account_id: selectedAccountId,
          category_id: null,
          destination_account_id: null,
          amount_paise: paise,
          type: isLending ? "expense" : "income",
          description: isLending
            ? `Loan to ${personName.trim()}`
            : `Borrowed from ${personName.trim()}`,
          notes: notes.trim() || undefined,
          platform: "Debts",
          payment_mode: accountTypeToPaymentMode(chosenMethod?.type),
          transaction_date: new Date().toISOString(),
        });
      }
    }
    resetForm();
    setAddModalVisible(false);
  };

  const handleSettle = (id: string) => {
    const paise = rupeesToPaise(parseFloat(settleAmountStr) || 0);
    if (paise <= 0) {
      Alert.alert("Required", "Enter an amount to settle.");
      return;
    }
    const targetDebt = debts.find((d) => d.id === id);
    if (!targetDebt) return;

    settleDebt(id, paise);

    // If a payment method was chosen for settlement, record the transaction!
    if (settleAccountId) {
      const isLendingResolved = targetDebt.direction === "given";
      const chosenMethod = accounts.find((a) => a.id === settleAccountId);
      // If you lent money, resolving it means you RECEIVE money back (income)!
      // If you borrowed money, resolving it means you PAY money back (expense)!
      addTransaction({
        user_id: "local-user",
        account_id: settleAccountId,
        category_id: null,
        destination_account_id: null,
        amount_paise: paise,
        type: isLendingResolved ? "income" : "expense",
        description: isLendingResolved
          ? `Loan repayment from ${targetDebt.person_name}`
          : `Loan repayment to ${targetDebt.person_name}`,
        notes: `Debt settlement record`,
        platform: "Debts",
        payment_mode: accountTypeToPaymentMode(chosenMethod?.type),
        transaction_date: new Date().toISOString(),
      });
    }

    setSettleAmountStr("");
    setSettleModalVisible(null);
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert("Remove Debt", `Remove debt entry for "${name}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => deleteDebt(id) },
    ]);
  };

  const statusColor = (status: string) => {
    if (status === "settled") return "#10B981";
    if (status === "partially_settled") return "#F59E0B";
    return "#EF4444";
  };

  const statusLabel = (status: string) => {
    if (status === "settled") return "Settled";
    if (status === "partially_settled") return "Partial";
    return "Pending";
  };

  return (
    <SwipeTabView tabIndex={1}>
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
          <Caption>LENDING & BORROWING</Caption>
          <Text style={{ fontSize: 20, fontWeight: "900", color: theme.text }}>
            Debts
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => { resetForm(); setAddModalVisible(true); }}
          style={{
            width: 36,
            height: 36,
            backgroundColor: "#FFC83B",
            borderRadius: 18,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: "#E8BC52",
          }}
        >
          <Plus size={18} color="#121214" strokeWidth={2.6} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Summary Cards */}
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 16 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: theme.incomeBg,
              borderRadius: 20,
              padding: 16,
              borderWidth: 1,
              borderColor: theme.isDark ? "#134E3A" : "#6EE7B7",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
              <TrendingUp size={14} color={theme.income} />
              <Text style={{ fontSize: 10, fontWeight: "800", color: theme.income, textTransform: "uppercase" }}>
                You Lent
              </Text>
            </View>
            <Text style={{ fontSize: 18, fontWeight: "900", color: theme.income }}>
              {formatCurrencyFromPaise(givenTotal)}
            </Text>
            <Text style={{ fontSize: 10, color: theme.income, opacity: 0.75, fontWeight: "600", marginTop: 2 }}>
              Outstanding receivable
            </Text>
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: theme.expenseBg,
              borderRadius: 20,
              padding: 16,
              borderWidth: 1,
              borderColor: theme.isDark ? "#5B212D" : "#FCA5A5",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 }}>
              <TrendingDown size={14} color={theme.expense} />
              <Text style={{ fontSize: 10, fontWeight: "800", color: theme.expense, textTransform: "uppercase" }}>
                You Owe
              </Text>
            </View>
            <Text style={{ fontSize: 18, fontWeight: "900", color: theme.expense }}>
              {formatCurrencyFromPaise(takenTotal)}
            </Text>
            <Text style={{ fontSize: 10, color: theme.expense, opacity: 0.75, fontWeight: "600", marginTop: 2 }}>
              Outstanding payable
            </Text>
          </View>
        </View>

        {/* Net Position */}
        {(givenTotal > 0 || takenTotal > 0) && (
          <View
            style={{
              backgroundColor: theme.card,
              borderRadius: 20,
              padding: 14,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: theme.border,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <HandCoins size={18} color="#B45309" />
              <Text style={{ fontSize: 13, fontWeight: "700", color: theme.text }}>
                Net Position
              </Text>
            </View>
            <Text
              style={{
                fontSize: 15,
                fontWeight: "900",
                color: givenTotal >= takenTotal ? theme.income : theme.expense,
              }}
            >
              {givenTotal >= takenTotal ? "+" : "-"}
              {formatCurrencyFromPaise(Math.abs(givenTotal - takenTotal))}
            </Text>
          </View>
        )}

        {/* Filter Tabs */}
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
          {(["all", "given", "taken"] as const).map((t) => {
            const labels = { all: "All", given: "I Lent", taken: "I Borrowed" };
            const isActive = tab === t;
            return (
              <TouchableOpacity
                key={t}
                onPress={() => setTab(t)}
                style={{
                  paddingVertical: 7,
                  paddingHorizontal: 14,
                  borderRadius: 999,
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
                  {labels[t]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Debt List */}
        {filtered.length > 0 && (
          <Text style={{ fontSize: 10, fontWeight: "700", color: theme.textFaint, textAlign: "center", marginBottom: 8 }}>
            Tip: Swipe right to settle · Swipe left to delete
          </Text>
        )}
        {filtered.length === 0 ? (
          <View
            style={{
              backgroundColor: theme.card,
              borderRadius: 24,
              padding: 48,
              alignItems: "center",
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <HandCoins size={28} color={theme.textFaint} />
            <Text style={{ fontSize: 14, fontWeight: "700", color: theme.textMuted, marginTop: 12 }}>
              No debts recorded
            </Text>
            <Text style={{ fontSize: 12, color: theme.textFaint, marginTop: 4 }}>
              Tap + to add a debt given or taken
            </Text>
          </View>
        ) : (
          filtered.map((debt) => {
            const outstanding = debt.amount_paise - debt.settled_paise;
            const isGiven = debt.direction === "given";
            const isSettled = debt.status === "settled";
            const pct =
              debt.amount_paise > 0
                ? Math.round((debt.settled_paise / debt.amount_paise) * 100)
                : 0;

            return (
              <SwipeableRow
                key={debt.id}
                leftAction={
                  !isSettled
                    ? {
                        label: "Settle Full",
                        color: "#10B981",
                        textColor: "#FFFFFF",
                        icon: <CheckCircle2 size={16} color="#FFFFFF" />,
                        onPress: () => {
                          setSettleAmountStr(String(outstanding / 100));
                          setSettleAccountId(debt.account_id || (accounts[0]?.id ?? ""));
                          setSettleModalVisible(debt.id);
                        },
                      }
                    : undefined
                }
                rightAction={{
                  label: "Delete",
                  color: "#EF4444",
                  textColor: "#FFFFFF",
                  icon: <Trash2 size={16} color="#FFFFFF" />,
                  onPress: () => handleDelete(debt.id, debt.person_name),
                }}
              >
                <View
                  style={{
                    backgroundColor: theme.card,
                    borderRadius: 24,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: isSettled ? theme.income : theme.border,
                    opacity: isSettled ? 0.75 : 1,
                  }}
                >
                {/* Top row */}
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 14,
                        backgroundColor: isGiven ? theme.incomeBg : theme.expenseBg,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {isGiven
                        ? <ArrowUpRight size={18} color={theme.income} />
                        : <ArrowDownLeft size={18} color={theme.expense} />
                      }
                    </View>
                    <View>
                      <Text style={{ fontSize: 14, fontWeight: "800", color: theme.text }}>
                        {debt.person_name}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 1 }}>
                        {isGiven ? "You lent" : "You borrowed"} · {formatCurrencyFromPaise(debt.amount_paise)}
                      </Text>
                    </View>
                  </View>

                  {/* Status badge */}
                  <View
                    style={{
                      backgroundColor: statusColor(debt.status) + "20",
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 999,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: "800",
                        color: statusColor(debt.status),
                      }}
                    >
                      {statusLabel(debt.status)}
                    </Text>
                  </View>
                </View>

                {/* Progress bar */}
                {!isSettled && (
                  <View style={{ marginBottom: 10 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
                      <Text style={{ fontSize: 11, color: theme.textMuted, fontWeight: "600" }}>
                        {formatCurrencyFromPaise(debt.settled_paise)} settled
                      </Text>
                      <Text style={{ fontSize: 11, fontWeight: "800", color: theme.text }}>
                        {formatCurrencyFromPaise(outstanding)} left
                      </Text>
                    </View>
                    <View style={{ height: 5, backgroundColor: theme.cardAlt, borderRadius: 3, overflow: "hidden" }}>
                      <View
                        style={{
                          height: 5,
                          borderRadius: 3,
                          width: `${pct}%`,
                          backgroundColor: isGiven ? theme.income : "#F59E0B",
                        }}
                      />
                    </View>
                  </View>
                )}

                {/* Notes / due date */}
                {(debt.notes || debt.due_date) && (
                  <View style={{ flexDirection: "row", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
                    {debt.due_date && (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <Clock size={11} color={theme.textMuted} />
                        <Text style={{ fontSize: 11, color: theme.textMuted }}>Due {debt.due_date}</Text>
                      </View>
                    )}
                    {debt.notes && (
                      <Text style={{ fontSize: 11, color: theme.textMuted, fontStyle: "italic" }}>
                        "{debt.notes}"
                      </Text>
                    )}
                  </View>
                )}

                {/* Action buttons */}
                {!isSettled && (
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <TouchableOpacity
                      onPress={() => {
                        setSettleAmountStr("");
                        setSettleAccountId(debt.account_id || (accounts[0]?.id ?? ""));
                        setSettleModalVisible(debt.id);
                      }}
                      style={{
                        flex: 1,
                        backgroundColor: theme.isDark ? theme.cardAlt : "#121214",
                        borderWidth: 1,
                        borderColor: theme.border,
                        paddingVertical: 10,
                        borderRadius: 999,
                        alignItems: "center",
                        flexDirection: "row",
                        justifyContent: "center",
                        gap: 6,
                      }}
                    >
                      <CheckCircle2 size={14} color="#FFC83B" />
                      <Text style={{ fontSize: 12, fontWeight: "800", color: "#FFFFFF" }}>
                        Settle
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => openAddMore(debt)}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        backgroundColor: "#FFC83B",
                        borderRadius: 999,
                        alignItems: "center",
                        flexDirection: "row",
                        justifyContent: "center",
                        gap: 4,
                      }}
                    >
                      <Plus size={13} color="#121214" strokeWidth={2.6} />
                      <Text style={{ fontSize: 12, fontWeight: "800", color: "#121214" }}>
                        Add
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => openEdit(debt)}
                      style={{
                        width: 40,
                        height: 40,
                        backgroundColor: theme.cardAlt,
                        borderRadius: 999,
                        alignItems: "center",
                        justifyContent: "center",
                        borderWidth: 1,
                        borderColor: theme.border,
                      }}
                    >
                      <Edit3 size={15} color={theme.text} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleDelete(debt.id, debt.person_name)}
                      style={{
                        width: 40,
                        height: 40,
                        backgroundColor: theme.expenseBg,
                        borderRadius: 999,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Trash2 size={15} color={theme.expense} />
                    </TouchableOpacity>
                  </View>
                )}

                {isSettled && (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <CheckCircle2 size={14} color="#10B981" />
                    <Text style={{ fontSize: 12, fontWeight: "700", color: "#10B981" }}>
                      Fully Settled
                    </Text>
                    <TouchableOpacity
                      onPress={() => openAddMore(debt)}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        backgroundColor: "#FFC83B",
                        borderRadius: 999,
                        alignItems: "center",
                        flexDirection: "row",
                        justifyContent: "center",
                        gap: 4,
                      }}
                    >
                      <Plus size={13} color="#121214" strokeWidth={2.6} />
                      <Text style={{ fontSize: 12, fontWeight: "800", color: "#121214" }}>
                        Add
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => openEdit(debt)}
                      style={{ marginLeft: "auto", marginRight: 8, padding: 6 }}
                    >
                      <Edit3 size={14} color="#71717A" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDelete(debt.id, debt.person_name)}
                      style={{ padding: 6 }}
                    >
                      <Trash2 size={14} color="#A1A1AA" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
              </SwipeableRow>
            );
          })
        )}
      </ScrollView>

      {/* Add Debt Modal */}
      <Modal
        visible={addModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setAddModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}
        >
          <View
            style={{
              backgroundColor: theme.card,
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              padding: 24,
              paddingBottom: Platform.OS === "ios" ? 40 : 24,
              maxHeight: "88%",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <View>
                <Text style={{ fontSize: 18, fontWeight: "900", color: theme.text }}>
                  {addMoreDebt
                    ? `Add to ${addMoreDebt.person_name}`
                    : editingDebt
                    ? "Edit Debt Record"
                    : "Record a Debt"}
                </Text>
                <Caption>
                  {addMoreDebt
                    ? `Current: ${formatCurrencyFromPaise(addMoreDebt.amount_paise)}`
                    : editingDebt
                    ? "Update details, person or amount"
                    : "Money lent or borrowed"}
                </Caption>
              </View>
              <TouchableOpacity
                onPress={() => setAddModalVisible(false)}
                style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: theme.cardAlt, alignItems: "center", justifyContent: "center" }}
              >
                <X size={16} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets={true}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              {/* Quick "Add to Previous" chips when creating new debt */}
              {!editingDebt && !addMoreDebt && pendingOnly.filter((d) => d.direction === direction).length > 0 && (
                <View style={{ marginBottom: 14 }}>
                  <Text style={{ fontSize: 11, fontWeight: "800", color: theme.textMuted, textTransform: "uppercase", marginBottom: 6 }}>
                    Or Add to Existing
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {pendingOnly
                      .filter((d) => d.direction === direction)
                      .map((existing) => (
                        <TouchableOpacity
                          key={existing.id}
                          onPress={() => openAddMore(existing)}
                          style={{
                            paddingVertical: 7,
                            paddingHorizontal: 12,
                            borderRadius: 999,
                            marginRight: 8,
                            backgroundColor: "#FFF4D2",
                            borderWidth: 1,
                            borderColor: "#E8BC52",
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: "800", color: "#121214" }}>
                            + {existing.person_name} ({formatCurrencyFromPaise(existing.amount_paise - existing.settled_paise, { showDecimals: false })})
                          </Text>
                        </TouchableOpacity>
                      ))}
                  </ScrollView>
                </View>
              )}
              {/* Direction toggle */}
              <Text style={{ fontSize: 11, fontWeight: "800", color: theme.textMuted, textTransform: "uppercase", marginBottom: 8 }}>
                Type
              </Text>
              <View style={{ flexDirection: "row", gap: 10, marginBottom: 16 }}>
                {([
                  { id: "given", label: "I Lent Money", icon: <ArrowUpRight size={14} color={direction === "given" ? theme.income : theme.textMuted} /> },
                  { id: "taken", label: "I Borrowed", icon: <ArrowDownLeft size={14} color={direction === "taken" ? theme.expense : theme.textMuted} /> },
                ] as const).map((opt) => {
                  const isActive = direction === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      onPress={() => setDirection(opt.id)}
                      style={{
                        flex: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        paddingVertical: 12,
                        borderRadius: 16,
                        backgroundColor: isActive
                          ? opt.id === "given" ? theme.incomeBg : theme.expenseBg
                          : theme.cardAlt,
                        borderWidth: 1.5,
                        borderColor: isActive
                          ? opt.id === "given" ? theme.income : theme.expense
                          : theme.border,
                      }}
                    >
                      {opt.icon}
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "800",
                          color: isActive
                            ? opt.id === "given" ? theme.income : theme.expense
                            : theme.textMuted,
                        }}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Linked Account Selector (creates ledger transaction) */}
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 11, fontWeight: "800", color: theme.textMuted, textTransform: "uppercase", marginBottom: 8 }}>
                  {direction === "given" ? "Deduct From Account (Expense)" : "Credit To Account (Income)"}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <TouchableOpacity
                    onPress={() => setSelectedAccountId("")}
                    style={{
                      paddingVertical: 7,
                      paddingHorizontal: 14,
                      borderRadius: 999,
                      marginRight: 8,
                      backgroundColor: !selectedAccountId ? theme.primaryBtn : theme.cardAlt,
                      borderWidth: 1,
                      borderColor: !selectedAccountId ? theme.primaryBtn : theme.border,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "700", color: !selectedAccountId ? theme.primaryBtnText : theme.textMuted }}>
                      Don't record transaction
                    </Text>
                  </TouchableOpacity>
                  {accounts.map((acc) => {
                    const isSelected = selectedAccountId === acc.id;
                    return (
                      <TouchableOpacity
                        key={acc.id}
                        onPress={() => setSelectedAccountId(acc.id)}
                        style={{
                          paddingVertical: 7,
                          paddingHorizontal: 14,
                          borderRadius: 999,
                          marginRight: 8,
                          backgroundColor: isSelected ? "#FFC83B" : theme.cardAlt,
                          borderWidth: 1,
                          borderColor: isSelected ? "#E8BC52" : theme.border,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "700", color: isSelected ? "#121214" : theme.textMuted }}>
                          {acc.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <Input
                label="Person's Name"
                placeholder="e.g. Rahul, Sister, Office friend"
                value={personName}
                onChangeText={setPersonName}
              />
              <Input
                label="Amount (₹)"
                placeholder="0"
                keyboardType="numeric"
                value={amountStr}
                onChangeText={setAmountStr}
              />
              <Input
                label="Due Date (optional)"
                placeholder="e.g. Dec 2026"
                value={dueDate}
                onChangeText={setDueDate}
              />
              <Input
                label="Notes (optional)"
                placeholder="e.g. For trip expenses"
                value={notes}
                onChangeText={setNotes}
                containerClassName="mb-6"
              />

              <TouchableOpacity
                onPress={handleAdd}
                style={{
                  backgroundColor: theme.primaryBtn,
                  paddingVertical: 14,
                  borderRadius: 999,
                  alignItems: "center",
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: "800", color: theme.primaryBtnText }}>
                  {addMoreDebt ? "Add to Debt" : editingDebt ? "Update Record" : "Save Debt"}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Settle Modal */}
      <Modal
        visible={settleModalVisible !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSettleModalVisible(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}
        >
          <View
            style={{
              backgroundColor: theme.card,
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              padding: 24,
              paddingBottom: Platform.OS === "ios" ? 40 : 24,
              maxHeight: "80%",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <View>
                <Text style={{ fontSize: 18, fontWeight: "900", color: theme.text }}>
                  Settle Debt
                </Text>
                <Caption>Resolve & record repayment</Caption>
              </View>
              <TouchableOpacity
                onPress={() => setSettleModalVisible(null)}
                style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: theme.cardAlt, alignItems: "center", justifyContent: "center" }}
              >
                <X size={16} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets={true}
              showsVerticalScrollIndicator={false}
            >
              {settleModalVisible && (() => {
                const debt = debts.find((d) => d.id === settleModalVisible);
                if (!debt) return null;
                const outstanding = debt.amount_paise - debt.settled_paise;
                const isLending = debt.direction === "given";
                return (
                  <View style={{ marginBottom: 16, padding: 14, backgroundColor: theme.cardAlt, borderRadius: 16, borderWidth: 1, borderColor: theme.border }}>
                    <Text style={{ fontSize: 11, fontWeight: "800", color: theme.textMuted, textTransform: "uppercase" }}>
                      {isLending ? "Money Lent To" : "Money Borrowed From"} {debt.person_name}
                    </Text>
                    <Text style={{ fontSize: 20, fontWeight: "900", color: theme.text, marginTop: 4 }}>
                      {formatCurrencyFromPaise(outstanding)} remaining
                    </Text>
                  </View>
                );
              })()}

              <Input
                label="Amount Settled (₹)"
                placeholder="0"
                keyboardType="numeric"
                value={settleAmountStr}
                onChangeText={setSettleAmountStr}
              />

              {/* Settlement Account Selector */}
              <View style={{ marginBottom: 20 }}>
                <Text style={{ fontSize: 11, fontWeight: "800", color: theme.textMuted, textTransform: "uppercase", marginBottom: 8 }}>
                  Settlement Account (Record Transaction)
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <TouchableOpacity
                    onPress={() => setSettleAccountId("")}
                    style={{
                      paddingVertical: 7,
                      paddingHorizontal: 14,
                      borderRadius: 999,
                      marginRight: 8,
                      backgroundColor: !settleAccountId ? theme.primaryBtn : theme.cardAlt,
                      borderWidth: 1,
                      borderColor: !settleAccountId ? theme.primaryBtn : theme.border,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "700", color: !settleAccountId ? theme.primaryBtnText : theme.textMuted }}>
                      Don't record transaction
                    </Text>
                  </TouchableOpacity>
                  {accounts.map((acc) => {
                    const isSelected = settleAccountId === acc.id;
                    return (
                      <TouchableOpacity
                        key={acc.id}
                        onPress={() => setSettleAccountId(acc.id)}
                        style={{
                          paddingVertical: 7,
                          paddingHorizontal: 14,
                          borderRadius: 999,
                          marginRight: 8,
                          backgroundColor: isSelected ? "#FFC83B" : theme.cardAlt,
                          borderWidth: 1,
                          borderColor: isSelected ? "#E8BC52" : theme.border,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "700", color: isSelected ? "#121214" : theme.textMuted }}>
                          {acc.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <TouchableOpacity
                onPress={() => settleModalVisible && handleSettle(settleModalVisible)}
                style={{
                  backgroundColor: theme.primaryBtn,
                  paddingVertical: 14,
                  borderRadius: 999,
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: "800", color: theme.primaryBtnText }}>
                  Confirm Settlement
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
    </SwipeTabView>
  );
}
