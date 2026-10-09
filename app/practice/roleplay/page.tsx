"use client";

import { PageHeader } from "@/components/ui/PageHeader";
import { PageContainer } from "@/components/ui/PageContainer";
import { RoleplayTab } from "@/app/practice/components/RoleplayTab";

export default function RoleplayPage() {
  return (
    <PageContainer>
      <div className="space-y-6">
        <PageHeader
          title="Role-play" 
          description="Practice speaking in realistic scenarios."
        />
        <div className="mt-4">
          <RoleplayTab />
        </div>
      </div>
    </PageContainer>
  );
}
