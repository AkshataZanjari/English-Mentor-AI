"use client";
import { useState } from "react";
import { useAuth, SignInButton } from "@clerk/nextjs";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { MicButton } from "@/components/ui/MicButton";

export function ReplyTab() {
  const [message, setMessage] = useState("");
  const [draftReply, setDraftReply] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [improvedReply, setImprovedReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isLoaded, userId } = useAuth();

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
      setSuggestions(payload.data.suggestions || []);
      setImprovedReply(payload.data.improvedReply || "");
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
      <Card className="text-center py-12 border-none shadow-none bg-transparent">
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
      <Card className="border-none shadow-sm">
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Message you received</label>
            <div className="relative">
              <Textarea
                aria-label="Message you received"
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Paste the email or message you received..."
                className="h-28 pr-12 text-base border-border"
              />
              <MicButton text={message} onTextUpdate={setMessage} className="absolute right-2 top-2" />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">What you want to say <span className="text-muted font-normal">(optional notes)</span></label>
            <div className="relative">
              <Textarea
                aria-label="Your draft reply (optional)"
                maxLength={1000}
                value={draftReply}
                onChange={(e) => setDraftReply(e.target.value)}
                placeholder="I want to say yes, tomorrow at 10am..."
                className="h-24 pr-12 text-base border-border"
              />
              <MicButton text={draftReply} onTextUpdate={setDraftReply} className="absolute right-2 top-2" />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row justify-end items-center">
            <Button onClick={generateReplies} disabled={loading || !message.trim()} className="w-full sm:w-auto min-h-[44px]">
              {loading ? "Generating..." : "Generate Replies"}
            </Button>
          </div>
          {error && <p className="text-danger text-sm">{error}</p>}
        </div>
      </Card>

      {(suggestions.length > 0 || improvedReply) && (
        <div className="space-y-4">
          {improvedReply && (
            <Card className="bg-primary-soft border-none shadow-sm">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-semibold text-primary">Improved Reply</h3>
                  <Button variant="ghost" className="text-xs min-h-[36px] px-3 text-primary hover:text-primary-hover hover:bg-primary/10" onClick={() => handleCopy(improvedReply, null)}>
                    {copiedImproved ? "Copied!" : "Copy"}
                  </Button>
                </div>
                <p className="text-lg text-foreground whitespace-pre-wrap">{improvedReply}</p>
              </div>
            </Card>
          )}
          
          {suggestions.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-semibold text-muted pl-1">Alternative Options</h3>
              <div className="grid gap-3">
                {suggestions.map((sug, i) => (
                  <Card key={i} className="bg-surface border border-border shadow-sm flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 !p-4">
                    <p className="text-foreground text-base whitespace-pre-wrap flex-1">{sug}</p>
                    <Button variant="ghost" className="text-xs shrink-0 self-end sm:self-auto min-h-[36px] px-3" onClick={() => handleCopy(sug, i)}>
                      {copiedIndex === i ? "Copied!" : "Copy"}
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
