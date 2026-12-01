import React, { useRef } from "react";
import { PanResponder, View } from "react-native";
import { router } from "expo-router";

const TAB_ROUTES = [
  "/(tabs)",
  "/(tabs)/debts",
  "/(tabs)/transactions",
  "/(tabs)/settings",
] as const;

interface SwipeTabViewProps {
  tabIndex: 0 | 1 | 2 | 3;
  children: React.ReactNode;
}

/**
 * Wraps a tab screen so horizontal swipes smoothly switch to the adjacent tab:
 * Home (0) <-> Debts (1) <-> Activity (2) <-> More (3)
 */
export function SwipeTabView({ tabIndex, children }: SwipeTabViewProps) {
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, g) => {
        // Require a clear horizontal swipe so vertical scrolling is untouched
        return (
          Math.abs(g.dx) > 24 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 2.2
        );
      },
      onPanResponderRelease: (_evt, g) => {
        if (g.dx < -65 && tabIndex < TAB_ROUTES.length - 1) {
          router.navigate(TAB_ROUTES[tabIndex + 1]);
        } else if (g.dx > 65 && tabIndex > 0) {
          router.navigate(TAB_ROUTES[tabIndex - 1]);
        }
      },
    })
  ).current;

  return (
    <View style={{ flex: 1 }} {...panResponder.panHandlers}>
      {children}
    </View>
  );
}
