"use client";

import { useState } from "react";
import { apiMidoraInfoChat } from "@/lib/api";
import { useAppSession } from "@/lib/state";
import { platformActionMessage } from "@/lib/platformMessages";
import { AgentTypingIndicator, MidoraAgent } from "./agent/MidoraAgent";
import { AgentNotice } from "./agent/AgentState";

type InfoMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

function cleanMessage(raw: string): string {
  return raw
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/^-+\s*/gm, "")
    .trim();
}

export default function MidoraInfoChat() {
  const [messages, setMessages] = useState<InfoMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const session = useAppSession(); 

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;

    const content = input.trim();
    const userId = `user-${Date.now()}`;
    const pendingAssistantId = `assistant-pending-${Date.now()}-${Math.random()
      .toString(16)
      .slice(2)}`;
    setInput("");
    setError(null);

    const userMessage: InfoMessage = {
      id: userId,
      role: "user",
      content,
    };
    setMessages((prev) => [
      ...prev,
      userMessage,
      {
        id: pendingAssistantId,
        role: "assistant",
        content: "Thinking…",
      },
    ]);
    setLoading(true);

    try {
      const res = await apiMidoraInfoChat.sendMidoraInfoMessage({
        message: content,
      });
      const replyText = res.message ?? "";
      setMessages((prev) => {
        const hasPending = prev.some((m) => m.id === pendingAssistantId);
        if (!hasPending) return prev;
        if (replyText) {
          return prev.map((m) =>
            m.id === pendingAssistantId
              ? {
                  ...m,
                  content: replyText,
                }
              : m
          );
        }
        return prev.filter((m) => m.id !== pendingAssistantId);
      });
    } catch (err) {
      setError(platformActionMessage(err, "The Midora assistant couldn't reply. Try again."));
      setMessages((prev) =>
        prev.filter((m) => m.id !== pendingAssistantId)
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="dm-card sm:p-5 flex flex-col gap-3 max-h-[580px]">

      <div className="mt-1 flex-1 min-h-[180px] max-h-[300px] overflow-y-auto px-3 py-2 space-y-2">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <MidoraAgent pose="waving" className="size-24" />
            <p className="text-sm text-muted">
              {session.user?.full_name ? `Hi, ${session.user.full_name}. ` : "Hi. "}Ask me anything about Midora Online.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === "user" ? "flex justify-end" : "flex justify-start"
              }
            >
              <div
                className={
                  "max-w-[80%] rounded-2xl px-3 py-2 text-xs " +
                  (m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-primary/5 text-foreground/90")
                }
              >
                {m.id.startsWith("assistant-pending") ? <AgentTypingIndicator /> : cleanMessage(m.content)}
              </div>
            </div>
          ))
        )}
      </div>

      {error ? (
        <AgentNotice tone="error" className="!px-2.5 !py-2 text-xs">
          {error}
        </AgentNotice>
      ) : null}

      <form onSubmit={handleSend} className="mt-1 flex items-center gap-2">
        <input
          className="h-9 flex-1 rounded-2xl border border-border bg-surface px-3 text-xs dm-focus"
          placeholder="Ask something about Midora Online…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="h-9 px-3 rounded-2xl text-white bg-green-900  text-primary-foreground text-xs font-semibold dm-focus disabled:opacity-60"
        >
          {loading ? "Thinking…" : "Send"}
        </button>
      </form>
    </div>
  );
}

