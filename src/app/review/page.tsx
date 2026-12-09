"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, MessageSquarePlus, Send } from "lucide-react";
import { AppShell, ClientActor } from "@/components/AppShell";
import { ROLE_META } from "@/lib/constants";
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

  const canResolve =
    actor !== null &&
    ["ADMIN_AKADEMIK", "HEAD_LEVEL", "VP_AKADEMIK", "PRINCIPAL"].includes(actor.role);

  return (
    <AppShell onActorChange={setActor}>
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-5 flex items-center justify-between">
          <h1 className="text-lg font-bold text-[#0F172A]">Tinjauan & Masukan</h1>
          <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1E40AF] text-xs font-semibold font-mono-code">
            {threads.length} Utas
          </span>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-[10px] bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold">
            {errorMsg}
          </div>
        )}

        {actor && actor.role !== "ORANG_TUA" && (
          <form
            onSubmit={handleCreateThread}
            className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-5 space-y-3"
          >
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E40AF]">
              <MessageSquarePlus className="w-4 h-4" />
              <span>Utas Baru</span>
            </div>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Judul topik..."
              className="w-full h-9 px-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#3B82F6]"
            />
            <textarea
              rows={2}
              required
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Catatan masukan..."
              className="w-full p-2.5 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#3B82F6]"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="h-9 px-4 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold"
              >
                {submitting ? "Mengirim..." : "Kirim"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-8 text-center text-xs text-slate-500">
            Memuat...
          </div>
        ) : threads.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-10 text-center space-y-2">
            <MessageSquarePlus className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-medium text-slate-500">Belum ada utas tinjauan</p>
          </div>
        ) : (
          <div className="space-y-4">
            {threads.map((t) => (
              <div
                key={t.id}
                className="bg-[#FFFFFF] border border-slate-200 rounded-[10px] p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          t.status === "RESOLVED"
                            ? "bg-[#EFF6FF] text-[#1E40AF] border-blue-200"
                            : "bg-amber-50 text-[#B45309] border-amber-200"
                        }`}
                      >
                        {t.status === "RESOLVED" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {t.status === "RESOLVED" ? "Selesai" : "Tindak Lanjut"}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {t.author.name} • {ROLE_META[t.authorRole]?.shortLabel}
                      </span>
                    </div>
                    <h2 className="text-sm font-bold text-[#0F172A]">{t.title}</h2>
                  </div>

                  {canResolve && (
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleStatus(
                          t.id,
                          t.status === "RESOLVED" ? "NEEDS_FOLLOWUP" : "RESOLVED"
                        )
                      }
                      className="h-8 px-3 rounded-[8px] border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
                    >
                      {t.status === "RESOLVED" ? "Buka Lagi" : "Selesaikan"}
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {t.replies.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-[8px] bg-[#F8FAFC] border border-slate-200"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                        <span className="font-semibold text-[#0F172A]">
                          {r.author.name} • {ROLE_META[r.authorRole]?.shortLabel}
                        </span>
                        <span className="font-mono-code">
                          {new Date(r.createdAt).toLocaleString("id-ID")}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">{r.body}</p>
                    </div>
                  ))}
                </div>

                {actor && actor.role !== "ORANG_TUA" && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={replyDrafts[t.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      placeholder="Tulis balasan..."
                      className="flex-1 h-9 px-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#3B82F6]"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendReply(t.id)}
                      className="h-9 px-3.5 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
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
