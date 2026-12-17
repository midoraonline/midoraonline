"use client";

import AgentChatLauncher from "./agent/AgentChatLauncher";
import MidoraInfoChat from "./midoraInfoChat";

export default function MidoraInfoChatWidget({
  aboveBottomNav = false,
}: {
  aboveBottomNav?: boolean;
}) {
  return (
    <AgentChatLauncher
      positionClassName={aboveBottomNav ? "bottom-[var(--bottom-nav-clearance)] lg:bottom-6" : "bottom-20 md:bottom-6"}
      launcherLabel="Ask Midora Online"
      title="Midora Online help"
      subtitle="AI assistant · Online"
    >
      <MidoraInfoChat />
    </AgentChatLauncher>
  );
}
