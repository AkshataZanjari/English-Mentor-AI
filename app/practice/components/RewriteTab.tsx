"use client";
import { useState } from "react";
import { useAuth, SignInButton } from "@clerk/nextjs";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { MicButton } from "@/components/ui/MicButton";
import { ToneType } from "../config";

export function RewriteTab() {
  const [text, setText] = useState("");
  const [tone, setTone] = useState<ToneType>("professional");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isLoaded, userId } = useAuth();

  const tones: { value: ToneType; label: string }[] = [
    { value: "casual", label: "Casual" },
    { value: "professional", label: "Professional" },
  ];

  async function rewriteTone() {
    if (!text.trim()) return;
    try {
      setLoading(true);
      setError(null);
      setResult("");

      const response = await fetch("/api/pos/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, tone }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Request failed");
      }
      setResult(payload.data.result || "No result returned.");
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }


  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!isLoaded) return <div className="animate-pulse h-32 bg-sidebar rounded-xl"></div>;
  if (!userId) {
    return (
      <Card className="text-center py-12 border-none shadow-none bg-transparent">
        <h2 className="text-xl font-semibold mb-2 text-foreground">Sign in to use Rewrite</h2>
        <p className="text-muted mb-6">Create an account to quickly rewrite your text professionally.</p>
        <SignInButton mode="modal">
          <Button variant="primary">Sign In</Button>
        </SignInButton>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-none shadow-sm">
        <div className="space-y-4">
          <div className="relative">
            <Textarea
              aria-label="Text to rewrite"
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type or speak a sentence to rewrite..."
              className="h-32 pr-12 pb-8 text-base border-border"
            />
            <MicButton text={text} onTextUpdate={setText} className="absolute right-2 top-2" />
            <div className="absolute right-3 bottom-2 text-xs text-muted">
              {text.length}/1000
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex w-full sm:w-auto bg-sidebar p-1 rounded-lg border border-border">
              {tones.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTone(t.value)}
                  className={`flex-1 sm:flex-none text-sm min-h-[44px] sm:min-h-[36px] px-6 rounded-md transition-colors ${
                    tone === t.value ? "bg-surface shadow-sm text-foreground font-medium" : "text-muted hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <Button onClick={rewriteTone} disabled={loading || !text.trim()} className="w-full sm:w-auto min-h-[44px]">
              {loading ? "Rewriting..." : "Rewrite"}
            </Button>
          </div>
          {error && <p className="text-danger text-sm">{error}</p>}
        </div>
      </Card>

      {result && (
        <Card className="bg-primary-soft border-none shadow-none">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-primary">Rewritten Text</h3>
              <Button 
                variant="ghost" 
                className="text-xs min-h-[36px] px-3 text-primary hover:text-primary-hover hover:bg-primary/10"
                onClick={handleCopy}
              >
                {copied ? "Copied!" : "Copy"}
              </Button>
            </div>
            <p className="text-lg text-foreground whitespace-pre-wrap">{result}</p>
          </div>
        </Card>
      )}
    </div>
  );
}
