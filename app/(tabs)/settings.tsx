import React, { useState, useEffect } from "react";
import {
  View,
  ScrollView,
  Text,
  TouchableOpacity,
  Alert,
  Share,
  Platform,
  Modal,
  TextInput,
  Switch,
  KeyboardAvoidingView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  ArrowLeft,
  User,
  Shield,
  Download,
  Trash2,
  CheckCircle,
  Database,
  HandCoins,
  Store,
  ChevronRight,
  Edit3,
  X,
  Sparkles,
  PieChart,
  Wallet,
  Receipt,
  Bell,
  Lock,
  LogOut,
  Repeat,
  Upload,
  KeyRound,
  Moon,
  Tag,
  Plus,
} from "lucide-react-native";
import { DEFAULT_EXPENSE_CATEGORIES } from "@/constants/categories";
import { logoutAccount, updateStoredProfile } from "@/lib/local-auth";
import { useAuthStore } from "@/store/useAuthStore";
import { useThemeStore } from "@/store/useThemeStore";
import { useAppTheme } from "@/lib/theme";
import { Caption } from "@/components/ui/typography";
import { SwipeTabView } from "@/components/SwipeTabView";
import { Badge } from "@/components/ui/badge";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useFinanceStore } from "@/store/useFinanceStore";
import { formatCurrencyFromPaise } from "@/lib/utils";
import { exportAndShareEncryptedBackup, pickAndDecryptBackup } from "@/lib/backup";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const authProfile = useAuthStore((s) => s.profile);
  const setAuthProfile = useAuthStore((s) => s.setProfile);

  // Profile State synced with signup/login
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [userName, setUserName] = useState(authProfile?.name || "User");
  const [userEmail, setUserEmail] = useState(authProfile?.email || "user@wage.app");
  const [tempName, setTempName] = useState(userName);
  const [tempEmail, setTempEmail] = useState(userEmail);

  useEffect(() => {
    if (authProfile) {
      setUserName(authProfile.name);
      setUserEmail(authProfile.email);
      setTempName(authProfile.name);
      setTempEmail(authProfile.email);
    }
  }, [authProfile]);

  // Preference Toggles
  const [dailyReminders, setDailyReminders] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  // Store data
  const accounts = useFinanceStore((s) => s.accounts);
  const transactions = useFinanceStore((s) => s.transactions);
  const budgets = useFinanceStore((s) => s.budgets);
  const debts = useFinanceStore((s) => s.debts);
  const subscriptions = useFinanceStore((s) => s.subscriptions);
  const customPlatforms = useFinanceStore((s) => s.customPlatforms);
  const deletePlatform = useFinanceStore((s) => s.deletePlatform);
  const categories = useFinanceStore((s) => s.categories);
  const overallMonthlyBudgets = useFinanceStore((s) => s.overallMonthlyBudgets);
  const setExpenseCategories = useFinanceStore((s) => s.setExpenseCategories);
  const restoreFromBackup = useFinanceStore((s) => s.restoreFromBackup);

  // Zero-Knowledge Backup / Restore State
  const [backupModalVisible, setBackupModalVisible] = useState(false);
  const [restoreModalVisible, setRestoreModalVisible] = useState(false);
  const [backupPassword, setBackupPassword] = useState("");
  const [restorePassword, setRestorePassword] = useState("");
  const [isProcessingBackup, setIsProcessingBackup] = useState(false);

  // Expense Categories Modal
  const [categoriesModalVisible, setCategoriesModalVisible] = useState(false);
  const [draftCategories, setDraftCategories] = useState<{ name: string; icon?: string; color?: string }[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");

  const expenseCategories = categories.filter((c) => c.type === "expense");

  const openCategoriesEditor = () => {
    setDraftCategories(
      expenseCategories
        .filter((c) => c.name.toLowerCase() !== "other")
        .map((c) => ({ name: c.name, icon: c.icon, color: c.color }))
    );
    setNewCategoryName("");
    setCategoriesModalVisible(true);
  };

  const toggleDraftCategory = (cat: { name: string; icon?: string; color?: string }) => {
    setDraftCategories((prev) => {
      const exists = prev.some((p) => p.name.toLowerCase() === cat.name.toLowerCase());
      if (exists) {
        return prev.filter((p) => p.name.toLowerCase() !== cat.name.toLowerCase());
      }
      return [...prev, cat];
    });
  };

  const addCustomDraftCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed || trimmed.toLowerCase() === "other") return;
    setDraftCategories((prev) => {
      if (prev.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) return prev;
      return [...prev, { name: trimmed, icon: "Tag", color: "#FFC83B" }];
    });
    setNewCategoryName("");
  };

  const saveCategories = () => {
    setExpenseCategories(draftCategories);
    setCategoriesModalVisible(false);
  };

  // Custom Platforms Modal
  const [platformsModalVisible, setPlatformsModalVisible] = useState(false);

  const totalPaise = accounts.reduce(
    (sum, a) => sum + (a.is_active ? a.current_balance_paise : 0),
    0
  );

  const handleSaveProfile = async () => {
    if (!tempName.trim()) {
      Alert.alert("Name Required", "Please enter your name.");
      return;
    }
    const cleanName = tempName.trim();
    const cleanEmail = tempEmail.trim() || userEmail;

    setUserName(cleanName);
    setUserEmail(cleanEmail);
    setAuthProfile({ name: cleanName, email: cleanEmail });
    await updateStoredProfile(cleanName, cleanEmail);
    setProfileModalVisible(false);
  };

  const handleExportData = async () => {
    const backupData = {
      exportDate: new Date().toISOString(),
      appName: "Wage",
      version: "1.0.0",
      user: { name: userName, email: userEmail },
      stats: {
        accountsCount: accounts.length,
        transactionsCount: transactions.length,
        budgetsCount: budgets.length,
        debtsCount: debts.length,
        subscriptionsCount: subscriptions.length,
      },
      accounts,
      transactions,
      budgets,
      debts,
      subscriptions,
      customPlatforms,
    };

    try {
      await Share.share({
        title: "Wage Finance Export",
        message: JSON.stringify(backupData, null, 2),
      });
    } catch (e: any) {
      Alert.alert("Export Error", e?.message || "Failed to export data");
    }
  };

  const handleCreateEncryptedBackup = async () => {
    if (backupPassword.trim().length < 4) {
      Alert.alert(
        "Passphrase Required",
        "Please enter a passphrase of at least 4 characters to encrypt your backup."
      );
      return;
    }
    try {
      setIsProcessingBackup(true);
      await exportAndShareEncryptedBackup(
        {
          accounts,
          categories,
          transactions,
          budgets,
          overallMonthlyBudgets,
          customPlatforms,
          debts,
          subscriptions,
        },
        backupPassword,
        { name: userName, email: userEmail }
      );
      setBackupModalVisible(false);
      setBackupPassword("");
    } catch (e: any) {
      Alert.alert("Backup Failed", e?.message || "Failed to create encrypted backup.");
    } finally {
      setIsProcessingBackup(false);
    }
  };

  const handleRestoreBackup = async () => {
    if (!restorePassword.trim()) {
      Alert.alert(
        "Passphrase Required",
        "Please enter the passphrase used when creating this backup."
      );
      return;
    }
    try {
      setIsProcessingBackup(true);
      const result = await pickAndDecryptBackup(restorePassword);
      if (!result) {
        setIsProcessingBackup(false);
        return;
      }

      await restoreFromBackup(result.state);
      setRestoreModalVisible(false);
      setRestorePassword("");

      Alert.alert(
        "Backup Restored Successfully!",
        `Restored from "${result.fileName}":\n• ${result.state.transactions?.length || 0} transactions\n• ${result.state.accounts?.length || 0} accounts\n• ${result.state.debts?.length || 0} debts\n• ${result.state.subscriptions?.length || 0} subscriptions`,
        [{ text: "OK" }]
      );
    } catch (e: any) {
      Alert.alert(
        "Restore Failed",
        e?.message || "Could not decrypt backup. Verify your passphrase."
      );
    } finally {
      setIsProcessingBackup(false);
    }
  };

  const handleClearData = () => {
    Alert.alert(
      "Reset App Database",
      "Are you sure you want to clear your local ledger? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset All",
          style: "destructive",
          onPress: () => {
            Alert.alert("Notice", "To reset completely, reinstall or clear app storage.");
          },
        },
      ]
    );
  };

  return (
    <SwipeTabView tabIndex={3}>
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
            <Caption>ACCOUNT & PREFERENCES</Caption>
            <Text style={{ fontSize: 20, fontWeight: "900", color: theme.text }}>
              More & Settings
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Profile Hero Card */}
        <View
          style={{
            backgroundColor: theme.card,
            borderRadius: 24,
            padding: 18,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: "#FFC83B",
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2,
                  borderColor: "#E8BC52",
                }}
              >
                <Text style={{ fontSize: 18, fontWeight: "900", color: "#121214" }}>
                  {userName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </Text>
              </View>

              <View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={{ fontSize: 16, fontWeight: "900", color: theme.text }}>
                    {userName}
                  </Text>
                  <View
                    style={{
                      backgroundColor: "#FFF4D2",
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 999,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: "800", color: "#B45309" }}>
                      PRO
                    </Text>
                  </View>
                </View>
                <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>
                  {userEmail}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => {
                setTempName(userName);
                setTempEmail(userEmail);
                setProfileModalVisible(true);
              }}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: theme.cardAlt,
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: theme.border,
              }}
            >
              <Edit3 size={15} color={theme.text} />
            </TouchableOpacity>
          </View>

          {/* Snapshot pills */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginTop: 16,
              paddingTop: 14,
              borderTopWidth: 1,
              borderTopColor: theme.border,
            }}
          >
            <View>
              <Text style={{ fontSize: 10, fontWeight: "800", color: theme.textMuted, textTransform: "uppercase" }}>
                Methods
              </Text>
              <Text style={{ fontSize: 14, fontWeight: "900", color: theme.text, marginTop: 2 }}>
                {accounts.length}
              </Text>
            </View>
            <View>
              <Text style={{ fontSize: 10, fontWeight: "800", color: theme.textMuted, textTransform: "uppercase" }}>
                Ledger Entries
              </Text>
              <Text style={{ fontSize: 14, fontWeight: "900", color: theme.text, marginTop: 2 }}>
                {transactions.length}
              </Text>
            </View>
            <View>
              <Text style={{ fontSize: 10, fontWeight: "800", color: theme.textMuted, textTransform: "uppercase" }}>
                Net Liquidity
              </Text>
              <Text style={{ fontSize: 14, fontWeight: "900", color: theme.income, marginTop: 2 }}>
                {formatCurrencyFromPaise(totalPaise)}
              </Text>
            </View>
          </View>
        </View>

        {/* 2. Direct Feature Links */}
        <View
          style={{
            backgroundColor: theme.card,
            borderRadius: 24,
            padding: 16,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Caption style={{ marginBottom: 10 }}>QUICK MODULES</Caption>

          {/* Payment Methods Shortcut */}
          <TouchableOpacity
            onPress={() => router.push("/accounts")}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 14,
                  backgroundColor: theme.cardAlt,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Wallet size={18} color={theme.accent} />
              </View>
              <View>
                <Text style={{ fontSize: 14, fontWeight: "800", color: theme.text }}>
                  Payment Methods
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 1 }}>
                  {accounts.length} configured (Cash, UPI, Card, Wallet)
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={theme.textFaint} />
          </TouchableOpacity>

          {/* Expense Categories Shortcut */}
          <TouchableOpacity
            onPress={openCategoriesEditor}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 14,
                  backgroundColor: theme.isDark ? "#2E2614" : "#FFF4D2",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Tag size={18} color="#D97706" />
              </View>
              <View>
                <Text style={{ fontSize: 14, fontWeight: "800", color: theme.text }}>
                  Expense Categories
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 1 }}>
                  {expenseCategories.length} active (includes Other)
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={theme.textFaint} />
          </TouchableOpacity>

          {/* Monthly Budgets Shortcut */}
          <TouchableOpacity
            onPress={() => router.push("/budgets")}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 14,
                  backgroundColor: theme.isDark ? "#2E2614" : "#FEF3C7",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <PieChart size={18} color="#D97706" />
              </View>
              <View>
                <Text style={{ fontSize: 14, fontWeight: "800", color: theme.text }}>
                  Monthly Budgets
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 1 }}>
                  Spending ceiling & category limits
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={theme.textFaint} />
          </TouchableOpacity>

          {/* Debts / Loans Shortcut */}
          <TouchableOpacity
            onPress={() => router.navigate("/(tabs)/debts")}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 14,
                  backgroundColor: theme.isDark ? "#2E2614" : "#FFF4D2",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <HandCoins size={18} color="#B45309" />
              </View>
              <View>
                <Text style={{ fontSize: 14, fontWeight: "800", color: theme.text }}>
                  Debts & Udhar
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 1 }}>
                  {debts.length} active records (Lent & Borrowed)
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={theme.textFaint} />
          </TouchableOpacity>

          {/* Subscriptions & Bills Shortcut */}
          <TouchableOpacity
            onPress={() => router.push("/subscriptions")}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 14,
                  backgroundColor: theme.isDark ? "#1E2238" : "#EEF2FF",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Repeat size={18} color={theme.isDark ? "#818CF8" : "#4F46E5"} />
              </View>
              <View>
                <Text style={{ fontSize: 14, fontWeight: "800", color: theme.text }}>
                  Subscriptions & Bills
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 1 }}>
                  {subscriptions.length} recurring commitments
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={theme.textFaint} />
          </TouchableOpacity>

          {/* Spend Intelligence */}
          <TouchableOpacity
            onPress={() => router.push("/analytics")}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 14,
                  backgroundColor: theme.incomeBg,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Sparkles size={18} color={theme.income} />
              </View>
              <View>
                <Text style={{ fontSize: 14, fontWeight: "800", color: theme.text }}>
                  Spend Intelligence & Analytics
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 1 }}>
                  Category & payment method breakdowns
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={theme.textFaint} />
          </TouchableOpacity>
        </View>

        {/* 3. App Preferences & Security */}
        <View
          style={{
            backgroundColor: theme.card,
            borderRadius: 24,
            padding: 16,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Caption style={{ marginBottom: 10 }}>PREFERENCES & SECURITY</Caption>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  backgroundColor: theme.cardAlt,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Moon size={16} color={theme.isDark ? theme.accent : theme.text} />
              </View>
              <View>
                <Text style={{ fontSize: 13, fontWeight: "700", color: theme.text }}>
                  Dark Mode
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Switch between light sand & dark theme
                </Text>
              </View>
            </View>
            <Switch
              value={theme.isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: "#EAEAE5", true: "#FFC83B" }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  backgroundColor: theme.cardAlt,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Bell size={16} color={theme.text} />
              </View>
              <View>
                <Text style={{ fontSize: 13, fontWeight: "700", color: theme.text }}>
                  Daily Spending Check-in
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Nightly reminder to log cash and UPI
                </Text>
              </View>
            </View>
            <Switch
              value={dailyReminders}
              onValueChange={setDailyReminders}
              trackColor={{ false: theme.border, true: "#FFC83B" }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  backgroundColor: theme.cardAlt,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Lock size={16} color={theme.text} />
              </View>
              <View>
                <Text style={{ fontSize: 13, fontWeight: "700", color: theme.text }}>
                  Biometric App Lock
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Require fingerprint or face on launch
                </Text>
              </View>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={setBiometricEnabled}
              trackColor={{ false: theme.border, true: "#FFC83B" }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* 4. Database & Storage Status */}
        <View
          style={{
            backgroundColor: theme.card,
            borderRadius: 24,
            padding: 16,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Caption style={{ marginBottom: 10 }}>STORAGE & DATABASE</Caption>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 10,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Database size={16} color="#B45309" />
              <Text style={{ fontSize: 13, fontWeight: "700", color: theme.text }}>
                Active Database Engine
              </Text>
            </View>
            <View
              style={{
                backgroundColor: theme.incomeBg,
                paddingHorizontal: 10,
                paddingVertical: 3,
                borderRadius: 999,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: "800", color: theme.income }}>
                SQLite WAL (Offline)
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 10,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Shield size={16} color={theme.text} />
              <Text style={{ fontSize: 13, fontWeight: "700", color: theme.text }}>
                Zero-Knowledge Privacy
              </Text>
            </View>
            <View
              style={{
                backgroundColor: theme.isDark ? "#2E2614" : "#FEF3C7",
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "800", color: "#B45309" }}>
                Client-Side AES-256
              </Text>
            </View>
          </View>

          {/* 1. Create Encrypted Backup */}
          <TouchableOpacity
            onPress={() => {
              setBackupPassword("");
              setBackupModalVisible(true);
            }}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: theme.incomeBg,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Lock size={15} color={theme.income} />
              </View>
              <View>
                <Text style={{ fontSize: 13, fontWeight: "800", color: theme.text }}>
                  Create Encrypted Backup
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Save to Google Drive, iCloud, or Files
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={theme.textFaint} />
          </TouchableOpacity>

          {/* 2. Restore from Backup */}
          <TouchableOpacity
            onPress={() => {
              setRestorePassword("");
              setRestoreModalVisible(true);
            }}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: theme.isDark ? "#2E2614" : "#FFF4D2",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Upload size={15} color="#B45309" />
              </View>
              <View>
                <Text style={{ fontSize: 13, fontWeight: "800", color: theme.text }}>
                  Restore from Backup
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Restore data on any phone with your passphrase
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={theme.textFaint} />
          </TouchableOpacity>

          {/* 3. Export Raw JSON (Audit) */}
          <TouchableOpacity
            onPress={handleExportData}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Download size={16} color={theme.textMuted} />
              <View>
                <Text style={{ fontSize: 13, fontWeight: "700", color: theme.textMuted }}>
                  Export Raw JSON (Audit)
                </Text>
                <Text style={{ fontSize: 11, color: theme.textFaint }}>
                  Unencrypted developer snapshot
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={theme.textFaint} />
          </TouchableOpacity>
        </View>

        {/* 5. App Info */}
        <View
          style={{
            backgroundColor: theme.card,
            borderRadius: 22,
            padding: 16,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 13, fontWeight: "800", color: theme.text }}>
              Wage Finance
            </Text>
            <Text style={{ fontSize: 11, fontWeight: "800", color: theme.textMuted }}>
              v1.0.0
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
            <CheckCircle size={13} color={theme.income} />
            <Text style={{ fontSize: 11, color: theme.income, fontWeight: "700" }}>
              100% On-Device Storage · Zero Telemetry
            </Text>
          </View>
        </View>

        {/* 6. Sign Out Button */}
        <TouchableOpacity
          onPress={() => {
            Alert.alert("Log Out", "Are you sure you want to sign out?", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Log Out",
                style: "destructive",
                onPress: async () => {
                  await logoutAccount();
                  router.replace("/(auth)/login");
                },
              },
            ]);
          }}
          activeOpacity={0.8}
          style={{
            backgroundColor: theme.card,
            borderRadius: 22,
            padding: 16,
            marginBottom: 24,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            borderWidth: 1,
            borderColor: theme.isDark ? "#5B212D" : "#FEECEB",
          }}
        >
          <LogOut size={16} color="#EF4444" />
          <Text style={{ fontSize: 13, fontWeight: "800", color: "#EF4444" }}>
            Sign Out of Wage
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={profileModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setProfileModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}>
            <View
              style={{
                backgroundColor: "#FFFFFF",
                borderTopLeftRadius: 32,
                borderTopRightRadius: 32,
                padding: 24,
                paddingBottom: 36,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                <Text style={{ fontSize: 18, fontWeight: "900", color: "#121214" }}>
                  Edit Profile
                </Text>
                <TouchableOpacity
                  onPress={() => setProfileModalVisible(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: "#F7F7F5",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <X size={16} color="#121214" />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets={true}
              >
                <Text style={{ fontSize: 11, fontWeight: "800", color: "#71717A", textTransform: "uppercase", marginBottom: 6 }}>
                  Full Name
                </Text>
                <TextInput
                  value={tempName}
                  onChangeText={setTempName}
                  placeholder="Your name"
                  placeholderTextColor="#A1A1AA"
                  style={{
                    backgroundColor: "#F7F7F5",
                    borderRadius: 16,
                    padding: 14,
                    fontSize: 15,
                    fontWeight: "700",
                    color: "#121214",
                    borderWidth: 1,
                    borderColor: "#EAEAE5",
                    marginBottom: 16,
                  }}
                />

                <Text style={{ fontSize: 11, fontWeight: "800", color: "#71717A", textTransform: "uppercase", marginBottom: 6 }}>
                  Email Address
                </Text>
                <TextInput
                  value={tempEmail}
                  onChangeText={setTempEmail}
                  placeholder="name@domain.com"
                  placeholderTextColor="#A1A1AA"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={{
                    backgroundColor: "#F7F7F5",
                    borderRadius: 16,
                    padding: 14,
                    fontSize: 15,
                    fontWeight: "700",
                    color: "#121214",
                    borderWidth: 1,
                    borderColor: "#EAEAE5",
                    marginBottom: 24,
                  }}
                />

                <TouchableOpacity
                  onPress={handleSaveProfile}
                  style={{
                    backgroundColor: "#121214",
                    paddingVertical: 14,
                    borderRadius: 999,
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "800", color: "#FFFFFF" }}>
                    Save Profile
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Custom Platforms Modal */}
      <Modal
        visible={platformsModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setPlatformsModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}>
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              padding: 24,
              paddingBottom: 36,
              maxHeight: "80%",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <View>
                <Text style={{ fontSize: 18, fontWeight: "900", color: "#121214" }}>
                  Saved Platforms & Merchants
                </Text>
                <Caption>Platforms available when logging transactions</Caption>
              </View>
              <TouchableOpacity
                onPress={() => setPlatformsModalVisible(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: "#F7F7F5",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={16} color="#121214" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ marginBottom: 16 }}>
              {customPlatforms.length === 0 ? (
                <Text style={{ fontSize: 13, color: "#A1A1AA", textAlign: "center", paddingVertical: 20 }}>
                  No custom platforms yet. Add them directly while creating an expense!
                </Text>
              ) : (
                customPlatforms.map((platform) => (
                  <View
                    key={platform}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingVertical: 12,
                      borderBottomWidth: 1,
                      borderBottomColor: "#F0EFEA",
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: "700", color: "#121214" }}>
                      {platform}
                    </Text>
                    <TouchableOpacity
                      onPress={() => deletePlatform(platform)}
                      style={{ padding: 6 }}
                    >
                      <Trash2 size={15} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>

            <TouchableOpacity
              onPress={() => setPlatformsModalVisible(false)}
              style={{
                backgroundColor: "#121214",
                paddingVertical: 14,
                borderRadius: 999,
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: "800", color: "#FFFFFF" }}>
                Done
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Create Encrypted Backup Modal ── */}
      <Modal
        visible={backupModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (!isProcessingBackup) setBackupModalVisible(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}>
            <View
              style={{
                backgroundColor: "#FFFFFF",
                borderTopLeftRadius: 32,
                borderTopRightRadius: 32,
                padding: 24,
                paddingBottom: 36,
                maxHeight: "90%",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <View>
                  <Text style={{ fontSize: 18, fontWeight: "900", color: "#121214" }}>
                    Create Encrypted Backup
                  </Text>
                  <Caption>Zero-Knowledge AES-256 Protection</Caption>
                </View>
                <TouchableOpacity
                  onPress={() => setBackupModalVisible(false)}
                  disabled={isProcessingBackup}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: "#F7F7F5",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <X size={16} color="#121214" />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets={true}
              >
                <View style={{ backgroundColor: "#F7F7F5", borderRadius: 16, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: "#EAEAE5" }}>
                  <Text style={{ fontSize: 12, color: "#71717A", lineHeight: 18 }}>
                    🔐 Your financial records will be encrypted with this passphrase before leaving your phone. You can safely save this file to Google Drive, iCloud, or email it to yourself.
                  </Text>
                </View>

                <Text style={{ fontSize: 11, fontWeight: "800", color: "#71717A", textTransform: "uppercase", marginBottom: 6 }}>
                  Set a Backup Passphrase *
                </Text>
                <TextInput
                  value={backupPassword}
                  onChangeText={setBackupPassword}
                  placeholder="Min 4 characters (e.g. MySecretPIN2026)"
                  placeholderTextColor="#A1A1AA"
                  secureTextEntry
                  style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: 14,
                    padding: 14,
                    fontSize: 15,
                    fontWeight: "700",
                    color: "#121214",
                    borderWidth: 1,
                    borderColor: "#EAEAE5",
                    marginBottom: 20,
                  }}
                />

                <TouchableOpacity
                  onPress={handleCreateEncryptedBackup}
                  disabled={isProcessingBackup}
                  style={{
                    backgroundColor: "#121214",
                    paddingVertical: 14,
                    borderRadius: 999,
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "800", color: "#FFFFFF" }}>
                    {isProcessingBackup ? "Encrypting..." : "Encrypt & Share Backup"}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Restore from Backup Modal ── */}
      <Modal
        visible={restoreModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (!isProcessingBackup) setRestoreModalVisible(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}>
            <View
              style={{
                backgroundColor: "#FFFFFF",
                borderTopLeftRadius: 32,
                borderTopRightRadius: 32,
                padding: 24,
                paddingBottom: 36,
                maxHeight: "90%",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <View>
                  <Text style={{ fontSize: 18, fontWeight: "900", color: "#121214" }}>
                    Restore from Backup
                  </Text>
                  <Caption>Restore data from .wage.json</Caption>
                </View>
                <TouchableOpacity
                  onPress={() => setRestoreModalVisible(false)}
                  disabled={isProcessingBackup}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: "#F7F7F5",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <X size={16} color="#121214" />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets={true}
              >
                <View style={{ backgroundColor: "#FFFBEB", borderRadius: 16, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: "#FDE68A" }}>
                  <Text style={{ fontSize: 12, color: "#92400E", lineHeight: 18 }}>
                    ⚠️ Restoring will overwrite existing ledger data on this device with records from your backup file.
                  </Text>
                </View>

                <Text style={{ fontSize: 11, fontWeight: "800", color: "#71717A", textTransform: "uppercase", marginBottom: 6 }}>
                  Enter Backup Passphrase *
                </Text>
                <TextInput
                  value={restorePassword}
                  onChangeText={setRestorePassword}
                  placeholder="Passphrase used when creating backup"
                  placeholderTextColor="#A1A1AA"
                  secureTextEntry
                  style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: 14,
                    padding: 14,
                    fontSize: 15,
                    fontWeight: "700",
                    color: "#121214",
                    borderWidth: 1,
                    borderColor: "#EAEAE5",
                    marginBottom: 20,
                  }}
                />

                <TouchableOpacity
                  onPress={handleRestoreBackup}
                  disabled={isProcessingBackup}
                  style={{
                    backgroundColor: "#B45309",
                    paddingVertical: 14,
                    borderRadius: 999,
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "800", color: "#FFFFFF" }}>
                    {isProcessingBackup ? "Decrypting & Restoring..." : "Choose File & Restore"}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Expense Categories Editor Modal ── */}
      <Modal
        visible={categoriesModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCategoriesModalVisible(false)}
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
                maxHeight: "88%",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <View>
                  <Text style={{ fontSize: 18, fontWeight: "900", color: theme.text }}>
                    Expense Categories
                  </Text>
                  <Caption>Tap to toggle · "Other" is always kept</Caption>
                </View>
                <TouchableOpacity
                  onPress={() => setCategoriesModalVisible(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: theme.cardAlt,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <X size={16} color={theme.text} />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets={true}
              >
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                  {DEFAULT_EXPENSE_CATEGORIES.filter((c) => c.name.toLowerCase() !== "other").map((cat) => {
                    const active = draftCategories.some(
                      (d) => d.name.toLowerCase() === cat.name.toLowerCase()
                    );
                    return (
                      <TouchableOpacity
                        key={cat.name}
                        onPress={() => toggleDraftCategory({ name: cat.name, icon: cat.icon, color: cat.color })}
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
                        <Text style={{ fontSize: 12, fontWeight: "800", color: active ? "#121214" : theme.text }}>
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}

                  {draftCategories
                    .filter(
                      (dc) =>
                        !DEFAULT_EXPENSE_CATEGORIES.some(
                          (def) => def.name.toLowerCase() === dc.name.toLowerCase()
                        )
                    )
                    .map((custom) => (
                      <TouchableOpacity
                        key={custom.name}
                        onPress={() => toggleDraftCategory(custom)}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 9,
                          borderRadius: 999,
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

                  <View
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      borderRadius: 999,
                      backgroundColor: theme.cardAlt,
                      borderWidth: 1,
                      borderColor: theme.border,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "800", color: theme.textMuted }}>
                      Other (Always kept)
                    </Text>
                  </View>
                </View>

                {/* Add Custom Category */}
                <View
                  style={{
                    flexDirection: "row",
                    gap: 8,
                    alignItems: "center",
                    marginBottom: 18,
                  }}
                >
                  <TextInput
                    value={newCategoryName}
                    onChangeText={setNewCategoryName}
                    placeholder="Add custom category (e.g. Gym, Rent)"
                    placeholderTextColor={theme.textFaint}
                    style={{
                      flex: 1,
                      backgroundColor: theme.cardAlt,
                      borderRadius: 14,
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      fontSize: 14,
                      fontWeight: "700",
                      color: theme.text,
                      borderWidth: 1,
                      borderColor: theme.border,
                    }}
                  />
                  <TouchableOpacity
                    onPress={addCustomDraftCategory}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 14,
                      backgroundColor: "#FFC83B",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Plus size={18} color="#121214" strokeWidth={2.8} />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={saveCategories}
                  style={{
                    backgroundColor: theme.primaryBtn,
                    paddingVertical: 14,
                    borderRadius: 999,
                    alignItems: "center",
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: "900", color: theme.primaryBtnText }}>
                    Save Categories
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
