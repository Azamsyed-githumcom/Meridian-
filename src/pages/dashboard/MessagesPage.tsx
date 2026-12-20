import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "@/utils/api.js";
import { DashboardSkeleton, EmptyState, ErrorBanner, PageHeader } from "@/components/dashboard/DashboardUI.js";
import { MailIcon, SearchIcon, SendIcon } from "@/components/Icons.js";
import { formatDateTime, initials, timeAgo } from "@/utils/utils.js";
import type { SupplierConversation } from "@/utils/types.js";

type MessagesResponse = { conversations: SupplierConversation[]; unread: number };

export function MessagesPage() {
  const [conversations, setConversations] = useState<SupplierConversation[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const threadRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(() => {
    setError(null);
    api
      .get<MessagesResponse>("/dashboard/messages")
      .then((res) => {
        setConversations(res.conversations);
        setActiveId((curr) => curr ?? res.conversations[0]?.id ?? null);
      })
      .catch(() => setError("Couldn't load messages. Please try again."));
  }, []);

  useEffect(load, [load]);

  const active = useMemo(
    () => conversations?.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );

  const filtered = useMemo(() => {
    if (!conversations) return [];
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) =>
      `${c.subject} ${c.buyerName} ${c.buyerCompany} ${c.productName ?? ""}`.toLowerCase().includes(q),
    );
  }, [conversations, query]);

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [active?.id, active?.messages.length]);

  const openConversation = (conversation: SupplierConversation) => {
    setActiveId(conversation.id);
    setSendError(null);
    setReply("");
  };

  useEffect(() => {
    if (!activeId) return;
    const target = conversations?.find((c) => c.id === activeId);
    if (!target?.unread) return;
    let alive = true;
    api
      .patch(`/dashboard/messages/${activeId}/read`)
      .then(() => {
        if (!alive) return;
        setConversations((curr) =>
          curr?.map((c) =>
            c.id === activeId ? { ...c, unread: false, messages: c.messages.map((m) => ({ ...m, read: true })) } : c,
          ) ?? null,
        );
        window.dispatchEvent(new Event("sd:nav-refresh"));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [activeId, conversations]);

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !reply.trim()) {
      setSendError("Write a message before sending.");
      return;
    }
    setSending(true);
    setSendError(null);
    try {
      const res = await api.post<{ conversation: SupplierConversation }>(`/dashboard/messages/${active.id}/reply`, {
        body: reply.trim(),
      });
      setConversations((curr) => curr?.map((c) => (c.id === res.conversation.id ? res.conversation : c)) ?? null);
      setReply("");
    } catch (err) {
      setSendError(err instanceof ApiError ? err.message : "Could not send your message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="sd-page">
      <PageHeader title="Messages" subtitle="Buyer conversations linked to your orders and quotations." />

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : !conversations ? (
        <DashboardSkeleton rows={2} />
      ) : conversations.length ? (
        <div className="sd-card sd-messenger">
          <aside className="sd-thread-list">
            <div className="sd-search-box sd-search-box-flat">
              <SearchIcon className="sd-icon" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search conversations…"
                aria-label="Search conversations"
              />
            </div>
            <div className="sd-thread-items">
              {filtered.length ? (
                filtered.map((conversation) => {
                  const last = conversation.messages[conversation.messages.length - 1];
                  return (
                    <button
                      key={conversation.id}
                      type="button"
                      className={`sd-thread-item ${conversation.id === activeId ? "active" : ""} ${conversation.unread ? "is-unread" : ""}`}
                      onClick={() => openConversation(conversation)}
                    >
                      <span className="sd-avatar">{initials(conversation.buyerName)}</span>
                      <span className="sd-thread-copy">
                        <span className="sd-thread-top">
                          <strong>{conversation.buyerCompany}</strong>
                          <small>{timeAgo(conversation.lastMessageAt)}</small>
                        </span>
                        <span className="sd-thread-subject">{conversation.subject}</span>
                        <span className="sd-thread-preview">{last?.body ?? "No messages yet."}</span>
                      </span>
                      {conversation.unread && <span className="sd-unread-dot" />}
                    </button>
                  );
                })
              ) : (
                <div className="sd-thread-none">No conversations match "{query}".</div>
              )}
            </div>
          </aside>

          <section className="sd-thread-panel">
            {active ? (
              <>
                <header className="sd-thread-head">
                  <span className="sd-avatar sd-avatar-lg">{initials(active.buyerName)}</span>
                  <div>
                    <h2>{active.buyerCompany}</h2>
                    <p>{active.buyerName} · {active.buyerEmail}</p>
                  </div>
                  <div className="sd-thread-head-meta">
                    <span>{active.subject}</span>
                    {active.productName && <small>{active.productName}</small>}
                  </div>
                </header>

                <div className="sd-thread-messages" ref={threadRef}>
                  {active.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`sd-bubble ${message.sender === "SUPPLIER" ? "is-out" : "is-in"}`}
                    >
                      <p>{message.body}</p>
                      <small>{formatDateTime(message.at)}</small>
                    </div>
                  ))}
                </div>

                <form className="sd-reply-box" onSubmit={sendReply}>
                  <textarea
                    rows={2}
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder={`Reply to ${active.buyerName}…`}
                    aria-label="Reply message"
                  />
                  <div className="sd-reply-foot">
                    {sendError ? <span className="sd-field-error">{sendError}</span> : <span className="sd-muted">Replies are shared with the buyer by email.</span>}
                    <button type="submit" className="sd-btn sd-btn-primary" disabled={sending || !reply.trim()}>
                      {sending ? "Sending…" : "Send reply"} <SendIcon className="sd-icon" />
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <EmptyState icon={<MailIcon className="sd-icon-xl" />} title="Select a conversation" description="Choose a buyer thread to read and reply." />
            )}
          </section>
        </div>
      ) : (
        <div className="sd-card">
          <EmptyState
            icon={<MailIcon className="sd-icon-xl" />}
            title="No messages yet."
            description="When buyers contact you about a product or order, conversations appear here."
          />
        </div>
      )}
    </div>
  );
}
