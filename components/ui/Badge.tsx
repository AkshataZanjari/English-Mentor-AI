import React from "react";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  variant?: "success" | "error" | "warning" | "neutral" | "primary" | "accent";
  className?: string;
}

export function Badge({ children, variant = "neutral", className = "", ...props }: BadgeProps) {
  const variants = {
    success: "bg-accent/10 text-[#2F8F7B] border border-accent/20",
    accent: "bg-accent/10 text-[#2F8F7B] border border-accent/20",
    error: "bg-danger/10 text-danger border border-danger/20",
    warning: "bg-warning/10 text-warning border border-warning/20",
    neutral: "bg-sidebar text-muted border border-border",
    primary: "bg-primary-soft text-primary border border-primary/20",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
