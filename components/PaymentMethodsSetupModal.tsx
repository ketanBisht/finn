import React, { useState } from "react";
import {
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
import {
  Banknote,
  Building2,
  Check,
  CreditCard,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react-native";
import { AccountType } from "@/types";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useAppTheme } from "@/lib/theme";
import { rupeesToPaise } from "@/lib/utils";
import { DEFAULT_EXPENSE_CATEGORIES } from "@/constants/categories";

interface PaymentMethodsSetupModalProps {
  visible: boolean;
  onClose: () => void;
}

interface DraftMethod {
  id: string;
  name: string;
  type: AccountType;
  balanceStr: string;
}

const PRESET_METHODS: { label: string; name: string; type: AccountType }[] = [
  { label: "Cash", name: "Cash", type: "cash" },
  { label: "Bank / UPI", name: "Primary Bank UPI", type: "savings" },
  { label: "Wallet", name: "Digital Wallet", type: "wallet" },
  { label: "Card", name: "Credit / Debit Card", type: "credit_card" },
];

export function PaymentMethodsSetupModal({
  visible,
  onClose,
}: PaymentMethodsSetupModalProps) {
  const addAccount = useFinanceStore((s) => s.addAccount);
  const setExpenseCategories = useFinanceStore((s) => s.setExpenseCategories);
  const theme = useAppTheme();

  const [step, setStep] = useState<1 | 2>(1);
  const [drafts, setDrafts] = useState<DraftMethod[]>([
    { id: "1", name: "Cash", type: "cash", balanceStr: "" },
    { id: "2", name: "Primary Bank UPI", type: "savings", balanceStr: "" },
  ]);

  const [customName, setCustomName] = useState("");
  const [customType, setCustomType] = useState<AccountType>("wallet");
  const [customBalance, setCustomBalance] = useState("");

  // Step 2: Expense categories state (excluding "Other" which is always included)
  const suggestedCategories = DEFAULT_EXPENSE_CATEGORIES.filter(
    (c) => c.name.toLowerCase() !== "other"
  );
  const [selectedCategories, setSelectedCategories] = useState<
    { name: string; icon?: string; color?: string }[]
  >(() =>
    suggestedCategories.slice(0, 5).map((c) => ({
      name: c.name,
      icon: c.icon,
      color: c.color,
    }))
  );
  const [customCategoryName, setCustomCategoryName] = useState("");

  const toggleCategory = (cat: { name: string; icon?: string; color?: string }) => {
    setSelectedCategories((prev) => {
      const exists = prev.some(
        (p) => p.name.toLowerCase() === cat.name.toLowerCase()
      );
      if (exists) {
        return prev.filter(
          (p) => p.name.toLowerCase() !== cat.name.toLowerCase()
        );
      }
      return [...prev, cat];
    });
  };

  const addCustomCategory = () => {
    const trimmed = customCategoryName.trim();
    if (!trimmed || trimmed.toLowerCase() === "other") return;
    setSelectedCategories((prev) => {
      if (prev.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return [...prev, { name: trimmed, icon: "Tag", color: "#FFC83B" }];
    });
    setCustomCategoryName("");
  };

  const addPreset = (preset: { name: string; type: AccountType }) => {
    setDrafts((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        name: preset.name,
        type: preset.type,
        balanceStr: "",
      },
    ]);
  };

  const addCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    setDrafts((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        name: trimmed,
        type: customType,
        balanceStr: customBalance,
      },
    ]);
    setCustomName("");
    setCustomBalance("");
  };

  const updateDraft = (id: string, patch: Partial<DraftMethod>) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch } : d))
    );
  };

  const removeDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleFinish = () => {
    const valid = drafts.filter((d) => d.name.trim().length > 0);
    if (valid.length === 0) return;

    for (const d of valid) {
      const openingPaise = rupeesToPaise(parseFloat(d.balanceStr) || 0);
      addAccount({
        user_id: "local-user",
        name: d.name.trim(),
        type: d.type,
        opening_balance_paise: openingPaise,
        currency: "INR",
        is_active: true,
      });
    }
    setExpenseCategories(selectedCategories);
    onClose();
  };

  const renderIcon = (type: AccountType) => {
    if (type === "cash") return <Banknote size={16} color="#D97706" />;
    if (type === "wallet") return <Smartphone size={16} color="#0284C7" />;
    if (type === "credit_card") return <CreditCard size={16} color="#E11D48" />;
    return <Building2 size={16} color="#121214" />;
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.overlay}
      >
        <View style={[styles.sheet, { backgroundColor: theme.card }]}>
          <Text style={styles.kicker}>QUICK SETUP · STEP {step} OF 2</Text>
          <Text style={[styles.title, { color: theme.text }]}>
            {step === 1 ? "Your Payment Methods" : "Expense Categories"}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {step === 1
              ? "Add only the ways you actually pay (Cash, UPI Bank, Card, or Wallet). You can edit or add more anytime."
              : "Pick the categories you spend on. An \"Other\" category is always included."}
          </Text>

          {step === 1 ? (
            <>

          {/* Quick-add presets */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ maxHeight: 40, marginBottom: 12 }}
            contentContainerStyle={{ gap: 6, alignItems: "center" }}
          >
            {PRESET_METHODS.map((p) => (
              <TouchableOpacity
                key={p.label}
                onPress={() => addPreset(p)}
                style={styles.presetChip}
              >
                <Plus size={12} color="#121214" strokeWidth={2.5} />
                <Text style={styles.presetText}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView
            style={{ maxHeight: 300 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={true}
          >
            {drafts.map((item) => (
              <View key={item.id} style={styles.draftRow}>
                <View style={styles.iconBox}>{renderIcon(item.type)}</View>
                <TextInput
                  value={item.name}
                  onChangeText={(v) => updateDraft(item.id, { name: v })}
                  placeholder="Method name"
                  placeholderTextColor="#A1A1AA"
                  style={styles.nameInput}
                />
                <TextInput
                  value={item.balanceStr}
                  onChangeText={(v) => updateDraft(item.id, { balanceStr: v })}
                  placeholder="₹ 0"
                  placeholderTextColor="#A1A1AA"
                  keyboardType="numeric"
                  style={styles.balInput}
                />
                <TouchableOpacity
                  onPress={() => removeDraft(item.id)}
                  style={{ padding: 6 }}
                >
                  <Trash2 size={15} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}

            {/* Custom quick add row */}
            <View style={styles.customBox}>
              <Text style={styles.customLabel}>Add Custom Method</Text>
              <View style={styles.typeRow}>
                {(
                  [
                    { id: "savings", label: "UPI / Bank" },
                    { id: "cash", label: "Cash" },
                    { id: "wallet", label: "Wallet" },
                    { id: "credit_card", label: "Card" },
                  ] as const
                ).map((t) => {
                  const active = customType === t.id;
                  return (
                    <TouchableOpacity
                      key={t.id}
                      onPress={() => setCustomType(t.id)}
                      style={[styles.typeChip, active && styles.typeChipActive]}
                    >
                      <Text
                        style={[
                          styles.typeChipText,
                          active && { color: "#FFFFFF" },
                        ]}
                      >
                        {t.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                <TextInput
                  value={customName}
                  onChangeText={setCustomName}
                  placeholder="e.g. Paytm, HDFC, SBI"
                  placeholderTextColor="#A1A1AA"
                  style={[styles.nameInput, { backgroundColor: "#FFFFFF" }]}
                />
                <TextInput
                  value={customBalance}
                  onChangeText={setCustomBalance}
                  placeholder="₹ 0"
                  placeholderTextColor="#A1A1AA"
                  keyboardType="numeric"
                  style={[styles.balInput, { backgroundColor: "#FFFFFF" }]}
                />
                <TouchableOpacity onPress={addCustom} style={styles.addBtn}>
                  <Plus size={16} color="#121214" strokeWidth={2.8} />
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          <TouchableOpacity
            onPress={() => setStep(2)}
            disabled={drafts.filter((d) => d.name.trim()).length === 0}
            style={[
              styles.saveBtn,
              drafts.filter((d) => d.name.trim()).length === 0 && { opacity: 0.4 },
            ]}
          >
            <Text style={styles.saveBtnText}>Next: Expense Categories →</Text>
          </TouchableOpacity>
          </>
          ) : (
            <>
              <ScrollView
                style={{ maxHeight: 310 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets={true}
              >
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
                  {suggestedCategories.map((cat) => {
                    const active = selectedCategories.some(
                      (s) => s.name.toLowerCase() === cat.name.toLowerCase()
                    );
                    return (
                      <TouchableOpacity
                        key={cat.name}
                        onPress={() => toggleCategory(cat)}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 9,
                          borderRadius: 999,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          backgroundColor: active ? "#FFC83B" : theme.cardAlt,
                          borderWidth: 1,
                          borderColor: active ? "#E8BC52" : theme.border,
                        }}
                      >
                        <View
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: 4,
                            backgroundColor: active ? "#121214" : cat.color,
                          }}
                        />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "800",
                            color: active ? "#121214" : theme.text,
                          }}
                        >
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}

                  {/* User custom selected categories not in defaults */}
                  {selectedCategories
                    .filter(
                      (sc) =>
                        !suggestedCategories.some(
                          (dc) => dc.name.toLowerCase() === sc.name.toLowerCase()
                        )
                    )
                    .map((custom) => (
                      <TouchableOpacity
                        key={custom.name}
                        onPress={() => toggleCategory(custom)}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 9,
                          borderRadius: 999,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          backgroundColor: "#FFC83B",
                          borderWidth: 1,
                          borderColor: "#E8BC52",
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: "800", color: "#121214" }}>
                          {custom.name} ×
                        </Text>
                      </TouchableOpacity>
                    ))}

                  {/* Locked "Other" category */}
                  <View
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      borderRadius: 999,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                      backgroundColor: theme.cardAlt,
                      borderWidth: 1,
                      borderColor: theme.border,
                    }}
                  >
                    <View
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: 4,
                        backgroundColor: "#64748b",
                      }}
                    />
                    <Text style={{ fontSize: 12, fontWeight: "800", color: theme.textMuted }}>
                      Other (Included)
                    </Text>
                  </View>
                </View>

                {/* Add Custom Category Input */}
                <View style={[styles.customBox, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
                  <Text style={[styles.customLabel, { color: theme.textMuted }]}>
                    Add Custom Category
                  </Text>
                  <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                    <TextInput
                      value={customCategoryName}
                      onChangeText={setCustomCategoryName}
                      placeholder="e.g. Gym, Rent, Pets, Subscriptions"
                      placeholderTextColor={theme.textFaint}
                      style={[styles.nameInput, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                    />
                    <TouchableOpacity onPress={addCustomCategory} style={styles.addBtn}>
                      <Plus size={16} color="#121214" strokeWidth={2.8} />
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>

              <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                <TouchableOpacity
                  onPress={() => setStep(1)}
                  style={{
                    paddingHorizontal: 18,
                    paddingVertical: 15,
                    borderRadius: 999,
                    backgroundColor: theme.cardAlt,
                    borderWidth: 1,
                    borderColor: theme.border,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "800", color: theme.text }}>
                    ← Back
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleFinish}
                  style={[styles.saveBtn, { flex: 1, marginTop: 0 }]}
                >
                  <Check size={18} color="#121214" strokeWidth={2.8} />
                  <Text style={styles.saveBtnText}>Finish Setup</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 22,
    paddingBottom: Platform.OS === "ios" ? 36 : 24,
    maxHeight: "90%",
  },
  kicker: {
    fontSize: 11,
    fontWeight: "800",
    color: "#D97706",
    letterSpacing: 1,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: "900",
    color: "#121214",
  },
  subtitle: {
    fontSize: 12,
    color: "#71717A",
    lineHeight: 18,
    marginTop: 4,
    marginBottom: 14,
  },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#FFF4D2",
    borderWidth: 1,
    borderColor: "#E8BC52",
  },
  presetText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#121214",
  },
  draftRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#F7F7F5",
    alignItems: "center",
    justifyContent: "center",
  },
  nameInput: {
    flex: 1,
    backgroundColor: "#F7F7F5",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: "700",
    color: "#121214",
    borderWidth: 1,
    borderColor: "#EAEAE5",
  },
  balInput: {
    width: 82,
    backgroundColor: "#F7F7F5",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: "800",
    color: "#121214",
    textAlign: "right",
    borderWidth: 1,
    borderColor: "#EAEAE5",
  },
  customBox: {
    marginTop: 6,
    marginBottom: 10,
    padding: 12,
    borderRadius: 18,
    backgroundColor: "#F7F7F5",
    borderWidth: 1,
    borderColor: "#EAEAE5",
  },
  customLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#71717A",
    textTransform: "uppercase",
    marginBottom: 8,
  },
  typeRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 8,
  },
  typeChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EAEAE5",
    alignItems: "center",
  },
  typeChipActive: {
    backgroundColor: "#121214",
    borderColor: "#121214",
  },
  typeChipText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#71717A",
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#FFC83B",
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtn: {
    marginTop: 10,
    backgroundColor: "#FFC83B",
    paddingVertical: 15,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#121214",
  },
});
