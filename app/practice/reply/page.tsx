"use client";

import { PageHeader } from "@/components/ui/PageHeader";
import { PageContainer } from "@/components/ui/PageContainer";
import { ReplyTab } from "@/app/practice/components/ReplyTab";

export default function ReplyPage() {
  return (
    <PageContainer>
      <div className="space-y-6">
        <PageHeader
          title="Smart Reply" 
          description="Generate professional replies to emails and messages."
        />
        <div className="mt-4">
          <ReplyTab />
        </div>
      </div>
    </PageContainer>
  );
}
