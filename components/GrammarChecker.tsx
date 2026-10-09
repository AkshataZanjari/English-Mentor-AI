"use client";
import { useState, useEffect, useRef } from "react";
import { useAuth, SignInButton } from "@clerk/nextjs";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { Badge } from "@/components/ui/Badge";

export interface GrammarResult {
  isCorrect: boolean;
  correctedSentence: string;
  mistakes: string[];
  explanation: string;
  rule?: string;
  similarExamples?: string[];
  practiceQuestion?: string;
  practiceAnswer?: string;
  score?: number;
  scoreExplanation?: string;
  saved?: boolean;
  warning?: string;
}

export default function GrammarChecker() {
  const [sentence, setSentence] = useState("");
  const [result, setResult] = useState<GrammarResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isLoaded, userId } = useAuth();
  const [sessionExpired, setSessionExpired] = useState(false);

  const prevUserId = useRef(userId);

  useEffect(() => {
    if (userId !== prevUserId.current) {
      setSentence("");
      setResult(null);
      setError(null);
      setShowDetails(false);
      setSessionExpired(false);
      prevUserId.current = userId;
    }
  }, [userId]);

  async function checkGrammar() {
    if (!sentence.trim()) return;
    setLoading(true);
    setError(null);
    setShowDetails(false);
    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const res = await fetch("/api/grammar-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sentence, timeZone }),
      });

      const data = await res.json();

      if (res.status === 401) {
        setSessionExpired(true);
        setResult(null);
        return;
      }

      if (!res.ok) {
        setError(data.error || "An error occurred while checking grammar.");
        setResult(null);
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error. Please try again.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {!isLoaded ? (
        <div className="animate-pulse h-32 bg-sidebar rounded-xl"></div>
      ) : (!userId || sessionExpired) ? (
        <div className="bg-surface border border-border p-6 rounded-xl shadow-sm text-center mb-6">
          <h2 className="text-xl font-bold text-foreground mb-2">Lexo AI</h2>
          <p className="text-muted mb-6">Write and speak English with confidence.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center text-sm text-foreground mb-6">
            <div className="flex items-center gap-2 justify-center"><span className="text-accent">✓</span> Instant corrections</div>
            <div className="flex items-center gap-2 justify-center"><span className="text-accent">✓</span> Explanations of the rule</div>
            <div className="flex items-center gap-2 justify-center"><span className="text-accent">✓</span> Progress tracking</div>
          </div>
          <SignInButton mode="modal">
            <Button variant="primary">Sign up</Button>
          </SignInButton>
        </div>
      ) : null}

      <Card className="border-none shadow-sm">
        <div className="space-y-4">
          <Textarea
            aria-label="Sentence to check"
            value={sentence}
            onChange={(e) => setSentence(e.target.value)}
            placeholder="Type any English sentence..."
            className="h-24 sm:h-32 min-h-[6rem] text-base border-border"
            maxLength={1000}
          />
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <span className="text-xs text-muted w-full sm:w-auto text-right sm:text-left">{sentence.length}/1000</span>
            <Button onClick={checkGrammar} disabled={loading || !sentence.trim()} className="w-full sm:w-auto disabled:opacity-70 disabled:text-muted min-h-[44px]">
              {loading ? "Checking..." : "Check Grammar"}
            </Button>
          </div>
          {error && (
            <p className="text-danger text-sm" role="alert">{error}</p>
          )}
        </div>
      </Card>

      {result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="space-y-4 border-none shadow-sm bg-surface">
            <div className="flex items-center gap-3 flex-wrap">
              <Badge variant={result.isCorrect ? "success" : "error"} className="text-sm px-3 py-1">
                {result.isCorrect ? "✓ Correct" : "✗ Needs Work"}
              </Badge>
              {result.score !== undefined && (
                <Badge variant="neutral">Score: {result.score}/100</Badge>
              )}
              {result.warning && (
                <Badge variant="warning" className="text-xs px-2 py-0.5" title={result.warning}>
                  ⚠️ Not Saved
                </Badge>
              )}
            </div>

            <div className="bg-primary-soft p-4 rounded-xl border border-primary/10">
              <h3 className="text-sm font-semibold text-primary mb-1">Corrected Sentence:</h3>
              <p className="text-lg font-medium text-foreground">{result.correctedSentence}</p>
            </div>

            <Button
              variant="ghost"
              className="w-full justify-between min-h-[44px]"
              onClick={() => setShowDetails(!showDetails)}
              aria-expanded={showDetails}
            >
              {showDetails ? "Hide Details" : "Show Details"}
              <span className="text-xs">{showDetails ? "▲" : "▼"}</span>
            </Button>

            <AnimatePresence>
              {showDetails && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden space-y-4 pt-2"
                >
                  {result.mistakes?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-muted mb-1">Mistakes:</h4>
                      <ul className="list-disc list-inside text-sm text-foreground">
                        {result.mistakes.map((m, i) => <li key={i}>{m}</li>)}
                      </ul>
                    </div>
                  )}

                  <div>
                    <h4 className="text-sm font-semibold text-muted mb-1">Explanation:</h4>
                    <p className="text-sm text-foreground">{result.explanation}</p>
                  </div>

                  {result.rule && (
                    <div>
                      <h4 className="text-sm font-semibold text-muted mb-1">Rule:</h4>
                      <p className="text-sm text-foreground">{result.rule}</p>
                    </div>
                  )}

                  {(result.similarExamples?.length ?? 0) > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-muted mb-1">Examples:</h4>
                      <ul className="list-disc list-inside text-sm text-foreground">
                        {result.similarExamples!.map((ex, i) => <li key={i}>{ex}</li>)}
                      </ul>
                    </div>
                  )}

                  {result.practiceQuestion && (
                    <div className="bg-sidebar border border-border p-3 rounded-lg mt-2">
                      <h4 className="text-sm font-semibold text-primary mb-1">Practice:</h4>
                      <p className="text-sm text-foreground">{result.practiceQuestion}</p>
                      <p className="text-xs text-muted mt-2">Answer: {result.practiceAnswer}</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
