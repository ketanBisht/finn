import React, { useState } from "react";
import { Tabs } from "expo-router";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Grid,
  Plus,
} from "lucide-react-native";
import { Platform, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { QuickLogModal } from "@/components/QuickLogModal";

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
  transactions: { label: "Activity", Icon: ArrowLeftRight },
  accounts: { label: "Accounts", Icon: Wallet },
  settings: { label: "More", Icon: Grid },
};

function CleanTabBar({
  state,
  navigateToTab,
  emitter,
  navigation,
  onOpenQuickAdd,
}: TabBarProps & { onOpenQuickAdd: () => void }) {
  const insets = useSafeAreaInsets();
  const bottomPad =
    Platform.OS === "ios"
      ? Math.max(insets.bottom, 10)
      : Math.max(insets.bottom, 8);

  const visibleRoutes = state.routes.filter((r) => VISIBLE_TABS[r.name]);
  const leftRoutes = visibleRoutes.slice(0, 2);
  const rightRoutes = visibleRoutes.slice(2, 4);

  const renderTab = (route: (typeof state.routes)[number]) => {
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
            width: 36,
            height: 28,
            borderRadius: 14,
            backgroundColor: focused ? "#FFC83B" : "transparent",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon
            size={17}
            color={focused ? "#121214" : "#A1A1AA"}
            strokeWidth={focused ? 2.6 : 2}
          />
        </View>
        <Text
          style={{
            fontSize: 10,
            fontWeight: focused ? "800" : "600",
            color: focused ? "#FFC83B" : "#A1A1AA",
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
      style={{
        backgroundColor: "#121214",
        borderTopColor: "#27272A",
        borderTopWidth: 1,
        paddingTop: 8,
        paddingBottom: bottomPad,
        paddingHorizontal: 10,
        flexDirection: "row",
        alignItems: "center",
        elevation: 14,
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
      }}
    >
      {leftRoutes.map(renderTab)}

      {/* Center + Quick Log Button */}
      <View style={{ width: 68, alignItems: "center", justifyContent: "center" }}>
        <TouchableOpacity
          onPress={onOpenQuickAdd}
          activeOpacity={0.85}
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: "#FFC83B",
            alignItems: "center",
            justifyContent: "center",
            marginTop: -22,
            borderWidth: 4,
            borderColor: "#121214",
            shadowColor: "#FFC83B",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.35,
            shadowRadius: 8,
            elevation: 8,
          }}
        >
          <Plus size={24} color="#121214" strokeWidth={3} />
        </TouchableOpacity>
      </View>

      {rightRoutes.map(renderTab)}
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
        <Tabs.Screen name="transactions" options={{ title: "Activity" }} />
        <Tabs.Screen name="accounts" options={{ title: "Accounts" }} />
        <Tabs.Screen name="settings" options={{ title: "More" }} />

        {/* Secondary screens kept as hidden routes */}
        <Tabs.Screen name="debts" options={{ href: null }} />
        <Tabs.Screen name="budgets" options={{ href: null }} />
        <Tabs.Screen name="calendar" options={{ href: null }} />
      </Tabs>

      <QuickLogModal
        visible={quickAddVisible}
        initialType="expense"
        onClose={() => setQuickAddVisible(false)}
      />
    </>
  );
}
