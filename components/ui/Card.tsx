import React from "react";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm text-foreground ${className}`}
    >
      {children}
    </div>
  );
}
