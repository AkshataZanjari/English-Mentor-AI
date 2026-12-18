import { ReactNode } from "react";

export function PageContainer({
  children,
  className = "max-w-3xl",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full px-4 sm:px-6 py-6 sm:py-10 ${className}`}>
      {children}
    </div>
  );
}

