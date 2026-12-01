import React from "react";
import { Text, TextProps } from "react-native";
import { cn, formatCurrencyFromPaise } from "@/lib/utils";
import { useAppTheme } from "@/lib/theme";

interface TypographyProps extends TextProps {
  children: React.ReactNode;
  className?: string;
}

export function Heading({ children, className, style, ...props }: TypographyProps) {
  const theme = useAppTheme();
  return (
    <Text
      className={cn("text-2xl font-black tracking-tight", className)}
      style={[{ color: theme.text }, style]}
      {...props}
    >
      {children}
    </Text>
  );
}

export function Subheading({ children, className, style, ...props }: TypographyProps) {
  const theme = useAppTheme();
  return (
    <Text
      className={cn("text-lg font-bold", className)}
      style={[{ color: theme.text }, style]}
      {...props}
    >
      {children}
    </Text>
  );
}

export function Body({ children, className, style, ...props }: TypographyProps) {
  const theme = useAppTheme();
  return (
    <Text
      className={cn("text-base", className)}
      style={[{ color: theme.textMuted }, style]}
      {...props}
    >
      {children}
    </Text>
  );
}

export function Caption({ children, className, style, ...props }: TypographyProps) {
  const theme = useAppTheme();
  return (
    <Text
      className={cn("text-[11px] font-bold tracking-wider uppercase", className)}
      style={[{ color: theme.textMuted }, style]}
      {...props}
    >
      {children}
    </Text>
  );
}

interface FinancialAmountProps extends TextProps {
  amountPaise: number;
  type?: "income" | "expense" | "neutral";
  showDecimals?: boolean;
  prefix?: string;
  className?: string;
}

export function FinancialAmount({
  amountPaise,
  type = "neutral",
  showDecimals = true,
  prefix,
  className,
  style,
  ...props
}: FinancialAmountProps) {
  const theme = useAppTheme();
  const formatted = formatCurrencyFromPaise(Math.abs(amountPaise), {
    showDecimals,
  });

  const sign =
    prefix !== undefined
      ? prefix
      : type === "income"
      ? "+"
      : type === "expense"
      ? "-"
      : "";

  const resolvedColor =
    type === "income"
      ? theme.income
      : type === "expense"
      ? theme.expense
      : theme.text;

  return (
    <Text
      className={cn("font-black text-base tracking-tight", className)}
      style={[{ color: resolvedColor, opacity: 1 }, style]}
      {...props}
    >
      {sign}
      {formatted}
    </Text>
  );
}
