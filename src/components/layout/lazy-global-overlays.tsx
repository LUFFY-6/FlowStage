"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useFlowStage } from "@/lib/flowstage-store";

/**
 * Code-split global modals & drawers:
 * None of these heavy interactive overlays (CommandPalette with 158 template catalog,
 * CopilotAgentDrawer, AuthModal, PrivacyDrawer, AiConfigDrawer) are bundled into the
 * initial first-paint JS payload; each chunk loads strictly on demand.
 */
const CommandPalette = dynamic(
  () =>
    import("@/components/layout/command-palette").then((m) => m.CommandPalette),
  { ssr: false }
);
const CopilotAgentDrawer = dynamic(
  () =>
    import("@/components/features/agent/copilot-agent-drawer").then(
      (m) => m.CopilotAgentDrawer
    ),
  { ssr: false }
);
const AuthModal = dynamic(
  () => import("@/components/features/auth/auth-modal").then((m) => m.AuthModal),
  { ssr: false }
);
const PrivacyDrawer = dynamic(
  () =>
    import("@/components/layout/privacy-drawer").then((m) => m.PrivacyDrawer),
  { ssr: false }
);
const AiConfigDrawer = dynamic(
  () =>
    import("@/components/layout/ai-config-drawer").then((m) => m.AiConfigDrawer),
  { ssr: false }
);

export function LazyGlobalOverlays() {
  const {
    commandOpen,
    copilotOpen,
    authModalOpen,
    isPrivacyDrawerOpen,
    isAiConfigOpen,
    setCommandOpen,
    setCopilotOpen,
  } = useFlowStage();

  // Keep lightweight global keyboard shortcuts (Ctrl+K / Ctrl+J) active even before chunks load
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setCopilotOpen(!copilotOpen);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandOpen, copilotOpen, setCommandOpen, setCopilotOpen]);

  return (
    <>
      {commandOpen && <CommandPalette />}
      {copilotOpen && <CopilotAgentDrawer />}
      {authModalOpen && <AuthModal />}
      {isPrivacyDrawerOpen && <PrivacyDrawer />}
      {isAiConfigOpen && <AiConfigDrawer />}
    </>
  );
}
