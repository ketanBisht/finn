import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Delete,
  FileText,
  SlidersHorizontal,
  X,
} from "lucide-react-native";
import { TransactionType } from "@/types";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useAppTheme } from "@/lib/theme";
import { accountTypeToPaymentMode, rupeesToPaise } from "@/lib/utils";

interface QuickLogModalProps {
  visible: boolean;
  initialType?: TransactionType;
  onClose: () => void;
  onSaved?: (summary: string) => void;
}

const NUMPAD_KEYS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  [".", "0", "back"],
];

export function QuickLogModal({
  visible,
  initialType = "expense",
  onClose,
  onSaved,
}: QuickLogModalProps) {
  const accounts = useFinanceStore((s) => s.accounts);
  const categories = useFinanceStore((s) => s.categories);
  const addTransaction = useFinanceStore((s) => s.addTransaction);
  const theme = useAppTheme();

  const [type, setType] = useState<TransactionType>(initialType);
  const [amountStr, setAmountStr] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [destinationAccountId, setDestinationAccountId] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [description, setDescription] = useState("");

  const filteredCategories = categories.filter((c) =>
    type === "income" ? c.type === "income" : c.type === "expense"
  );

  useEffect(() => {
    if (visible) {
      setType(initialType);
      setAmountStr("");
      setDescription("");
      setShowNoteInput(false);
      setSelectedAccountId(accounts[0]?.id || "");
      setDestinationAccountId(accounts[1]?.id || accounts[0]?.id || "");
      const matchingCats = categories.filter((c) =>
        initialType === "income" ? c.type === "income" : c.type === "expense"
      );
      setSelectedCategoryId(matchingCats[0]?.id || "");
    }
  }, [visible, initialType, accounts, categories]);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const matching = categories.filter((c) =>
      nextType === "income" ? c.type === "income" : c.type === "expense"
    );
    setSelectedCategoryId(matching[0]?.id || "");
  };

  const handleKeyPress = (key: string) => {
    if (key === "back") {
      setAmountStr((prev) => prev.slice(0, -1));
      return;
    }
    if (key === ".") {
      if (amountStr.includes(".")) return;
      setAmountStr((prev) => (prev === "" ? "0." : `${prev}.`));
      return;
    }
    // Limit to 2 decimal places
    const dotIdx = amountStr.indexOf(".");
    if (dotIdx !== -1 && amountStr.length - dotIdx > 2) return;
    if (amountStr.length >= 9) return;
    setAmountStr((prev) => (prev === "0" ? key : `${prev}${key}`));
  };

  const handleQuickAdd = (delta: number) => {
    const current = parseFloat(amountStr) || 0;
    const next = current + delta;
    setAmountStr(Number.isInteger(next) ? String(next) : next.toFixed(2));
  };

  const handleSave = () => {
    const amountPaise = rupeesToPaise(parseFloat(amountStr) || 0);
    if (amountPaise <= 0) {
      Alert.alert("Enter Amount", "Tap the numbers to enter an amount.");
      return;
    }
    if (!selectedAccountId) {
      Alert.alert("No Account", "Please add an account in Accounts tab first.");
      return;
    }
    if (type === "transfer" && selectedAccountId === destinationAccountId) {
      Alert.alert("Invalid Transfer", "Pick two different accounts.");
      return;
    }

    const catObj = filteredCategories.find((c) => c.id === selectedCategoryId);
    const selectedAcc = accounts.find((a) => a.id === selectedAccountId);
    const finalDesc =
      description.trim() ||
      (type === "transfer"
        ? "Method Transfer"
        : catObj?.name || (type === "income" ? "Income" : "Expense"));

    addTransaction({
      user_id: "local-user",
      account_id: selectedAccountId,
      category_id: type === "transfer" ? null : selectedCategoryId || null,
      destination_account_id:
        type === "transfer" ? destinationAccountId : null,
      amount_paise: amountPaise,
      type,
      description: finalDesc,
      payment_mode:
        type === "transfer"
          ? "other"
          : accountTypeToPaymentMode(selectedAcc?.type),
      transaction_date: new Date().toISOString(),
    });

    onClose();
    onSaved?.(`${finalDesc} · ₹${amountStr || "0"}`);
  };

  const openFullForm = () => {
    onClose();
    router.push(`/transaction/new?type=${type}`);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.overlay}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />

        <View style={[styles.sheet, { backgroundColor: theme.card }]}>
          {/* Header Row */}
          <View style={styles.headerRow}>
            {/* Compact Type Pills */}
            <View style={[styles.typeBar, { backgroundColor: theme.cardAlt }]}>
              {(
                [
                  { id: "expense", label: "Expense", Icon: ArrowUpRight },
                  { id: "income", label: "Income", Icon: ArrowDownLeft },
                  { id: "transfer", label: "Transfer", Icon: ArrowLeftRight },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = type === id;
                const activeBg = id === "income" ? "#FFC83B" : "#121214";
                const activeFg = id === "income" ? "#121214" : "#FFFFFF";
                return (
                  <TouchableOpacity
                    key={id}
                    onPress={() => handleTypeChange(id)}
                    style={[
                      styles.typePill,
                      active && { backgroundColor: activeBg },
                    ]}
                  >
                    <Icon
                      size={13}
                      color={active ? activeFg : "#71717A"}
                      strokeWidth={2.4}
                    />
                    <Text
                      style={[
                        styles.typePillText,
                        { color: active ? activeFg : "#71717A" },
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={16} color="#121214" />
            </TouchableOpacity>
          </View>

          {/* Amount Display + Quick Add Chips */}
          <View style={styles.amountBox}>
            <View style={styles.amountRow}>
              <Text style={[styles.rupeePrefix, { color: theme.textMuted }]}>₹</Text>
              <Text
                style={[
                  styles.amountValue,
                  { color: amountStr ? theme.text : theme.textFaint },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {amountStr || "0"}
              </Text>
            </View>

            <View style={styles.presetRow}>
              {[50, 100, 500, 1000].map((val) => (
                <TouchableOpacity
                  key={val}
                  onPress={() => handleQuickAdd(val)}
                  style={[styles.presetChip, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}
                >
                  <Text style={[styles.presetChipText, { color: theme.text }]}>+₹{val}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 1-Tap Category Strip */}
          {type !== "transfer" && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.strip}
              contentContainerStyle={styles.stripContent}
            >
              {filteredCategories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => setSelectedCategoryId(cat.id)}
                    style={[
                      styles.pill,
                      isSelected && styles.pillGold,
                    ]}
                  >
                    <View
                      style={[
                        styles.dot,
                        {
                          backgroundColor: isSelected
                            ? "#121214"
                            : cat.color || "#121214",
                        },
                      ]}
                    />
                    <Text style={styles.pillText}>{cat.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* 1-Tap User Payment Methods Strip */}
          {accounts.length === 0 ? (
            <TouchableOpacity
              onPress={() => {
                onClose();
                router.push("/accounts");
              }}
              style={[styles.pill, { alignSelf: "flex-start", marginBottom: 8, backgroundColor: "#FFF4D2", borderColor: "#E8BC52" }]}
            >
              <Text style={styles.pillText}>+ Add your payment methods first →</Text>
            </TouchableOpacity>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.strip}
              contentContainerStyle={styles.stripContent}
            >
              {accounts.map((acc) => {
                const isSelected = selectedAccountId === acc.id;
                return (
                  <TouchableOpacity
                    key={acc.id}
                    onPress={() => setSelectedAccountId(acc.id)}
                    style={[
                      styles.pill,
                      isSelected && styles.pillDark,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        isSelected && { color: "#FFFFFF" },
                      ]}
                    >
                      {type === "transfer" ? `From: ${acc.name}` : acc.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Destination Account Strip for Transfers */}
          {type === "transfer" && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.strip}
              contentContainerStyle={styles.stripContent}
            >
              {accounts.map((acc) => {
                const isSelected = destinationAccountId === acc.id;
                return (
                  <TouchableOpacity
                    key={acc.id}
                    onPress={() => setDestinationAccountId(acc.id)}
                    style={[
                      styles.pill,
                      isSelected && styles.pillGold,
                    ]}
                  >
                    <Text style={styles.pillText}>To: {acc.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Optional Note + Full Form Bar */}
          <View style={styles.metaRow}>
            <TouchableOpacity
              onPress={() => setShowNoteInput((v) => !v)}
              style={styles.metaBtn}
            >
              <FileText size={13} color="#52525B" />
              <Text style={styles.metaBtnText}>
                {showNoteInput ? "Hide Note" : "Add Note"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={openFullForm} style={styles.metaBtn}>
              <SlidersHorizontal size={13} color="#52525B" />
              <Text style={styles.metaBtnText}>More Options →</Text>
            </TouchableOpacity>
          </View>

          {showNoteInput && (
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Optional description (e.g. Chai, Uber, Grocery)"
              placeholderTextColor="#A1A1AA"
              style={styles.noteInput}
              returnKeyType="done"
            />
          )}

          {/* Built-in Thumb Numpad (Hidden when typing a text note) */}
          {!showNoteInput && (
            <View style={styles.numpad}>
              {NUMPAD_KEYS.map((row, rowIdx) => (
                <View key={rowIdx} style={styles.numpadRow}>
                  {row.map((key) => (
                    <TouchableOpacity
                      key={key}
                      onPress={() => handleKeyPress(key)}
                      activeOpacity={0.65}
                      style={[styles.numKey, { backgroundColor: theme.cardAlt }]}
                    >
                      {key === "back" ? (
                        <Delete size={20} color={theme.text} />
                      ) : (
                        <Text style={[styles.numKeyText, { color: theme.text }]}>{key}</Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
            </View>
          )}

          {/* Instant Save Button */}
          <TouchableOpacity
            onPress={handleSave}
            activeOpacity={0.85}
            style={[
              styles.saveBtn,
              {
                backgroundColor:
                  type === "income" || theme.isDark ? theme.accent : "#121214",
              },
            ]}
          >
            <Check
              size={18}
              color={type === "income" || theme.isDark ? "#121214" : "#FFFFFF"}
              strokeWidth={2.6}
            />
            <Text
              style={[
                styles.saveBtnText,
                { color: type === "income" || theme.isDark ? "#121214" : "#FFFFFF" },
              ]}
            >
              {type === "expense"
                ? "Save Expense"
                : type === "income"
                ? "Save Income"
                : "Save Transfer"}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0,0,0,0.48)",
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12,
  },
  typeBar: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#F2F1EC",
    borderRadius: 999,
    padding: 3,
  },
  typePill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 7,
    borderRadius: 999,
  },
  typePillText: {
    fontSize: 11,
    fontWeight: "800",
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F7F7F5",
    alignItems: "center",
    justifyContent: "center",
  },
  amountBox: {
    alignItems: "center",
    paddingVertical: 8,
    marginBottom: 8,
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  rupeePrefix: {
    fontSize: 28,
    fontWeight: "900",
    color: "#A1A1AA",
    marginRight: 4,
  },
  amountValue: {
    fontSize: 38,
    fontWeight: "900",
    color: "#121214",
    letterSpacing: -0.5,
  },
  presetRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#F7F7F5",
    borderWidth: 1,
    borderColor: "#EAEAE5",
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#121214",
  },
  strip: {
    marginBottom: 8,
    maxHeight: 38,
  },
  modeRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 8,
  },
  modePill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: "#F7F7F5",
    borderWidth: 1,
    borderColor: "#EAEAE5",
    alignItems: "center",
    justifyContent: "center",
  },
  modePillText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#121214",
  },
  stripContent: {
    gap: 6,
    paddingHorizontal: 2,
    alignItems: "center",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#F7F7F5",
    borderWidth: 1,
    borderColor: "#EAEAE5",
  },
  pillGold: {
    backgroundColor: "#FFC83B",
    borderColor: "#E8BC52",
  },
  pillDark: {
    backgroundColor: "#121214",
    borderColor: "#121214",
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  pillText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#121214",
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 2,
    marginBottom: 10,
  },
  metaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#F7F7F5",
  },
  metaBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#52525B",
  },
  noteInput: {
    backgroundColor: "#F7F7F5",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    fontWeight: "700",
    color: "#121214",
    borderWidth: 1,
    borderColor: "#EAEAE5",
    marginBottom: 12,
  },
  numpad: {
    gap: 6,
    marginBottom: 12,
  },
  numpadRow: {
    flexDirection: "row",
    gap: 6,
  },
  numKey: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#F7F7F5",
    alignItems: "center",
    justifyContent: "center",
  },
  numKeyText: {
    fontSize: 20,
    fontWeight: "800",
    color: "#121214",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: 999,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: "900",
  },
});
