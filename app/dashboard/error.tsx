"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex items-center justify-center p-8">
      <div className="bg-surface border border-border p-8 max-w-md w-full text-center space-y-4 rounded-xl shadow-sm text-foreground">
        <h2 className="text-2xl font-bold text-danger">Something went wrong!</h2>
        <p className="text-muted">
          We encountered an error loading your dashboard. If you are experiencing authentication issues, it may be due to your computer&apos;s clock being incorrect (clock skew).
        </p>
        <p className="text-muted font-mono text-sm break-words bg-sidebar p-2 rounded">
          {error.message}
        </p>
        <button
          onClick={() => reset()}
          className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-6 rounded-xl transition"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
