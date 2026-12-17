"use client";

import { MessageCircle } from "lucide-react";
import { OPEN_AGENT_CHAT_EVENT } from "./AgentChatLauncher";

export default function OpenAgentChatButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_AGENT_CHAT_EVENT))}
      className="dm-btn dm-btn-primary"
    >
      <MessageCircle className="size-4" aria-hidden />
      {label}
    </button>
  );
}
