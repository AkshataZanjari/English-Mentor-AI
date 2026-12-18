"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth, SignInButton } from "@clerk/nextjs";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { MicButton } from "@/components/ui/MicButton";
import { Badge } from "@/components/ui/Badge";
import {
  ScenarioId,
  scenarioConfigs,
  ScenarioMessage,
  ScenarioReport,
} from "../config";
import { shouldShowCorrection } from "@/lib/pos/roleplay";
import {
  MessageSquare,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Search,
  Sparkles,
  Bot,
  User,
  PanelLeftClose,
  PanelLeftOpen,
  Award,
  ChevronRight,
  RefreshCw,
  Send,
  X,
  Share2,
  Briefcase,
  Mail,
  FileText,
  GraduationCap,
  Users,
  Target,
} from "lucide-react";

interface SavedSessionSummary {
  id: string;
  scenarioId: ScenarioId;
  scenarioTitle: string;
  title: string;
  toneScore?: number | null;
  report?: ScenarioReport | null;
  messageCount: number;
  lastMessage: string;
  createdAt: string;
  updatedAt: string;
}

export function RoleplayTab({ initialSessionId }: { initialSessionId?: string | null }) {
  const { isLoaded, userId } = useAuth();
  const [sessions, setSessions] = useState<SavedSessionSummary[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(initialSessionId || null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [scenarioId, setScenarioId] = useState<ScenarioId>("hr-interview");
  const activeScenario =
    scenarioConfigs.find((s) => s.id === scenarioId) || scenarioConfigs[0];

  const [messages, setMessages] = useState<ScenarioMessage[]>(() => [
    { id: crypto.randomUUID(), role: "assistant", text: activeScenario.starter },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ScenarioReport | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showScenarioModal, setShowScenarioModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedTranscript, setCopiedTranscript] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Show a temporary toast notification
  const notify = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Fetch all saved roleplay sessions
  const fetchSessions = useCallback(async () => {
    if (!userId) return;
    try {
      setSessionsLoading(true);
      const res = await fetch("/api/pos/roleplay/sessions");
      if (res.ok) {
        const payload = await res.json();
        if (payload.success) {
          setSessions(payload.data || []);
        }
      }
    } catch (e) {
      console.warn("Error fetching sessions:", e);
    } finally {
      setSessionsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/pos/roleplay/sessions");
        if (res.ok && active) {
          const payload = await res.json();
          if (payload.success && active) {
            setSessions(payload.data || []);
          }
        }
      } catch (e) {
        console.warn("Error fetching sessions:", e);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  // Load a specific session
  const loadSession = useCallback(async (sessionId: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/pos/roleplay/sessions/${sessionId}`);
      if (!res.ok) throw new Error("Failed to load session");
      const payload = await res.json();
      if (payload.success && payload.data) {
        const s = payload.data;
        setActiveSessionId(s.id);
        setScenarioId((s.scenarioId as ScenarioId) || "hr-interview");
        setMessages(
          s.messages.map((m: {
            id?: string;
            role: "assistant" | "user";
            text: string;
            correction?: string | null;
            naturalAlternative?: string | null;
            feedback?: string | null;
          }) => ({
            id: m.id || crypto.randomUUID(),
            role: m.role,
            text: m.text,
            correction: m.correction || undefined,
            naturalAlternative: m.naturalAlternative || undefined,
            feedback: m.feedback || undefined,
          }))
        );
        if (s.report) {
          setReport(s.report);
        } else {
          setReport(null);
        }
      }
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to load session");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialSessionId) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/pos/roleplay/sessions/${initialSessionId}`);
        if (!res.ok) throw new Error("Failed to load session");
        const payload = await res.json();
        if (payload.success && payload.data && active) {
          const s = payload.data;
          setActiveSessionId(s.id);
          setScenarioId((s.scenarioId as ScenarioId) || "hr-interview");
          setMessages(
            s.messages.map((m: {
              id?: string;
              role: "assistant" | "user";
              text: string;
              correction?: string | null;
              naturalAlternative?: string | null;
              feedback?: string | null;
            }) => ({
              id: m.id || crypto.randomUUID(),
              role: m.role,
              text: m.text,
              correction: m.correction || undefined,
              naturalAlternative: m.naturalAlternative || undefined,
              feedback: m.feedback || undefined,
            }))
          );
          setReport(s.report || null);
        }
      } catch (err: unknown) {
        if (active) {
          const e = err as Error;
          setError(e.message || "Failed to load session");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [initialSessionId]);

  // Scroll to bottom on message update
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Text to speech helper
  function toggleSpeech(messageId: string, text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (playingMessageId === messageId) {
      window.speechSynthesis.cancel();
      setPlayingMessageId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.95;
    utterance.onend = () => setPlayingMessageId(null);
    utterance.onerror = () => setPlayingMessageId(null);
    setPlayingMessageId(messageId);
    window.speechSynthesis.speak(utterance);
  }

  // Save session to backend
  async function persistSession(
    updatedMessages: ScenarioMessage[],
    updatedReport?: ScenarioReport | null,
    targetScenarioId = scenarioId
  ) {
    if (!userId) return null;
    try {
      const sc =
        scenarioConfigs.find((s) => s.id === targetScenarioId) ||
        scenarioConfigs[0];
      const res = await fetch("/api/pos/roleplay/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeSessionId || undefined,
          scenarioId: sc.id,
          scenarioTitle: sc.title,
          messages: updatedMessages,
          report: updatedReport !== undefined ? updatedReport : report,
          toneScore: updatedReport?.toneScore ?? report?.toneScore ?? null,
        }),
      });

      if (res.ok) {
        const payload = await res.json();
        if (payload.success && payload.data) {
          setActiveSessionId(payload.data.id);
          fetchSessions();
          return payload.data.id;
        }
      }
    } catch (e) {
      console.warn("Failed to auto-save session:", e);
    }
    return null;
  }

  // Start a fresh new session
  function startNewSession(newScenarioId?: ScenarioId) {
    const scId = newScenarioId || scenarioId;
    const sc = scenarioConfigs.find((s) => s.id === scId) || scenarioConfigs[0];

    if (typeof window !== "undefined") {
      window.speechSynthesis?.cancel();
      window.history.replaceState(null, "", "/practice/roleplay");
    }

    setPlayingMessageId(null);
    setActiveSessionId(null);
    setScenarioId(sc.id);
    setMessages([
      { id: crypto.randomUUID(), role: "assistant", text: sc.starter },
    ]);
    setInput("");
    setError(null);
    setReport(null);
    setShowReportModal(false);
    setShowScenarioModal(false);
    notify(`Started new role-play: ${sc.title}`);

    setTimeout(() => {
      textareaRef.current?.focus();
    }, 150);
  }

  // Delete a session
  async function handleDeleteSession(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this session?")) return;

    try {
      const res = await fetch(`/api/pos/roleplay/sessions/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.id !== id));
        if (activeSessionId === id) {
          startNewSession();
        }
      }
    } catch (err) {
      console.error("Failed to delete session:", err);
    }
  }

  // Send message
  async function sendMessage(textOverride?: string) {
    const text = (textOverride || input).trim();
    if (!text || loading) return;

    const userMsg: ScenarioMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text,
    };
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
          messages: newMessages.map((m) => ({ role: m.role, text: m.text })),
          sessionId: activeSessionId || undefined,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Failed to respond");
      }

      const parsed = payload.data;
      const asstMsg: ScenarioMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        text: parsed.assistantReply,
        correction: parsed.correction,
        naturalAlternative: parsed.naturalAlternative,
        feedback: parsed.feedback,
      };

      const finalMessages = [...newMessages, asstMsg];
      setMessages(finalMessages);

      // Auto-save to persistent history
      await persistSession(finalMessages, report);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  // Generate Report
  async function generateReport() {
    if (messages.length < 2 || reportLoading) return;
    try {
      setReportLoading(true);
      setError(null);
      const response = await fetch("/api/pos/roleplay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: activeScenario.id,
          action: "report",
          messages: messages.map((m) => ({ role: m.role, text: m.text })),
          sessionId: activeSessionId || undefined,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Failed to generate report");
      }

      const reportData: ScenarioReport = payload.data;
      setReport(reportData);
      setShowReportModal(true);

      // Save report with session
      await persistSession(messages, reportData);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to generate report.");
    } finally {
      setReportLoading(false);
    }
  }

  // Copy transcript
  async function copyTranscript() {
    const transcript = messages
      .map(
        (m) =>
          `[${m.role.toUpperCase()}]: ${m.text}${
            m.correction ? `\n(Correction: ${m.correction})` : ""
          }${
            m.naturalAlternative ? `\n(Better: ${m.naturalAlternative})` : ""
          }`
      )
      .join("\n\n");
    await navigator.clipboard.writeText(transcript);
    setCopiedTranscript(true);
    setTimeout(() => setCopiedTranscript(false), 2000);
  }

  // Copy individual message
  async function copyMessage(text: string, id: string) {
    await navigator.clipboard.writeText(text);
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  }

  const getScenarioIcon = (id: ScenarioId) => {
    switch (id) {
      case "hr-interview":
        return <Briefcase className="w-5 h-5 text-primary" />;
      case "manager-project":
        return <Target className="w-5 h-5 text-accent" />;
      case "formal-emails":
        return <Mail className="w-5 h-5 text-primary" />;
      case "cover-letter":
        return <FileText className="w-5 h-5 text-accent" />;
      case "resume-bullet":
        return <FileText className="w-5 h-5 text-primary" />;
      case "sop":
        return <GraduationCap className="w-5 h-5 text-accent" />;
      case "interview-answer":
        return <Award className="w-5 h-5 text-primary" />;
      case "gd-practice":
        return <Users className="w-5 h-5 text-accent" />;
      default:
        return <MessageSquare className="w-5 h-5 text-primary" />;
    }
  };

  const filteredSessions = sessions.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.scenarioTitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isLoaded) {
    return <div className="animate-pulse h-96 bg-sidebar rounded-2xl"></div>;
  }

  if (!userId) {
    return (
      <Card className="text-center py-16 border border-border shadow-sm bg-surface">
        <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
          <MessageSquare className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold mb-2 text-foreground">Sign in to Practice Role-play</h2>
        <p className="text-muted mb-6 max-w-md mx-auto">
          Practice speaking English in real-world scenarios, review previous sessions, and build conversational fluency.
        </p>
        <SignInButton mode="modal">
          <Button variant="primary" className="px-6 py-2.5">Sign In to Continue</Button>
        </SignInButton>
      </Card>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[82dvh] min-h-[640px] max-h-[900px] w-full relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-foreground text-background text-xs font-semibold px-4 py-2 rounded-full shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-top duration-200">
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ChatGPT-style History Sidebar */}
      <div
        className={`${
          sidebarOpen ? "flex" : "hidden"
        } lg:flex flex-col w-full lg:w-80 shrink-0 bg-surface border border-border rounded-2xl shadow-sm overflow-hidden transition-all duration-200 z-20`}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-border bg-sidebar/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            <span className="font-semibold text-foreground text-sm">Roleplay History</span>
            <Badge variant="primary" className="text-xs px-2 py-0.5">
              {sessions.length}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden p-1.5 h-auto text-muted"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* New Session Button - Opens Scenario Modal or Creates New Roleplay */}
        <div className="p-3 border-b border-border">
          <Button
            variant="primary"
            className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-semibold shadow-sm hover:shadow transition-all"
            onClick={() => {
              setShowScenarioModal(true);
              if (window.innerWidth < 1024) setSidebarOpen(false);
            }}
          >
            <Plus className="w-4 h-4" />
            Add Role-play
          </Button>
        </div>

        {/* Search Input */}
        {sessions.length > 3 && (
          <div className="px-3 py-2 border-b border-border">
            <div className="relative">
              <Search className="w-4 h-4 text-muted absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search past chats..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-sidebar pl-9 pr-3 py-1.5 text-xs rounded-lg border border-border text-foreground placeholder:text-muted focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        )}

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5 scrollbar-thin">
          {sessionsLoading && sessions.length === 0 ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-sidebar animate-pulse rounded-xl" />
              ))}
            </div>
          ) : filteredSessions.length > 0 ? (
            filteredSessions.map((s) => {
              const isActive = activeSessionId === s.id;
              return (
                <div
                  key={s.id}
                  onClick={() => {
                    loadSession(s.id);
                    if (window.innerWidth < 1024) setSidebarOpen(false);
                  }}
                  className={`group relative p-3 rounded-xl cursor-pointer border transition-all text-left ${
                    isActive
                      ? "bg-primary-soft/50 border-primary/40 shadow-sm"
                      : "bg-sidebar/40 hover:bg-sidebar border-transparent hover:border-border"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-primary truncate">
                      {s.scenarioTitle}
                    </span>
                    <button
                      onClick={(e) => handleDeleteSession(s.id, e)}
                      title="Delete chat"
                      className="opacity-0 group-hover:opacity-100 p-1 text-muted hover:text-danger rounded transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs font-medium text-foreground line-clamp-1 mt-0.5">
                    {s.title}
                  </p>

                  <div className="flex items-center justify-between mt-2 text-[11px] text-muted">
                    <span>
                      {new Date(s.updatedAt || s.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {s.toneScore !== null && s.toneScore !== undefined && (
                        <span className="font-semibold text-accent">
                          Score: {s.toneScore}/10
                        </span>
                      )}
                      <span className="text-muted/60">
                        {s.messageCount} msg{s.messageCount !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-10 px-4 text-muted">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-xs font-medium">No previous roleplays yet</p>
              <p className="text-[11px] mt-1 opacity-70">
                Chats will be saved here automatically as you practice.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Main Roleplay Canvas */}
      <div className="flex-1 flex flex-col h-full bg-surface border border-border rounded-2xl shadow-sm overflow-hidden relative">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-border bg-sidebar/70 gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {/* Toggle History Sidebar button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSidebarOpen((v) => !v)}
              className="px-2.5 py-1.5 text-xs text-muted hover:text-foreground shrink-0"
              title={sidebarOpen ? "Hide History" : "Show History"}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <div className="flex items-center gap-1.5">
                  <PanelLeftOpen className="w-4 h-4 text-primary" />
                  <span className="hidden sm:inline">History</span>
                  {sessions.length > 0 && (
                    <span className="bg-primary text-white text-[10px] px-1.5 py-0.2 rounded-full">
                      {sessions.length}
                    </span>
                  )}
                </div>
              )}
            </Button>

            {/* "+ New" Header Button */}
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowScenarioModal(true)}
              className="text-xs px-2.5 py-1.5 font-semibold flex items-center gap-1 shrink-0"
              title="Add / Switch Role-play Scenario"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add Role-play</span>
            </Button>

            {/* Scenario Selector Dropdown */}
            <div className="relative min-w-0">
              <select
                id="roleplay-scenario-dropdown"
                value={scenarioId}
                onChange={(e) => {
                  const newId = e.target.value as ScenarioId;
                  startNewSession(newId);
                }}
                className="w-full sm:max-w-xs text-xs sm:text-sm font-semibold py-1.5 pl-3 pr-8 rounded-xl bg-surface border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 truncate cursor-pointer"
              >
                {scenarioConfigs.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.title} ({sc.toneLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {report && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowReportModal(true)}
                className="text-xs px-2.5 py-1.5 flex items-center gap-1.5 border-accent/40 text-accent bg-accent/5 hover:bg-accent/10"
              >
                <Award className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Score:</span> {report.toneScore}/10
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={copyTranscript}
              className="text-xs px-2.5 py-1.5 text-muted hover:text-foreground"
              title="Copy conversation transcript"
            >
              {copiedTranscript ? (
                <Check className="w-4 h-4 text-accent" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              className="text-xs font-semibold px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 border-primary/20"
              onClick={generateReport}
              disabled={reportLoading || messages.length < 2}
            >
              {reportLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Award className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline ml-1">
                {reportLoading ? "Grading..." : "End & Grade"}
              </span>
            </Button>
          </div>
        </div>

        {/* Scenario Persona Badge Info */}
        <div className="bg-primary-soft/30 px-4 py-2 border-b border-border/60 flex items-center justify-between text-xs text-muted">
          <div className="flex items-center gap-2 truncate">
            <span className="font-semibold text-primary">{activeScenario.toneLabel} Tone:</span>
            <span className="truncate">{activeScenario.role}</span>
          </div>
          <button
            onClick={() => setShowScenarioModal(true)}
            className="text-primary hover:underline text-[11px] font-medium shrink-0 ml-2"
          >
            Change Scenario
          </button>
        </div>

        {/* Conversation Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 scrollbar-thin">
          {messages.map((m, index) => {
            const isUser = m.role === "user";
            const isPlaying = playingMessageId === m.id;

            return (
              <div
                key={m.id}
                className={`flex gap-3 sm:gap-4 ${
                  isUser ? "flex-row-reverse" : "flex-row"
                } items-start max-w-3xl ${isUser ? "ml-auto" : "mr-auto"}`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-white shadow-sm ${
                    isUser
                      ? "bg-gradient-to-tr from-primary to-accent"
                      : "bg-gradient-to-tr from-slate-700 to-slate-900 border border-border"
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-primary" />}
                </div>

                {/* Message Bubble & Feedbacks */}
                <div className={`space-y-2 max-w-[85%] sm:max-w-[78%]`}>
                  <div
                    className={`p-3.5 sm:p-4 rounded-2xl text-sm sm:text-base leading-relaxed shadow-sm transition-all relative group ${
                      isUser
                        ? "bg-primary text-white rounded-tr-none font-normal"
                        : "bg-sidebar border border-border text-foreground rounded-tl-none"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.text}</p>

                    {/* Action bar for Assistant messages */}
                    {!isUser && (
                      <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border/50 text-xs text-muted">
                        <button
                          onClick={() => toggleSpeech(m.id, m.text)}
                          className={`flex items-center gap-1 hover:text-primary transition-colors ${
                            isPlaying ? "text-primary font-semibold animate-pulse" : ""
                          }`}
                          title={isPlaying ? "Stop audio" : "Listen to pronunciation"}
                        >
                          {isPlaying ? (
                            <>
                              <VolumeX className="w-3.5 h-3.5" />
                              <span>Stop</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Listen</span>
                            </>
                          )}
                        </button>
                        <span className="text-border">•</span>
                        <button
                          onClick={() => copyMessage(m.text, m.id)}
                          className="flex items-center gap-1 hover:text-foreground transition-colors"
                        >
                          {copiedMessageId === m.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-accent" />
                              <span className="text-accent">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Inline Coaching Cards */}
                  {!isUser && (m.correction || m.naturalAlternative || m.feedback) && (
                    <div className="space-y-1.5 pl-1">
                      {m.correction && shouldShowCorrection(m.correction, messages, index) && (
                        <div className="bg-danger/10 border border-danger/20 rounded-xl p-2.5 text-xs text-foreground flex items-start gap-2">
                          <span className="bg-danger text-white text-[10px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0">
                            Grammar Fix
                          </span>
                          <span className="font-medium text-danger">{m.correction}</span>
                        </div>
                      )}

                      {m.naturalAlternative && (
                        <div className="bg-accent/10 border border-accent/20 rounded-xl p-2.5 text-xs text-foreground flex items-start gap-2">
                          <span className="bg-accent text-white text-[10px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0">
                            Natural English
                          </span>
                          <span className="font-medium text-accent">{m.naturalAlternative}</span>
                        </div>
                      )}

                      {m.feedback && (
                        <div className="bg-primary-soft border border-primary/20 rounded-xl p-2.5 text-xs text-muted flex items-start gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                          <span className="italic text-foreground">{m.feedback}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {loading && (
            <div className="flex gap-3 items-start mr-auto max-w-xl">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-border flex items-center justify-center text-primary shrink-0">
                <Bot className="w-4 h-4 animate-pulse" />
              </div>
              <div className="bg-sidebar border border-border rounded-2xl rounded-tl-none p-3.5 flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]"></div>
                <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]"></div>
                <div className="w-2 h-2 rounded-full bg-primary animate-bounce"></div>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Quick Suggestion Chips */}
        {activeScenario.chips.length > 0 &&
          messages[messages.length - 1]?.role === "assistant" && (
            <div className="flex items-center gap-2 overflow-x-auto px-4 py-2 bg-sidebar/30 border-t border-border/50 scrollbar-none shrink-0">
              <span className="text-[11px] font-semibold text-muted uppercase tracking-wider shrink-0 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-primary" /> Ideas:
              </span>
              {activeScenario.chips.map((chip, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(chip)}
                  disabled={loading}
                  className="text-xs py-1 px-3 rounded-full bg-surface hover:bg-sidebar border border-border text-foreground hover:text-primary transition-all whitespace-nowrap shrink-0 shadow-2xs hover:shadow-xs active:scale-95"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

        {/* Input Bar */}
        <div className="p-3 sm:p-4 border-t border-border bg-sidebar/50 shrink-0">
          <div className="relative flex flex-col gap-2">
            <div className="relative">
              <Textarea
                ref={textareaRef}
                aria-label="Type your response"
                maxLength={1000}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Reply to ${activeScenario.title.toLowerCase()}...`}
                className="w-full min-h-[4.5rem] pr-24 pb-7 text-sm sm:text-base border-border bg-surface rounded-xl focus:ring-2 focus:ring-primary/40 resize-none"
                rows={2}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
              />

              {/* Input Action Controls (Mic + Send) */}
              <div className="absolute right-2 bottom-2 flex items-center gap-1.5">
                <MicButton text={input} onTextUpdate={setInput} className="scale-90" />
                <Button
                  size="sm"
                  variant="primary"
                  className="px-3.5 py-1.5 h-8 rounded-lg flex items-center gap-1"
                  onClick={() => sendMessage()}
                  disabled={loading || !input.trim()}
                >
                  <span>Send</span>
                  <Send className="w-3.5 h-3.5" />
                </Button>
              </div>

              {/* Character counter */}
              <div className="absolute left-3 bottom-2 text-[10px] text-muted">
                {input.length}/1000 • Press Enter to send
              </div>
            </div>

            {error && <p className="text-danger text-xs font-medium pl-1">{error}</p>}
          </div>
        </div>
      </div>

      {/* Scenario Selection Modal (Opened by "+ Add Role-play") */}
      {showScenarioModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <Card className="max-w-3xl w-full max-h-[88vh] overflow-y-auto bg-surface border border-border shadow-2xl p-6 space-y-6 relative rounded-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <Plus className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground">
                    Choose a Role-play Scenario
                  </h3>
                </div>
                <p className="text-xs text-muted mt-1">
                  Select a realistic situation to practice conversations, speaking confidence, and tone.
                </p>
              </div>
              <button
                onClick={() => setShowScenarioModal(false)}
                className="p-1 rounded-lg text-muted hover:text-foreground hover:bg-sidebar transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scenario Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {scenarioConfigs.map((sc) => {
                const isCurrent = scenarioId === sc.id;
                return (
                  <div
                    key={sc.id}
                    onClick={() => startNewSession(sc.id)}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between group ${
                      isCurrent
                        ? "bg-primary-soft/60 border-primary shadow-xs"
                        : "bg-sidebar/50 hover:bg-sidebar border-border hover:border-primary/50 hover:shadow-xs"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="p-2 rounded-lg bg-surface border border-border group-hover:scale-105 transition-transform">
                          {getScenarioIcon(sc.id)}
                        </div>
                        <Badge
                          variant={sc.toneLabel === "Formal" ? "primary" : "accent"}
                          className="text-[10px] uppercase font-bold"
                        >
                          {sc.toneLabel}
                        </Badge>
                      </div>

                      <h4 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                        {sc.title}
                      </h4>
                      <p className="text-xs text-muted mt-1 line-clamp-2">
                        {sc.subtitle}
                      </p>
                    </div>

                    <div className="mt-4 pt-2 border-t border-border/50 flex items-center justify-between text-xs text-primary font-medium">
                      <span>Start Role-play</span>
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* Display-Worthy Feedback Report Modal */}
      {showReportModal && report && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto bg-surface border border-border shadow-2xl p-6 space-y-6 relative rounded-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Award className="w-6 h-6 text-accent" />
                  <h3 className="text-xl font-bold text-foreground">
                    Role-play Performance Report
                  </h3>
                </div>
                <p className="text-xs text-muted mt-1">
                  Scenario: {activeScenario.title} • {messages.length} messages
                </p>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="p-1 rounded-lg text-muted hover:text-foreground hover:bg-sidebar transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Score & Evaluation Overview */}
            <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-xl bg-gradient-to-r from-primary-soft/40 to-accent/10 border border-border">
              <div className="text-center sm:text-left shrink-0">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Overall Tone Score
                </span>
                <div className="flex items-baseline gap-1 mt-1 justify-center sm:justify-start">
                  <span className="text-5xl font-black text-foreground">
                    {report.toneScore}
                  </span>
                  <span className="text-xl text-muted font-medium">/10</span>
                </div>
                <Badge
                  variant={
                    report.toneScore >= 8
                      ? "success"
                      : report.toneScore >= 6
                      ? "warning"
                      : "error"
                  }
                  className="mt-2 text-xs"
                >
                  {report.toneScore >= 8
                    ? "Excellent Fluency"
                    : report.toneScore >= 6
                    ? "Good Effort"
                    : "Needs Practice"}
                </Badge>
              </div>

              <div className="flex-1 text-sm text-foreground leading-relaxed">
                <p className="font-medium text-foreground">{report.overallFeedback}</p>
              </div>
            </div>

            {/* Detailed Suggestions Grid */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-sidebar p-4 rounded-xl border border-danger/20 space-y-2">
                <h4 className="text-xs font-bold text-danger uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-danger"></span>
                  Areas to Improve
                </h4>
                {report.mistakesSummary.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-muted">
                    {report.mistakesSummary.map((m, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-danger font-bold mt-0.5">•</span>
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted">No major grammatical errors found!</p>
                )}
              </div>

              <div className="bg-sidebar p-4 rounded-xl border border-accent/20 space-y-2">
                <h4 className="text-xs font-bold text-accent uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-accent"></span>
                  Native Phrases to Use
                </h4>
                {report.betterPhrases.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-muted">
                    {report.betterPhrases.map((phrase, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-accent font-bold mt-0.5">•</span>
                        <span>{phrase}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted">Your phrasing was already natural!</p>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row gap-3 justify-end pt-2 border-t border-border">
              <Button
                variant="outline"
                className="w-full sm:w-auto text-xs"
                onClick={() => setShowReportModal(false)}
              >
                Back to Conversation
              </Button>
              <Button
                variant="primary"
                className="w-full sm:w-auto text-xs font-semibold"
                onClick={() => {
                  setShowScenarioModal(true);
                  setShowReportModal(false);
                }}
              >
                Start Another Scenario
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
