"use client";
import { useState, useEffect, useRef } from "react";
import { useAuth, SignInButton } from "@clerk/nextjs";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { MicButton } from "@/components/ui/MicButton";
import { Badge } from "@/components/ui/Badge";
import { ScenarioId, scenarioConfigs, ScenarioMessage, ScenarioReport } from "../config";
import { shouldShowCorrection } from "@/lib/pos/roleplay";

export function RoleplayTab() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("hr-interview");
  const { isLoaded, userId } = useAuth();

  if (!isLoaded) return <div className="animate-pulse h-32 bg-slate-800 rounded-xl"></div>;
  if (!userId) {
    return (
      <Card className="text-center py-12">
        <h2 className="text-xl font-semibold mb-2 text-slate-200">Sign in to use Roleplay AI</h2>
        <p className="text-slate-400 mb-6">Create an account to practice speaking in realistic scenarios.</p>
        <SignInButton mode="modal">
          <Button variant="primary">Sign In</Button>
        </SignInButton>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="scenario-select" className="text-sm font-semibold text-foreground">
          Scenario
        </label>
        <div className="relative">
          <select
            id="scenario-select"
            value={scenarioId}
            onChange={(e) => setScenarioId(e.target.value as ScenarioId)}
            className="w-full p-3 pr-10 rounded-xl bg-surface border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all appearance-none cursor-pointer"
          >
            {scenarioConfigs.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.title}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-muted">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          </div>
        </div>
        <p className="text-sm text-muted">
          {scenarioConfigs.find((s) => s.id === scenarioId)?.subtitle}
        </p>
      </div>
      <RoleplayInner key={scenarioId} scenarioId={scenarioId} />
    </div>
  );
}

function RoleplayInner({ scenarioId }: { scenarioId: ScenarioId }) {
  const activeScenario = scenarioConfigs.find((s) => s.id === scenarioId) || scenarioConfigs[0];
  const [messages, setMessages] = useState<ScenarioMessage[]>(() => [
    { id: crypto.randomUUID(), role: "assistant", text: activeScenario.starter }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ScenarioReport | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(textOverride?: string) {
    const text = (textOverride || input).trim();
    if (!text) return;
    
    const userMsg: ScenarioMessage = { id: crypto.randomUUID(), role: "user", text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setError(null);

    try {
      setLoading(true);
      const response = await fetch("/api/pos/roleplay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: activeScenario.id,
          action: "turn",
          messages: newMessages.map((m) => ({ role: m.role, text: m.text }))
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || "Failed to respond");
      
      const parsed = payload.data;
      const asstMsg: ScenarioMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        text: parsed.assistantReply,
        correction: parsed.correction,
        naturalAlternative: parsed.naturalAlternative,
        feedback: parsed.feedback,
      };
      setMessages((prev) => [...prev, asstMsg]);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function generateReport() {
    if (messages.length < 2) return;
    try {
      setReportLoading(true);
      setError(null);
      const response = await fetch("/api/pos/roleplay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: activeScenario.id,
          action: "report",
          messages: messages.map((m) => ({ role: m.role, text: m.text }))
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || "Failed to generate report");
      
      setReport(payload.data);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to generate report.");
    } finally {
      setReportLoading(false);
    }
  }

  return (
    <>
      <Card className="flex flex-col h-[60dvh] sm:h-[600px] border-none shadow-sm p-0 sm:p-0 overflow-hidden bg-surface">
        {/* Header Row */}
        <div className="flex justify-between items-center p-4 border-b border-border bg-sidebar">
          <h3 className="font-semibold text-foreground">{activeScenario.title}</h3>
          <Button variant="secondary" className="px-3 py-1.5 text-xs min-h-[44px] sm:min-h-[36px]" onClick={generateReport} disabled={reportLoading || messages.length < 2}>
            {reportLoading ? "Analyzing..." : "End & Grade"}
          </Button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-none">
          {messages.map((m, index) => (
            <div key={m.id} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
              <div className={`max-w-[85%] rounded-2xl p-3 sm:p-4 ${m.role === "user" ? "bg-primary text-white" : "bg-sidebar text-foreground"}`}>
                <p className="whitespace-pre-wrap text-sm sm:text-base">{m.text}</p>
              </div>
              {m.role === "assistant" && m.correction && (
                <div className="mt-2 ml-2 max-w-[85%] text-xs space-y-1">
                  {shouldShowCorrection(m.correction, messages, index) && (
                    <p className="text-muted">Grammar: <span className="text-danger font-medium">{m.correction}</span></p>
                  )}
                  {m.naturalAlternative && (
                    <p className="text-muted">Better: <span className="text-accent font-medium">{m.naturalAlternative}</span></p>
                  )}
                  {m.feedback && (
                    <p className="text-primary italic">&quot;{m.feedback}&quot;</p>
                  )}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-start">
              <div className="bg-sidebar text-muted rounded-2xl p-3 max-w-[85%] text-sm">Typing...</div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Suggestions Row */}
        {activeScenario.chips.length > 0 && messages[messages.length - 1]?.role === "assistant" && (
          <div className="flex gap-2 overflow-x-auto snap-x scrollbar-none px-4 pb-2">
            {activeScenario.chips.map((chip, i) => (
              <Button key={i} variant="outline" className="text-xs min-h-[44px] sm:min-h-[36px] sm:py-1 shrink-0 snap-start" onClick={() => sendMessage(chip)}>{chip}</Button>
            ))}
          </div>
        )}

        {/* Input Row */}
        <div className="p-4 border-t border-border bg-sidebar/50">
          <Textarea
            aria-label="Type your reply"
            maxLength={1000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your reply..."
            className="min-h-[4rem] text-base border-border bg-surface"
            rows={2}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
          />
          <div className="flex justify-between items-center mt-3">
            <div className="relative flex-1">
              {error && <p className="text-danger text-xs">{error}</p>}
            </div>
            <div className="flex items-center gap-2">
              <MicButton text={input} onTextUpdate={setInput} />
              <Button
                className="px-4 py-2 text-sm min-h-[44px] min-w-[70px]"
                onClick={() => sendMessage()}
                disabled={loading || !input.trim()}
              >
                Send
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {report && (
        <Card className="space-y-4 border-none shadow-sm bg-surface">
          <div className="flex items-center gap-3">
            <h3 className="text-xl font-bold text-foreground">Feedback Report</h3>
            <Badge variant="primary">Score: {report.toneScore}/10</Badge>
          </div>
          <p className="text-foreground">{report.overallFeedback}</p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-sidebar p-4 rounded-xl border border-border">
              <h4 className="text-sm font-semibold text-danger mb-2">Areas to Improve:</h4>
              <ul className="list-disc list-inside text-sm text-muted space-y-1">
                {report.mistakesSummary.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </div>
            <div className="bg-sidebar p-4 rounded-xl border border-border">
              <h4 className="text-sm font-semibold text-accent mb-2">Better Phrases to Use:</h4>
              <ul className="list-disc list-inside text-sm text-muted space-y-1">
                {report.betterPhrases.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </div>
          </div>
        </Card>
      )}
    </>
  );
}
