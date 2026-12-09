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
      setErrorMsg(data.error ?? "Gagal mengubah status utas.");
    }
  }

  const canResolve =
    actor !== null &&
    ["ADMIN_AKADEMIK", "HEAD_LEVEL", "VP_AKADEMIK", "PRINCIPAL"].includes(actor.role);

  return (
    <AppShell onActorChange={setActor}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Review & Masukan Kolaboratif
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Koordinasi Guru, Head Level, dan VP Akademik untuk sinkronisasi jadwal TA 2026/2027.
          </p>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-[10px] bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
            {errorMsg}
          </div>
        )}

        {actor && actor.role !== "ORANG_TUA" && (
          <form
            onSubmit={handleCreateThread}
            className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3.5"
          >
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0F5132]">
              <MessageSquarePlus className="w-4 h-4" />
              <span>Buka Utas Masukan Baru</span>
            </div>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Topik masukan atau penyesuaian jadwal..."
              className="w-full h-10 px-3.5 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#0F5132]"
            />
            <textarea
              rows={2}
              required
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Jelaskan detail usulan atau potensi bentrok..."
              className="w-full p-3 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#0F5132]"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="h-9 px-4 rounded-[8px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold transition-colors"
              >
                {submitting ? "Mengirim..." : "Kirim Utas Review"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-10 text-center text-xs text-slate-500">
            Memuat utas review...
          </div>
        ) : (
          <div className="space-y-4">
            {threads.map((t) => (
              <div
                key={t.id}
                className="bg-[#FFFFFF] border border-slate-200/80 rounded-[10px] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          t.status === "RESOLVED"
                            ? "bg-emerald-50 text-[#0F5132] border-emerald-200"
                            : "bg-amber-50 text-[#B45309] border-amber-200"
                        }`}
                      >
                        {t.status === "RESOLVED" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {t.status === "RESOLVED" ? "Selesai" : "Perlu Tindak Lanjut"}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Oleh <strong className="text-slate-700">{t.author.name}</strong> (
                        {ROLE_META[t.authorRole]?.shortLabel})
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900">{t.title}</h2>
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
                      className="h-9 px-3.5 rounded-[8px] border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0 transition-colors"
                    >
                      {t.status === "RESOLVED" ? "Buka Kembali" : "Tandai Selesai"}
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {t.replies.map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 rounded-[8px] bg-[#F6F7F5] border border-slate-200/70"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                        <span className="font-semibold text-slate-800">
                          {r.author.name} • {ROLE_META[r.authorRole]?.shortLabel}
                        </span>
                        <span className="font-mono-code">
                          {new Date(r.createdAt).toLocaleString("id-ID")}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{r.body}</p>
                    </div>
                  ))}
                </div>

                {actor && actor.role !== "ORANG_TUA" && (
                  <div className="flex gap-2.5 pt-1">
                    <input
                      type="text"
                      value={replyDrafts[t.id] ?? ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      placeholder="Tulis tanggapan atau keputusan tindak lanjut..."
                      className="flex-1 h-9 px-3.5 text-xs border border-slate-200 rounded-[8px] focus:outline-none focus:border-[#0F5132]"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendReply(t.id)}
                      className="h-9 px-4 rounded-[8px] bg-[#0F5132] hover:bg-[#064E3B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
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
