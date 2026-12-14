"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { BTN_TEXT, ErrorState, PageSkeleton } from "@/components/dashboard/ui";
import { apiAdmin } from "@/lib/api";
import type { AdminConversationDetail } from "@/lib/api/admin";
import { platformActionMessage } from "@/lib/platformMessages";

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Read-only chat between a buyer and a seller; mount with `key={id}` so each chat starts fresh. Every view is audited by the API. */
export default function ChatThread({ id, onBack }: { id: string; onBack: () => void }) {
  const [data, setData] = useState<AdminConversationDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    apiAdmin
      .adminGetConversation(id)
      .then((d) => alive && setData(d))
      .catch((err) => alive && setError(platformActionMessage(err, "We couldn't open this chat. Try again.")));
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  const retry = () => {
    setError(null);
    setAttempt((n) => n + 1);
  };
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!data) return <PageSkeleton rows={5} label="Opening chat" />;

  const { conversation: c, messages } = data;
  const buyer = c.buyer?.full_name || "Buyer";
  const seller = c.seller?.full_name || "Seller";
  return (
    <section aria-label={`Chat between ${buyer} and ${seller}`} className="flex flex-col rounded-xl border border-border bg-surface shadow-xs">
      <header className="space-y-1 border-b border-border px-4 py-3">
        <button type="button" onClick={onBack} className={`${BTN_TEXT} lg:hidden`}>← All chats</button>
        <h2 className="text-sm font-semibold">
          {buyer} <span className="font-normal text-muted">(buyer)</span> and {seller} <span className="font-normal text-muted">(seller)</span>
        </h2>
        <p className="text-xs text-muted">
          {c.shop ? (
            <>Shop: {c.shop.slug ? <Link href={`/shops/${c.shop.slug}`} target="_blank" className="underline">{c.shop.name}</Link> : c.shop.name}</>
          ) : null}
          {c.product ? <> · About: {c.product.title}</> : null}
          {` · ${messages.length} message${messages.length === 1 ? "" : "s"}`}
        </p>
        <p className="rounded-md bg-warning-subtle px-2 py-1 text-[11px] text-warning">
          Read-only. Opening a chat is recorded in the audit log, so only open chats to check reports or safety problems.
        </p>
      </header>
      <ol className="max-h-[65vh] space-y-2 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? <li className="text-sm text-muted">No messages in this chat.</li> : null}
        {messages.map((m) => {
          const fromSeller = m.sender_id === c.seller_id;
          return (
            <li key={m.id} className={`flex ${fromSeller ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${fromSeller ? "bg-accent/10" : "bg-surface-subtle"}`}>
                <p className="text-[11px] font-medium text-muted">{fromSeller ? seller : buyer}</p>
                <p className="whitespace-pre-wrap break-words">{m.content}</p>
                <p className="mt-0.5 text-[10px] text-muted">
                  {when(m.created_at)}
                  {m.read_at ? " · Read" : ""}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
