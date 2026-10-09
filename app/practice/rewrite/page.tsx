"use client";

import { PageHeader } from "@/components/ui/PageHeader";
import { PageContainer } from "@/components/ui/PageContainer";
import { RewriteTab } from "@/app/practice/components/RewriteTab";

export default function RewritePage() {
  return (
    <PageContainer>
      <div className="space-y-6">
        <PageHeader
          title="Rewrite" 
          description="Refine your sentences into a professional or casual tone."
        />
        <div className="mt-4">
          <RewriteTab />
        </div>
      </div>
    </PageContainer>
  );
}
