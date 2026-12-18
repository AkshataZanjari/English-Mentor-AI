"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageContainer } from "@/components/ui/PageContainer";
import { RoleplayTab } from "@/app/practice/components/RoleplayTab";

function RoleplayContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session");

  return <RoleplayTab initialSessionId={sessionId} />;
}

export default function RoleplayPage() {
  return (
    <PageContainer className="max-w-6xl">
      <div className="space-y-4">
        <PageHeader
          title="Interactive Role-play"
          description="Practice conversations with AI personas in realistic scenarios, get instant coaching, and review your chat history."
        />
        <div className="mt-2">
          <Suspense fallback={<div className="h-96 rounded-2xl bg-sidebar animate-pulse" />}>
            <RoleplayContent />
          </Suspense>
        </div>
      </div>
    </PageContainer>
  );
}
