"use client";

import { useCallback, useState } from "react";
import { apiAdmin } from "@/lib/api";
import type { AdminConversation } from "@/lib/api/admin";
import { BTN_SECONDARY, EmptyState, LIST, PageHeader, formatCount as fmt, relativeTime } from "@/components/dashboard/ui";
import ChatThread from "./_components/ChatThread";

type Props = {
  initialConversations: AdminConversation[];
  initialMessageCount: number;
};

export default function AdminChatClient({ initialConversations, initialMessageCount }: Props) {
  const [conversations, setConversations] = useState<AdminConversation[]>(initialConversations);
  const [msgCount, setMsgCount] = useState(initialMessageCount);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [convRes, msgRes] = await Promise.all([apiAdmin.adminListConversations({ limit: 100 }), apiAdmin.adminMessageCount()]);
      setConversations(convRes.items);
      setMsgCount(msgRes.count);
    } catch {
      // keep last known values
    }
  }, []);

  return (
    <div>
      <PageHeader
        title="Chat monitoring"
        description={`${fmt(conversations.length)} conversation${conversations.length === 1 ? "" : "s"}, ${fmt(msgCount)} message${msgCount === 1 ? "" : "s"}. Open a chat to read it.`}
        action={<button type="button" onClick={() => void load()} className={BTN_SECONDARY}>Refresh</button>}
      />
      {conversations.length === 0 ? (
        <EmptyState message="No conversations yet." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
          <ul className={`${LIST} ${openId ? "hidden lg:block" : ""}`}>
            {conversations.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(c.id)}
                  aria-current={openId === c.id ? "true" : undefined}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle ${openId === c.id ? "bg-accent/5" : ""}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {c.buyer?.full_name || "Buyer"} and {c.seller?.full_name || "seller"}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {[c.shop_name, c.message_count !== undefined ? `${c.message_count} message${c.message_count === 1 ? "" : "s"}` : null].filter(Boolean).join(" · ")}
                    </span>
                    {c.last_message ? <span className="block truncate text-xs text-muted">{c.last_message}</span> : null}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted" title={c.last_message_at ? new Date(c.last_message_at).toLocaleString() : undefined}>
                    {relativeTime(c.last_message_at)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {openId ? (
            <ChatThread key={openId} id={openId} onBack={() => setOpenId(null)} />
          ) : (
            <p className="hidden rounded-xl border border-dashed border-border p-6 text-sm text-muted lg:block">
              Pick a chat to read it. Each chat you open is recorded in the audit log.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
