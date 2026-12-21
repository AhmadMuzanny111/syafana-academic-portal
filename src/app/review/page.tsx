"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, MessageSquarePlus, Send, Trash2 } from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import {
  formatHumanLabel,
  formatNaturalDateTime,
  sanitizeHumanText,
} from "@/lib/constants";
import { Role } from "@prisma/client";

interface ThreadItem {
  id: string;
  title: string;
  status: "NEEDS_FOLLOWUP" | "RESOLVED";
  authorRole: Role;
  createdAt: string;
  author: { id: string; name: string; role: Role };
  event: { id: string; title: string; startDate: string } | null;
  replies: Array<{
    id: string;
    body: string;
    authorRole: Role;
    createdAt: string;
    author: { id: string; name: string; role: Role };
  }>;
}

export default function ReviewPage() {
  const [actor, setActor] = useState<ClientActor | null>(null);
  const [threads, setThreads] = useState<ThreadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const loadThreads = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/review/threads");
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Akses ditolak.");
        setThreads([]);
      } else {
        setThreads(data.threads ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/review/threads")
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setErrorMsg(data.error ?? "Akses ditolak.");
          setThreads([]);
        } else {
          setErrorMsg(null);
          setThreads(data.threads ?? []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [actor?.role]);

  async function handleCreateThread(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/review/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle, initialBody: newBody }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Gagal membuat utas.");
        return;
      }
      setNewTitle("");
      setNewBody("");
      await loadThreads();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendReply(threadId: string) {
    const body = (replyDrafts[threadId] ?? "").trim();
    if (!body) return;
    const res = await fetch(`/api/review/threads/${threadId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    });
    if (res.ok) {
      setReplyDrafts((prev) => ({ ...prev, [threadId]: "" }));
      await loadThreads();
    }
  }

  async function handleToggleStatus(threadId: string, nextStatus: "NEEDS_FOLLOWUP" | "RESOLVED") {
    const res = await fetch(`/api/review/threads/${threadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await loadThreads();
    } else {
      const data = await res.json();
      setErrorMsg(data.error ?? "Gagal mengubah status.");
    }
  }

  async function handleDeleteThread(threadId: string) {
    if (!window.confirm("Hapus utas diskusi ini secara permanen?")) return;
    setErrorMsg(null);
    const res = await fetch(`/api/review/threads/${threadId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadThreads();
    } else {
      const data = await res.json();
      setErrorMsg(data.error ?? "Gagal menghapus utas.");
    }
  }

  const canResolve =
    actor !== null &&
    ["ADMIN_AKADEMIK", "HEAD_LEVEL", "VP_AKADEMIK", "PRINCIPAL"].includes(actor.role);

  function canDeleteThread(t: ThreadItem) {
    if (!actor) return false;
    return (
      ["ADMIN_AKADEMIK", "VP_AKADEMIK", "PRINCIPAL"].includes(actor.role) ||
      t.author.id === actor.id
    );
  }

  return (
    <AppShell onActorChange={setActor}>
      <div className="space-y-6">
        <div className="bg-[#FFFFFF] border border-stone-200 rounded-[8px] p-6 flex items-center justify-between">
          <h1 className="font-editorial text-2xl md:text-3xl lg:text-4xl font-semibold leading-snug text-[#0B2545]">
            Tinjauan & Masukan
          </h1>
          <span className="px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 bg-[#0072BC] text-white text-sm font-bold">
            {threads.length} Utas
          </span>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-[8px] bg-[#FEF2F2] border border-[#B91C1C] text-sm text-[#B91C1C] font-semibold">
            {errorMsg}
          </div>
        )}

        {actor && actor.role !== "ORANG_TUA" && (
          <form
            onSubmit={handleCreateThread}
            className="bg-[#FFFFFF] border border-stone-200 rounded-[8px] p-6 space-y-4"
          >
            <div className="inline-flex items-center gap-2 text-base font-bold text-[#0072BC]">
              <MessageSquarePlus className="w-5 h-5" />
              <span>Utas Baru</span>
            </div>
            <div>
              <label htmlFor="thread-title" className="sr-only">
                Judul Topik
              </label>
              <input
                id="thread-title"
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Judul topik..."
                className="w-full min-h-[44px] px-4 text-base border border-stone-300 rounded-[8px] focus:outline-none focus:border-[#0072BC]"
              />
            </div>
            <div>
              <label htmlFor="thread-body" className="sr-only">
                Catatan Masukan
              </label>
              <textarea
                id="thread-body"
                rows={3}
                required
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Catatan masukan..."
                className="w-full p-4 text-base border border-stone-300 rounded-[8px] focus:outline-none focus:border-[#0072BC]"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-6 rounded-[8px] bg-[#0B2545] hover:bg-[#133863] text-white text-sm font-semibold"
              >
                {submitting ? "Mengirim..." : "Kirim Utas"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="bg-[#FFFFFF] border border-stone-200 rounded-[8px] p-10 text-center text-base text-[#334155]">
            Memuat...
          </div>
        ) : threads.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-stone-200 rounded-[8px] p-12 text-center space-y-2">
            <MessageSquarePlus className="w-10 h-10 text-[#334155] mx-auto" />
            <p className="text-base font-semibold text-[#334155]">Belum ada utas tinjauan</p>
          </div>
        ) : (
          <div className="space-y-5">
            {threads.map((t, idx) => (
              <div
                key={t.id}
                style={{ animationDelay: `${idx * 70}ms` }}
                className=" bg-[#FFFFFF] border border-stone-200 rounded-[8px] p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full whitespace-nowrap shrink-0 text-xs font-bold ${
                          t.status === "RESOLVED"
                            ? "bg-[#0072BC] text-white"
                            : "bg-[#B91C1C] text-white"
                        }`}
                      >
                        {t.status === "RESOLVED" ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {formatHumanLabel(t.status)}
                      </span>
                      <span className="text-sm font-medium text-[#334155]">
                        {t.author.name} — {formatHumanLabel(t.authorRole)}
                      </span>
                    </div>
                    <h2 className="font-editorial text-xl md:text-2xl font-semibold text-[#0F172A]">
                      {sanitizeHumanText(t.title)}
                    </h2>
                  </div>

                  {(canResolve || canDeleteThread(t)) && (
                    <div className="flex items-center gap-2 shrink-0">
                      {canResolve && (
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleStatus(
                              t.id,
                              t.status === "RESOLVED" ? "NEEDS_FOLLOWUP" : "RESOLVED"
                            )
                          }
                          className="min-h-[44px] px-4 rounded-[8px] border border-stone-300 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 shrink-0"
                        >
                          {t.status === "RESOLVED" ? "Buka Lagi" : "Selesaikan"}
                        </button>
                      )}
                      {canDeleteThread(t) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteThread(t.id)}
                          aria-label={`Hapus utas ${t.title}`}
                          className="min-h-[44px] px-3.5 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] text-sm font-semibold inline-flex items-center gap-1.5 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  {t.replies.map((r) => (
                    <div
                      key={r.id}
                      className="p-4 rounded-[8px] bg-[#F7F6F2] border border-stone-200"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#334155] mb-1.5">
                        <span className="font-bold text-[#0F172A]">
                          {r.author.name} — {formatHumanLabel(r.authorRole)}
                        </span>
                        <span>{formatNaturalDateTime(r.createdAt)}</span>
                      </div>
                      <p className="text-base text-[#0F172A] leading-relaxed">
                        {sanitizeHumanText(r.body)}
                      </p>
                    </div>
                  ))}
                </div>

                {actor && actor.role !== "ORANG_TUA" && (
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <input
                      type="text"
                      aria-label="Tulis balasan"
                      value={replyDrafts[t.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      placeholder="Tulis balasan..."
                      className="flex-1 min-h-[44px] px-4 text-base border border-stone-300 rounded-[8px] focus:outline-none focus:border-[#0072BC]"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendReply(t.id)}
                      className="min-h-[44px] px-5 rounded-[8px] bg-[#0B2545] hover:bg-[#133863] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>Balas</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
