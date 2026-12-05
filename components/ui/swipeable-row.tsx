import React, { useRef } from "react";
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export interface SwipeAction {
  label: string;
  color: string;
  textColor?: string;
  icon?: React.ReactNode;
  onPress: () => void;
}

interface SwipeableRowProps {
  children: React.ReactNode;
  leftAction?: SwipeAction;
  rightAction?: SwipeAction;
  actionWidth?: number;
  disabled?: boolean;
}

/**
 * Lightweight horizontal swipe row built on React Native PanResponder + Animated.
 * Works across Expo Go, Android, iOS, and Web without extra native modules.
 * - Swipe right -> reveals `leftAction`
 * - Swipe left  -> reveals `rightAction`
 */
export function SwipeableRow({
  children,
  leftAction,
  rightAction,
  actionWidth = 86,
  disabled = false,
}: SwipeableRowProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const currentOffset = useRef(0);

  const snapTo = (toValue: number) => {
    currentOffset.current = toValue;
    Animated.spring(translateX, {
      toValue,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gestureState) => {
        if (disabled) return false;
        const isHorizontal =
          Math.abs(gestureState.dx) > 6 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.4;
        if (!isHorizontal) return false;
        if (gestureState.dx > 0 && !leftAction && currentOffset.current >= 0) {
          return false;
        }
        if (gestureState.dx < 0 && !rightAction && currentOffset.current <= 0) {
          return false;
        }
        return true;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_evt, gestureState) => {
        let nextX = currentOffset.current + gestureState.dx;
        const maxRight = leftAction ? actionWidth + 24 : 0;
        const maxLeft = rightAction ? -(actionWidth + 24) : 0;
        if (nextX > maxRight) nextX = maxRight;
        if (nextX < maxLeft) nextX = maxLeft;
        translateX.setValue(nextX);
      },
      onPanResponderRelease: (_evt, gestureState) => {
        const projected = currentOffset.current + gestureState.dx;
        if (leftAction && projected > actionWidth * 0.92) {
          snapTo(0);
          leftAction.onPress();
        } else if (rightAction && projected < -actionWidth * 0.92) {
          snapTo(0);
          rightAction.onPress();
        } else if (leftAction && projected > actionWidth * 0.4) {
          snapTo(actionWidth);
        } else if (rightAction && projected < -actionWidth * 0.4) {
          snapTo(-actionWidth);
        } else {
          snapTo(0);
        }
      },
      onPanResponderTerminate: () => {
        snapTo(0);
      },
    })
  ).current;

  const handleActionPress = (action: SwipeAction) => {
    snapTo(0);
    action.onPress();
  };

  return (
    <View style={styles.container}>
      {/* Background Action Buttons */}
      <View style={styles.actionsLayer}>
        {leftAction ? (
          <TouchableOpacity
            onPress={() => handleActionPress(leftAction)}
            activeOpacity={0.85}
            style={[
              styles.actionBtn,
              styles.leftBtn,
              { width: actionWidth, backgroundColor: leftAction.color },
            ]}
          >
            {leftAction.icon}
            <Text
              style={[
                styles.actionLabel,
                { color: leftAction.textColor ?? "#FFFFFF" },
              ]}
            >
              {leftAction.label}
            </Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}

        {rightAction ? (
          <TouchableOpacity
            onPress={() => handleActionPress(rightAction)}
            activeOpacity={0.85}
            style={[
              styles.actionBtn,
              styles.rightBtn,
              { width: actionWidth, backgroundColor: rightAction.color },
            ]}
          >
            {rightAction.icon}
            <Text
              style={[
                styles.actionLabel,
                { color: rightAction.textColor ?? "#FFFFFF" },
              ]}
            >
              {rightAction.label}
            </Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}
      </View>

      {/* Foreground Card */}
      <Animated.View
        {...panResponder.panHandlers}
        style={{ transform: [{ translateX }] }}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
    overflow: "hidden",
    borderRadius: 24,
    marginBottom: 10,
  },
  actionsLayer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "stretch",
  },
  actionBtn: {
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
  },
  leftBtn: {
    borderTopLeftRadius: 24,
    borderBottomLeftRadius: 24,
  },
  rightBtn: {
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: "800",
  },
});
