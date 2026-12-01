import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Input } from "@/components/ui/input";
import { Caption } from "@/components/ui/typography";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react-native";
import { useAppTheme } from "@/lib/theme";

export default function ForgotPasswordScreen() {
  const theme = useAppTheme();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 24 }}
        >
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: theme.card,
              borderWidth: 1,
              borderColor: theme.border,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ArrowLeft size={16} color={theme.text} />
          </View>
          <Text style={{ fontSize: 14, color: theme.text, fontWeight: "700" }}>Back</Text>
        </TouchableOpacity>

        <View style={{ marginBottom: 28 }}>
          <Caption>PASSWORD RECOVERY</Caption>
          <Text style={{ fontSize: 28, fontWeight: "900", color: theme.text, marginTop: 4 }}>
            Reset Password
          </Text>
          <Text style={{ fontSize: 13, fontWeight: "600", color: theme.textMuted, marginTop: 8 }}>
            Enter your email and we will send you a password reset link.
          </Text>
        </View>

        <View
          style={{
            backgroundColor: theme.card,
            borderRadius: 28,
            padding: 22,
            marginBottom: 24,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          {sent ? (
            <View style={{ alignItems: "center", paddingVertical: 16 }}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: theme.incomeBg,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 12,
                }}
              >
                <CheckCircle2 size={24} color={theme.income} />
              </View>
              <Text style={{ fontSize: 16, fontWeight: "900", color: theme.text, textAlign: "center" }}>
                Reset Link Sent!
              </Text>
              <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: "center", marginTop: 4, marginBottom: 16 }}>
                Check your inbox at {email} for instructions to reset your password.
              </Text>
              <TouchableOpacity
                onPress={() => router.replace("/(auth)/login")}
                style={{
                  backgroundColor: theme.primaryBtn,
                  paddingVertical: 12,
                  paddingHorizontal: 24,
                  borderRadius: 9999,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: "900", color: theme.primaryBtnText }}>
                  Return to Login
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Input
                label="Email Address"
                placeholder="name@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
                leftElement={<Mail size={18} color={theme.textMuted} />}
              />

              <TouchableOpacity
                onPress={() => setSent(true)}
                style={{
                  backgroundColor: theme.primaryBtn,
                  paddingVertical: 14,
                  borderRadius: 9999,
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: 4,
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: "900", color: theme.primaryBtnText }}>
                  Send Reset Link
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
