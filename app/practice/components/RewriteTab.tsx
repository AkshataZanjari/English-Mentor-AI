"use client";
import { useState, useEffect, useCallback } from "react";
import { useAuth, SignInButton } from "@clerk/nextjs";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { MicButton } from "@/components/ui/MicButton";
import { ToneType } from "../config";
import { History, Copy, Check, Sparkles } from "lucide-react";

interface PracticeItem {
  id: string;
  type: string;
  inputText: string;
  outputData: { result?: string; tone?: string };
  createdAt: string;
}

export function RewriteTab() {
  const [text, setText] = useState("");
  const [tone, setTone] = useState<ToneType>("professional");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<PracticeItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);
  const { isLoaded, userId } = useAuth();

  const tones: { value: ToneType; label: string }[] = [
    { value: "casual", label: "Casual" },
    { value: "professional", label: "Professional" },
  ];

  const fetchHistory = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await fetch("/api/practice/history?type=rewrite");
      if (res.ok) {
        const payload = await res.json();
        if (payload.success) setHistory(payload.data || []);
      }
    } catch (e) {
      console.warn("Failed to load rewrite history", e);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/practice/history?type=rewrite");
        if (res.ok && active) {
          const payload = await res.json();
          if (payload.success && active) setHistory(payload.data || []);
        }
      } catch (e) {
        console.warn("Failed to load rewrite history", e);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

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
      const rewritten = payload.data.result || "No result returned.";
      setResult(rewritten);

      // Save to persistent history
      await fetch("/api/practice/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "rewrite",
          inputText: text,
          outputData: { result: rewritten, tone },
        }),
      });
      fetchHistory();
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!isLoaded) return <div className="animate-pulse h-32 bg-sidebar rounded-xl"></div>;
  if (!userId) {
    return (
      <Card className="text-center py-12 border border-border shadow-none bg-surface">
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
      <Card className="border border-border shadow-sm bg-surface">
        <div className="space-y-4">
          <div className="relative">
            <Textarea
              aria-label="Text to rewrite"
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type or speak a sentence to rewrite into another tone..."
              className="h-32 pr-12 pb-8 text-base border-border bg-sidebar/50 focus:bg-surface"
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
                  className={`flex-1 sm:flex-none text-sm min-h-[40px] px-6 rounded-md transition-colors ${
                    tone === t.value
                      ? "bg-surface shadow-xs text-foreground font-medium"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {history.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() => setShowHistory((v) => !v)}
                  className="text-xs min-h-[40px] flex items-center gap-1.5"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>History ({history.length})</span>
                </Button>
              )}
              <Button
                variant="primary"
                onClick={rewriteTone}
                disabled={loading || !text.trim()}
                className="w-full sm:w-auto min-h-[40px]"
              >
                {loading ? "Rewriting..." : "Rewrite"}
              </Button>
            </div>
          </div>
          {error && <p className="text-danger text-sm">{error}</p>}
        </div>
      </Card>

      {result && (
        <Card className="bg-primary-soft/40 border border-primary/20 shadow-sm">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-semibold text-primary flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Rewritten Text ({tone})
              </h3>
              <Button
                variant="ghost"
                className="text-xs min-h-[36px] px-3 text-primary hover:text-primary-hover hover:bg-primary/10 flex items-center gap-1"
                onClick={handleCopy}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-accent" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied!" : "Copy"}</span>
              </Button>
            </div>
            <p className="text-lg text-foreground whitespace-pre-wrap leading-relaxed">{result}</p>
          </div>
        </Card>
      )}

      {/* History Drawer */}
      {showHistory && history.length > 0 && (
        <Card className="border border-border shadow-sm bg-surface space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">Past Rewrites</h3>
            </div>
            <button
              onClick={() => setShowHistory(false)}
              className="text-xs text-muted hover:text-foreground"
            >
              Close
            </button>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {history.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setText(item.inputText);
                  if (item.outputData?.result) setResult(item.outputData.result);
                  if (item.outputData?.tone) setTone(item.outputData.tone as ToneType);
                }}
                className="p-3 rounded-xl border border-border bg-sidebar/50 hover:bg-sidebar cursor-pointer transition-all space-y-1 text-left group"
              >
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span className="font-semibold text-primary uppercase">
                    {item.outputData?.tone || "Rewrite"}
                  </span>
                  <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-xs text-muted truncate">“{item.inputText}”</p>
                {item.outputData?.result && (
                  <p className="text-xs font-medium text-foreground line-clamp-2">
                    → {item.outputData.result}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
