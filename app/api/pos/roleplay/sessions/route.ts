import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ensureDbUser } from "@/lib/auth/user";

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.userId;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await ensureDbUser(userId);

    const sessions = await prisma.roleplaySession.findMany({
      where: { userId: dbUser.id },
      orderBy: { updatedAt: "desc" },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
      take: 50,
    });

    const mapped = sessions.map((s) => ({
      id: s.id,
      scenarioId: s.scenarioId,
      scenarioTitle: s.scenarioTitle,
      title: s.title,
      toneScore: s.toneScore,
      report: s.report,
      messageCount: s.messages.length,
      lastMessage: s.messages[s.messages.length - 1]?.text || "",
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));

    return NextResponse.json({ success: true, data: mapped });
  } catch (err: unknown) {
    console.error("Error fetching roleplay sessions:", err);
    return NextResponse.json(
      { error: "Failed to fetch sessions" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userId = session?.userId;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await ensureDbUser(userId);
    const body = await req.json();

    const {
      id,
      scenarioId,
      scenarioTitle,
      title,
      messages = [],
      report = null,
      toneScore = null,
    } = body;

    if (!scenarioId || !scenarioTitle) {
      return NextResponse.json(
        { error: "scenarioId and scenarioTitle are required" },
        { status: 400 }
      );
    }

    // Determine a meaningful title from first user message if title not provided
    const firstUserMsg = messages.find((m: { role: string }) => m.role === "user");
    const sessionTitle =
      title ||
      (firstUserMsg
        ? `${scenarioTitle}: "${firstUserMsg.text.slice(0, 35)}..."`
        : scenarioTitle);

    let savedSession;

    if (id) {
      // Check ownership
      const existing = await prisma.roleplaySession.findUnique({
        where: { id },
      });

      if (!existing || existing.userId !== dbUser.id) {
        return NextResponse.json({ error: "Session not found" }, { status: 404 });
      }

      // Update session and recreate messages in transaction
      savedSession = await prisma.$transaction(async (tx) => {
        // Delete previous messages
        await tx.roleplayMessage.deleteMany({
          where: { sessionId: id },
        });

        // Insert fresh messages
        if (messages.length > 0) {
          await tx.roleplayMessage.createMany({
            data: messages.map(
              (m: {
                role: string;
                text: string;
                correction?: string;
                naturalAlternative?: string;
                feedback?: string;
              }) => ({
                sessionId: id,
                role: m.role,
                text: m.text,
                correction: m.correction || null,
                naturalAlternative: m.naturalAlternative || null,
                feedback: m.feedback || null,
              })
            ),
          });
        }

        return tx.roleplaySession.update({
          where: { id },
          data: {
            title: sessionTitle,
            scenarioId,
            scenarioTitle,
            report: report ? (report as object) : undefined,
            toneScore: typeof toneScore === "number" ? toneScore : undefined,
            updatedAt: new Date(),
          },
          include: {
            messages: {
              orderBy: { createdAt: "asc" },
            },
          },
        });
      });
    } else {
      // Create new session
      savedSession = await prisma.roleplaySession.create({
        data: {
          userId: dbUser.id,
          scenarioId,
          scenarioTitle,
          title: sessionTitle,
          report: report ? (report as object) : undefined,
          toneScore: typeof toneScore === "number" ? toneScore : undefined,
          messages: {
            create: messages.map(
              (m: {
                role: string;
                text: string;
                correction?: string;
                naturalAlternative?: string;
                feedback?: string;
              }) => ({
                role: m.role,
                text: m.text,
                correction: m.correction || null,
                naturalAlternative: m.naturalAlternative || null,
                feedback: m.feedback || null,
              })
            ),
          },
        },
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
          },
        },
      });
    }

    return NextResponse.json({ success: true, data: savedSession });
  } catch (err: unknown) {
    console.error("Error saving roleplay session:", err);
    return NextResponse.json(
      { error: "Failed to save session" },
      { status: 500 }
    );
  }
}
