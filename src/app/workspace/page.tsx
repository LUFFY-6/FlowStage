import React from "react";
import { WorkspaceDashboard } from "@/components/features/home/workspace-dashboard";
import { SiteFooter } from "@/components/layout/site-footer";

export default function WorkspaceHubPage() {
  return (
    <div className="mx-auto max-w-[1580px]">
      <WorkspaceDashboard />
      <SiteFooter />
    </div>
  );
}
