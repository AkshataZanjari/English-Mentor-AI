import React from "react";

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export function Textarea({ className = "", error, ...props }: TextareaProps) {
  return (
    <div className="w-full">
      <textarea
        className={`w-full p-3 rounded-xl bg-surface border ${
          error ? "border-danger focus:ring-danger/40" : "border-border focus:border-primary focus:ring-primary/40"
        } text-foreground placeholder-muted focus:outline-none focus:ring-2 transition-all ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}
