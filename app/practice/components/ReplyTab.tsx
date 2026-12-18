"use client";
import { useState, useEffect, useCallback } from "react";
import { useAuth, SignInButton } from "@clerk/nextjs";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { MicButton } from "@/components/ui/MicButton";
import { History, Copy, Check, Sparkles } from "lucide-react";

interface ReplyHistoryItem {
  id: string;
  inputText: string;
  outputData: {
    improvedReply?: string;
    suggestions?: string[];
    draftReply?: string;
  };
  createdAt: string;
}

export function ReplyTab() {
  const [message, setMessage] = useState("");
  const [draftReply, setDraftReply] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [improvedReply, setImprovedReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<ReplyHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const { isLoaded, userId } = useAuth();

  const fetchHistory = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await fetch("/api/practice/history?type=reply");
      if (res.ok) {
        const payload = await res.json();
        if (payload.success) setHistory(payload.data || []);
      }
    } catch (e) {
      console.warn("Failed to load reply history", e);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/practice/history?type=reply");
        if (res.ok && active) {
          const payload = await res.json();
          if (payload.success && active) setHistory(payload.data || []);
        }
      } catch (e) {
        console.warn("Failed to load reply history", e);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  async function generateReplies() {
    if (!message.trim()) return;
    try {
      setLoading(true);
      setError(null);
      setSuggestions([]);
      setImprovedReply("");

      const response = await fetch("/api/pos/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, draftReply }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Request failed");
      }
      const newSuggestions = payload.data.suggestions || [];
      const newImproved = payload.data.improvedReply || "";
      setSuggestions(newSuggestions);
      setImprovedReply(newImproved);

      // Save to persistent history
      await fetch("/api/practice/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "reply",
          inputText: message,
          outputData: {
            improvedReply: newImproved,
            suggestions: newSuggestions,
            draftReply,
          },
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

  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedImproved, setCopiedImproved] = useState(false);

  async function handleCopy(text: string, index: number | null) {
    await navigator.clipboard.writeText(text);
    if (index === null) {
      setCopiedImproved(true);
      setTimeout(() => setCopiedImproved(false), 2000);
    } else {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    }
  }

  if (!isLoaded) return <div className="animate-pulse h-32 bg-sidebar rounded-xl"></div>;
  if (!userId) {
    return (
      <Card className="text-center py-12 border border-border shadow-none bg-surface">
        <h2 className="text-xl font-semibold mb-2 text-foreground">Sign in to use Reply</h2>
        <p className="text-muted mb-6">Create an account to generate professional replies to emails and messages.</p>
        <SignInButton mode="modal">
          <Button variant="primary">Sign In</Button>
        </SignInButton>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border border-border shadow-sm bg-surface">
        <div className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">
              Message you received
            </label>
            <div className="relative">
              <Textarea
                aria-label="Message you received"
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Paste the email or message you received..."
                className="h-28 pr-12 text-base border-border bg-sidebar/50 focus:bg-surface"
              />
              <MicButton text={message} onTextUpdate={setMessage} className="absolute right-2 top-2" />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">
              What you want to say <span className="text-muted font-normal">(optional notes)</span>
            </label>
            <div className="relative">
              <Textarea
                aria-label="Your draft reply (optional)"
                maxLength={1000}
                value={draftReply}
                onChange={(e) => setDraftReply(e.target.value)}
                placeholder="e.g. Yes, available tomorrow at 10 AM, will bring my laptop..."
                className="h-24 pr-12 text-base border-border bg-sidebar/50 focus:bg-surface"
              />
              <MicButton text={draftReply} onTextUpdate={setDraftReply} className="absolute right-2 top-2" />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
            <div>
              {history.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() => setShowHistory((v) => !v)}
                  className="text-xs min-h-[40px] flex items-center gap-1.5"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Reply History ({history.length})</span>
                </Button>
              )}
            </div>
            <Button
              variant="primary"
              onClick={generateReplies}
              disabled={loading || !message.trim()}
              className="w-full sm:w-auto min-h-[40px]"
            >
              {loading ? "Generating..." : "Generate Replies"}
            </Button>
          </div>
          {error && <p className="text-danger text-sm">{error}</p>}
        </div>
      </Card>

      {(suggestions.length > 0 || improvedReply) && (
        <div className="space-y-4">
          {improvedReply && (
            <Card className="bg-primary-soft/40 border border-primary/20 shadow-sm">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-semibold text-primary flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> Recommended Professional Reply
                  </h3>
                  <Button
                    variant="ghost"
                    className="text-xs min-h-[36px] px-3 text-primary hover:text-primary-hover hover:bg-primary/10 flex items-center gap-1"
                    onClick={() => handleCopy(improvedReply, null)}
                  >
                    {copiedImproved ? <Check className="w-3.5 h-3.5 text-accent" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedImproved ? "Copied!" : "Copy"}</span>
                  </Button>
                </div>
                <p className="text-base text-foreground whitespace-pre-wrap leading-relaxed">{improvedReply}</p>
              </div>
            </Card>
          )}

          {suggestions.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-semibold text-muted pl-1">Alternative Options</h3>
              <div className="grid gap-3">
                {suggestions.map((sug, i) => (
                  <Card key={i} className="bg-surface border border-border shadow-xs flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 !p-4">
                    <p className="text-foreground text-sm sm:text-base whitespace-pre-wrap flex-1">{sug}</p>
                    <Button
                      variant="ghost"
                      className="text-xs shrink-0 self-end sm:self-auto min-h-[36px] px-3"
                      onClick={() => handleCopy(sug, i)}
                    >
                      {copiedIndex === i ? "Copied!" : "Copy"}
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* History Drawer */}
      {showHistory && history.length > 0 && (
        <Card className="border border-border shadow-sm bg-surface space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">Past Smart Replies</h3>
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
                  setMessage(item.inputText);
                  if (item.outputData?.draftReply) setDraftReply(item.outputData.draftReply);
                  if (item.outputData?.improvedReply) setImprovedReply(item.outputData.improvedReply);
                  if (item.outputData?.suggestions) setSuggestions(item.outputData.suggestions);
                }}
                className="p-3 rounded-xl border border-border bg-sidebar/50 hover:bg-sidebar cursor-pointer transition-all space-y-1 text-left group"
              >
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span className="font-semibold text-primary uppercase">Received Message</span>
                  <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-xs text-muted truncate">“{item.inputText}”</p>
                {item.outputData?.improvedReply && (
                  <p className="text-xs font-medium text-foreground line-clamp-2">
                    → {item.outputData.improvedReply}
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
