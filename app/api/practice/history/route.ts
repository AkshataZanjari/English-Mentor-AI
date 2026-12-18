import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ensureDbUser } from "@/lib/auth/user";

export async function GET(req: Request) {
  try {
    const session = await auth();
    const userId = session?.userId;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type"); // "rewrite" | "reply" | null

    const dbUser = await ensureDbUser(userId);

    const whereClause: { userId: string; type?: string } = { userId: dbUser.id };
    if (type) {
      whereClause.type = type;
    }

    const records = await prisma.practiceHistory.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({ success: true, data: records });
  } catch (err: unknown) {
    console.error("Error fetching practice history:", err);
    return NextResponse.json(
      { error: "Failed to fetch practice history" },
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
    const { type, inputText, outputData } = body;

    if (!type || !inputText) {
      return NextResponse.json(
        { error: "Type and inputText are required" },
        { status: 400 }
      );
    }

    const record = await prisma.practiceHistory.create({
      data: {
        userId: dbUser.id,
        type,
        inputText,
        outputData: outputData || {},
      },
    });

    return NextResponse.json({ success: true, data: record });
  } catch (err: unknown) {
    console.error("Error saving practice history:", err);
    return NextResponse.json(
      { error: "Failed to save practice history" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await auth();
    const userId = session?.userId;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbUser = await ensureDbUser(userId);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const existing = await prisma.practiceHistory.findUnique({
      where: { id },
    });

    if (!existing || existing.userId !== dbUser.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.practiceHistory.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("Error deleting practice history:", err);
    return NextResponse.json(
      { error: "Failed to delete practice history" },
      { status: 500 }
    );
  }
}
