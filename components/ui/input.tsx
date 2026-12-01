import React from "react";
import { View, Text, TextInput, TextInputProps } from "react-native";
import { cn } from "@/lib/utils";
import { useAppTheme } from "@/lib/theme";

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export function Input({
  label,
  error,
  helperText,
  leftElement,
  rightElement,
  containerClassName,
  className,
  style,
  ...props
}: InputProps) {
  const theme = useAppTheme();

  return (
    <View className={cn("w-full mb-4", containerClassName)}>
      {label ? (
        <Text
          className="text-xs font-bold uppercase tracking-wider mb-1.5 ml-1"
          style={{ color: theme.text }}
        >
          {label}
        </Text>
      ) : null}
      <View
        className="flex-row items-center rounded-2xl px-4 py-3.5"
        style={{
          backgroundColor: theme.card,
          borderWidth: 1,
          borderColor: error ? "#E11D48" : theme.border,
        }}
      >
        {leftElement ? <View className="mr-2.5">{leftElement}</View> : null}
        <TextInput
          placeholderTextColor={theme.textFaint}
          style={[{ color: theme.text }, style]}
          className={cn("flex-1 text-base p-0 font-medium", className)}
          {...props}
        />
        {rightElement ? <View className="ml-2.5">{rightElement}</View> : null}
      </View>
      {error ? (
        <Text className="text-xs text-rose-500 mt-1 font-medium ml-1">{error}</Text>
      ) : helperText ? (
        <Text className="text-xs mt-1 ml-1" style={{ color: theme.textMuted }}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}
