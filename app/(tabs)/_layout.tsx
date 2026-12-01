import React, { useState } from "react";
import { Tabs } from "expo-router";
import {
  LayoutDashboard,
  ArrowLeftRight,
  HandCoins,
  Grid,
  Plus,
} from "lucide-react-native";
import { Platform, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { QuickLogModal } from "@/components/QuickLogModal";
import { useAppTheme } from "@/lib/theme";

interface TabBarProps {
  state: {
    index: number;
    routes: Array<{ key: string; name: string }>;
  };
  navigateToTab?: (routeKey: string) => void;
  emitter?: {
    emit: (options: {
      type: "tabPress";
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigation?: {
    emit: (event: {
      type: "tabPress";
      target: string;
      canPreventDefault: boolean;
    }) => { defaultPrevented: boolean };
    navigate: (name: string) => void;
  };
}

const VISIBLE_TABS: Record<
  string,
  {
    label: string;
    Icon: typeof LayoutDashboard;
  }
> = {
  index: { label: "Home", Icon: LayoutDashboard },
  debts: { label: "Debts", Icon: HandCoins },
  transactions: { label: "Activity", Icon: ArrowLeftRight },
  settings: { label: "More", Icon: Grid },
};

const TAB_ORDER = ["index", "debts", "transactions", "settings"];

function CleanTabBar({
  state,
  navigateToTab,
  emitter,
  navigation,
  onOpenQuickAdd,
}: TabBarProps & { onOpenQuickAdd: () => void }) {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const bottomPad =
    Platform.OS === "ios"
      ? Math.max(insets.bottom, 10)
      : Math.max(insets.bottom, 10);

  const visibleRoutes = TAB_ORDER.map((name) =>
    state.routes.find((r) => r.name === name)
  ).filter((r): r is { key: string; name: string } => Boolean(r));

  const leftRoutes = visibleRoutes.slice(0, 2);
  const rightRoutes = visibleRoutes.slice(2, 4);

  const renderTab = (route: { key: string; name: string }) => {
    const meta = VISIBLE_TABS[route.name];
    if (!meta) return null;
    const routeIndex = state.routes.findIndex((r) => r.key === route.key);
    const focused = state.index === routeIndex;
    const { Icon, label } = meta;

    return (
      <TouchableOpacity
        key={route.key}
        onPress={() => {
          const emitFn = emitter?.emit ?? navigation?.emit;
          const event = emitFn
            ? emitFn({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              })
            : { defaultPrevented: false };
          if (!focused && !event.defaultPrevented) {
            if (navigateToTab) {
              navigateToTab(route.key);
            } else {
              navigation?.navigate(route.name);
            }
          }
        }}
        activeOpacity={0.75}
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: 4,
        }}
      >
        <View
          style={{
            width: 46,
            height: 30,
            borderRadius: 15,
            overflow: "hidden",
            backgroundColor: focused ? theme.accent : "transparent",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon
            size={17}
            color={focused ? theme.accentText : "#A1A1AA"}
            strokeWidth={focused ? 2.6 : 2}
          />
        </View>
        <Text
          style={{
            fontSize: 10,
            fontWeight: focused ? "800" : "600",
            color: focused ? theme.accent : "#A1A1AA",
            marginTop: 2,
          }}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        paddingBottom: bottomPad,
        paddingTop: 4,
        backgroundColor: "transparent",
      }}
    >
      <View
        style={{
          backgroundColor: theme.navBg,
          borderColor: theme.navBorder,
          borderWidth: 1,
          borderRadius: 30,
          marginHorizontal: 14,
          paddingVertical: 8,
          paddingHorizontal: 10,
          flexDirection: "row",
          alignItems: "center",
          elevation: 16,
          shadowColor: "#000000",
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.28,
          shadowRadius: 12,
        }}
      >
        {leftRoutes.map(renderTab)}

        {/* Center + Quick Log Button */}
        <View style={{ width: 66, alignItems: "center", justifyContent: "center" }}>
          <TouchableOpacity
            onPress={onOpenQuickAdd}
            activeOpacity={0.85}
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: theme.accent,
              alignItems: "center",
              justifyContent: "center",
              marginTop: -24,
              borderWidth: 4,
              borderColor: theme.navBg,
              shadowColor: theme.accent,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.35,
              shadowRadius: 8,
              elevation: 8,
            }}
          >
            <Plus size={24} color={theme.accentText} strokeWidth={3} />
          </TouchableOpacity>
        </View>

        {rightRoutes.map(renderTab)}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const [quickAddVisible, setQuickAddVisible] = useState(false);

  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => (
          <CleanTabBar
            {...props}
            onOpenQuickAdd={() => setQuickAddVisible(true)}
          />
        )}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="debts" options={{ title: "Debts" }} />
        <Tabs.Screen name="transactions" options={{ title: "Activity" }} />
        <Tabs.Screen name="settings" options={{ title: "More" }} />
      </Tabs>

      <QuickLogModal
        visible={quickAddVisible}
        initialType="expense"
        onClose={() => setQuickAddVisible(false)}
      />
    </>
  );
}
