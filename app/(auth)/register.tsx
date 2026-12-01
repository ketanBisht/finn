import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Input } from "@/components/ui/input";
import { Lock, Mail, User, ArrowRight } from "lucide-react-native";
import { WageLogo } from "@/components/ui/wage-logo";
import { registerAccount } from "@/lib/local-auth";
import { useAuthStore } from "@/store/useAuthStore";
import { useAppTheme } from "@/lib/theme";

export default function RegisterScreen() {
  const theme = useAppTheme();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const setProfile = useAuthStore((s) => s.setProfile);

  const handleRegister = async () => {
    if (!name.trim()) {
      Alert.alert("Name Required", "Please enter your full name.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert("Valid Email Required", "Please enter a valid email address.");
      return;
    }
    if (!password || password.length < 6) {
      Alert.alert("Password Too Short", "Password must be at least 6 characters long.");
      return;
    }

    setIsLoading(true);
    const result = await registerAccount(name, email, password);
    setIsLoading(false);

    if (!result.success) {
      Alert.alert("Registration Failed", result.error || "Unable to create account.");
      return;
    }

    if (result.user) {
      setProfile(result.user);
    }

    Alert.alert("Account Created", "Your Wage account is ready!", [
      { text: "Continue", onPress: () => router.replace("/(tabs)") },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ marginBottom: 28, alignItems: "center" }}>
          <WageLogo size={80} style={{ marginBottom: 14 }} />
          <Text style={{ fontSize: 26, fontWeight: "900", color: theme.text }}>
            Create Account
          </Text>
          <Text style={{ fontSize: 13, fontWeight: "600", color: theme.textMuted, marginTop: 4, textAlign: "center" }}>
            Take control of your personal finances with Wage
          </Text>
        </View>

        <View
          style={{
            backgroundColor: theme.card,
            borderRadius: 28,
            padding: 22,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Input
            label="Full Name"
            placeholder="Ketan Bisht"
            value={name}
            onChangeText={setName}
            leftElement={<User size={16} color={theme.textMuted} />}
          />

          <Input
            label="Email Address"
            placeholder="name@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            leftElement={<Mail size={16} color={theme.textMuted} />}
          />

          <Input
            label="Password"
            placeholder="Minimum 6 characters"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            leftElement={<Lock size={16} color={theme.textMuted} />}
          />

          <TouchableOpacity
            onPress={handleRegister}
            disabled={isLoading}
            style={{
              backgroundColor: theme.primaryBtn,
              paddingVertical: 14,
              borderRadius: 9999,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 8,
              marginTop: 6,
              opacity: isLoading ? 0.7 : 1,
            }}
          >
            {isLoading ? (
              <ActivityIndicator color={theme.primaryBtnText} size="small" />
            ) : (
              <>
                <Text style={{ fontSize: 14, fontWeight: "900", color: theme.primaryBtnText }}>
                  Create Account
                </Text>
                <ArrowRight size={15} color={theme.primaryBtnText} strokeWidth={2.4} />
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: theme.textMuted }}>
            Already have an account?
          </Text>
          <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
            <Text style={{ fontSize: 13, fontWeight: "900", color: theme.accent }}>
              Sign In
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
