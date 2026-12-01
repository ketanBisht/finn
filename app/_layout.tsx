import "../global.css";
import React, { useEffect, useState } from "react";
import { colorScheme } from "nativewind";

// Force this app to always render in light mode regardless of the device's
// system dark-mode setting. This is intentional — the app is designed with a
// single warm light-sand aesthetic and must NEVER activate dark: Tailwind
// variants. Without this call NativeWind 4.x reads the OS appearance and
// makes text invisible on phones with system dark mode turned on.
colorScheme.set("light");
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { SQLiteProvider, useSQLiteContext } from "expo-sqlite";
import { queryClient } from "@/lib/query-client";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/useAuthStore";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useThemeStore } from "@/store/useThemeStore";
import { useAppTheme } from "@/lib/theme";
import { WageLoadingScreen } from "@/components/ui/wage-loading-screen";
import { migrateDbIfNeeded } from "@/lib/db";
import { getActiveLocalSession } from "@/lib/local-auth";

const DB_NAME = "wage.db";

/**
 * DbHydrator lives *inside* SQLiteProvider so it can call useSQLiteContext().
 * It hydrates the Zustand store once the DB is ready.
 */
function DbHydrator({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const hydrateFromDb = useFinanceStore((s) => s.hydrateFromDb);
  const isHydrated = useFinanceStore((s) => s.isHydrated);

  useEffect(() => {
    if (!isHydrated) {
      hydrateFromDb(db).catch((e) =>
        console.error("[DB] Hydration failed:", e)
      );
    }
  }, [db, hydrateFromDb, isHydrated]);

  return <>{children}</>;
}

/**
 * AppShell handles auth listening and the loading screen.
 * Separated so we can keep the SQLiteProvider at the outermost layer.
 */
function AppShell() {
  const setSession = useAuthStore((state) => state.setSession);
  const setProfile = useAuthStore((state) => state.setProfile);
  const setLoading = useAuthStore((state) => state.setLoading);
  const hydrateTheme = useThemeStore((state) => state.hydrateTheme);
  const theme = useAppTheme();
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    hydrateTheme();
    // Load local offline session first
    getActiveLocalSession().then((localUser) => {
      if (localUser) {
        setProfile(localUser);
      }
    });

    // Initialize Supabase session listener
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        setSession(session);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [setSession, setProfile, setLoading]);

  return (
    <>
      <StatusBar style={theme.isDark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen
          name="transaction/new"
          options={{
            presentation: "modal",
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="analytics/index"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="subscriptions"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="accounts"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="budgets"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="calendar"
          options={{
            headerShown: false,
          }}
        />
      </Stack>

      {!appReady && (
        <WageLoadingScreen
          minDurationMs={900}
          onFinish={() => setAppReady(true)}
        />
      )}
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SQLiteProvider databaseName={DB_NAME} onInit={migrateDbIfNeeded}>
          <DbHydrator>
            <AppShell />
          </DbHydrator>
        </SQLiteProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
