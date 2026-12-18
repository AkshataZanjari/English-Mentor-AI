import { auth } from "@clerk/nextjs/server";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import Link from "next/link";
import SafeRedirect from "@/components/SafeRedirect";
import { prisma } from "@/lib/prisma";
import ProgressChart from "@/components/ProgressChart";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageContainer } from "@/components/ui/PageContainer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ensureDbUser } from "@/lib/auth/user";
import { displayName } from "@/lib/auth/displayName";
import { getActiveStreak } from "@/lib/streak";
import { MessageSquare, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";

export default function DashboardPage() {
  return (
    <>
      <SignedOut>
        <SafeRedirect />
      </SignedOut>
      <SignedIn>
        <DashboardContent />
      </SignedIn>
    </>
  );
}

async function DashboardContent() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  let dbUser;
  try {
    dbUser = await ensureDbUser(userId);
  } catch {
    return (
      <div className="text-center text-red-400 py-10">
        Error loading user profile. Please try logging out and logging back in.
      </div>
    );
  }

  const [
    totalChecks,
    avgResult,
    historyRecords,
    roleplaySessions,
    practiceRecords,
  ] = await Promise.all([
    prisma.grammarCheckHistory.count({ where: { userId: dbUser.id } }),
    prisma.grammarCheckHistory.aggregate({
      where: { userId: dbUser.id },
      _avg: { score: true },
    }),
    prisma.grammarCheckHistory.findMany({
      where: { userId: dbUser.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.roleplaySession.findMany({
      where: { userId: dbUser.id },
      orderBy: { updatedAt: "desc" },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
      take: 10,
    }),
    prisma.practiceHistory.findMany({
      where: { userId: dbUser.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const avgScore = avgResult._avg.score ? Math.round(avgResult._avg.score) : 0;
  const activeStreak = getActiveStreak(
    dbUser.lastPracticeAt,
    dbUser.streakCount,
    new Date(),
    dbUser.timeZone ?? "UTC"
  );

  const chartData = historyRecords
    .slice(0, 20)
    .reverse()
    .map((h, i) => ({
      name: `Check ${i + 1}`,
      score: h.score || 0,
    }));

  return (
    <PageContainer className="max-w-5xl">
      <div className="space-y-6 sm:space-y-8">
        <PageHeader
          title={`Welcome back, ${displayName(dbUser)}`}
          description="Track your English learning progress, revisit your role-play chats, and review feedback."
        />

        {/* Highlight Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="text-center py-4 bg-primary-soft border-primary/20 shadow-none">
            <p className="text-xs font-semibold text-primary mb-1 uppercase tracking-wider">
              Avg Grammar
            </p>
            <p className="text-3xl font-bold text-foreground">{avgScore}</p>
          </Card>
          <Card className="text-center py-4 bg-warning/10 border-warning/20 shadow-none">
            <p className="text-xs font-semibold text-warning mb-1 uppercase tracking-wider">
              Current Streak
            </p>
            <p className="text-3xl font-bold text-foreground">
              {activeStreak} <span className="text-sm text-muted font-normal">Days</span>
            </p>
          </Card>
          <Card className="text-center py-4 bg-accent/10 border-accent/20 shadow-none">
            <p className="text-xs font-semibold text-accent mb-1 uppercase tracking-wider">
              Checks Done
            </p>
            <p className="text-3xl font-bold text-foreground">{totalChecks}</p>
          </Card>
          <Card className="text-center py-4 bg-primary/10 border-primary/20 shadow-none">
            <p className="text-xs font-semibold text-primary mb-1 uppercase tracking-wider">
              Roleplay Chats
            </p>
            <p className="text-3xl font-bold text-foreground">{roleplaySessions.length}</p>
          </Card>
        </div>

        {/* Roleplay Chat History Section */}
        <Card className="border border-border shadow-sm bg-surface">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-border gap-2">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold text-foreground">
                Previous Role-play Conversations
              </h2>
            </div>
            <Link href="/practice/roleplay">
              <Button variant="outline" size="sm" className="text-xs flex items-center gap-1.5">
                <span>Start New Role-play</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>

          <div className="pt-4 space-y-3">
            {roleplaySessions.length > 0 ? (
              roleplaySessions.map((session) => (
                <div
                  key={session.id}
                  className="p-4 rounded-xl border border-border bg-sidebar/50 hover:bg-sidebar transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground text-sm">
                        {session.scenarioTitle}
                      </span>
                      {session.toneScore !== null && (
                        <Badge variant="accent" className="text-[11px] px-2 py-0.5">
                          Score: {session.toneScore}/10
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted mt-1 truncate">
                      {session.title || session.messages[session.messages.length - 1]?.text}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] text-muted/70 mt-2">
                      <span>{session.messages.length} messages</span>
                      <span>•</span>
                      <span>
                        {new Date(session.updatedAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>

                  <Link href={`/practice/roleplay?session=${session.id}`}>
                    <Button
                      variant="primary"
                      size="sm"
                      className="text-xs font-semibold shrink-0 flex items-center gap-1.5"
                    >
                      <span>Review Chat</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted">
                <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm font-medium">No role-play chats yet.</p>
                <p className="text-xs mt-1">
                  Practice interviewing, project explanations, and emails in the Role-play studio!
                </p>
                <Link href="/practice/roleplay" className="inline-block mt-3">
                  <Button variant="primary" size="sm" className="text-xs">
                    Try Role-play Now
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </Card>

        {/* Grammar Score Trend */}
        <Card className="border border-border shadow-sm">
          <h2 className="text-lg font-bold mb-4 sm:mb-6 text-foreground">
            Grammar Score Trend
          </h2>
          {chartData.length > 0 ? (
            <div className="h-[280px] w-full">
              <ProgressChart data={chartData} />
            </div>
          ) : (
            <div className="min-h-[200px] flex items-center justify-center text-muted text-sm">
              Complete a few grammar checks to see your progress chart.
            </div>
          )}
        </Card>

        {/* Recent Grammar & Practice History */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Grammar Checks */}
          <Card className="border border-border shadow-sm">
            <h2 className="text-base font-bold mb-4 text-foreground flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-accent" />
              Recent Grammar Checks
            </h2>
            <div className="space-y-2.5">
              {historyRecords.slice(0, 6).map((h) => (
                <div
                  key={h.id}
                  className="bg-sidebar/50 p-3 rounded-xl flex items-center justify-between border border-border gap-2"
                >
                  <div className="flex-1 min-w-0 pr-2">
                    <p className="font-medium text-xs text-foreground truncate">
                      {h.originalText}
                    </p>
                    <p className="text-[10px] text-muted mt-0.5">
                      {new Date(h.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge
                    variant={
                      (h.score || 0) >= 80
                        ? "success"
                        : (h.score || 0) >= 60
                        ? "warning"
                        : "error"
                    }
                    className="shrink-0 text-[10px]"
                  >
                    Score: {h.score || 0}
                  </Badge>
                </div>
              ))}
              {historyRecords.length === 0 && (
                <p className="text-muted text-xs text-center py-4">No grammar checks yet.</p>
              )}
            </div>
          </Card>

          {/* Tone Rewrite & Smart Reply Practice */}
          <Card className="border border-border shadow-sm">
            <h2 className="text-base font-bold mb-4 text-foreground flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              Recent Rewrites & Replies
            </h2>
            <div className="space-y-2.5">
              {practiceRecords.slice(0, 6).map((p) => {
                const data = p.outputData as {
                  result?: string;
                  improvedReply?: string;
                  suggestions?: string[];
                } | null;
                const preview =
                  p.type === "rewrite"
                    ? data?.result || p.inputText
                    : data?.improvedReply || data?.suggestions?.[0] || p.inputText;
                return (
                  <div
                    key={p.id}
                    className="bg-sidebar/50 p-3 rounded-xl flex items-center justify-between border border-border gap-2"
                  >
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-primary uppercase">
                          {p.type}
                        </span>
                        <span className="text-[10px] text-muted">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="font-medium text-xs text-foreground truncate mt-0.5">
                        {preview}
                      </p>
                    </div>
                  </div>
                );
              })}
              {practiceRecords.length === 0 && (
                <p className="text-muted text-xs text-center py-4">
                  No practice entries yet. Use Rewrite or Smart Reply to start!
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}