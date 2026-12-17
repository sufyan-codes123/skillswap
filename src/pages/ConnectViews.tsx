import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Flame,
  Flag,
  GraduationCap,
  Minus,
  Paperclip,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  Video,
} from 'lucide-react';
import type { ActiveCallRequest } from '../components/CallPanel.tsx';
import { Avatar, Modal, StatusLabel } from '../components/Ui.tsx';
import { api } from '../lib/api.ts';
import { realtime } from '../lib/realtime.ts';
import type {
  ChatMessage,
  CreditTransaction,
  LearningGoal,
  LearningResource,
  PublicUser,
  SessionItem,
  SkillLevel,
} from '../types.ts';

export function MessagesView({
  me,
  initialPartnerId,
  onStartCall,
  onNotify,
}: {
  me: PublicUser;
  initialPartnerId?: number;
  onStartCall: (req: ActiveCallRequest) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [contacts, setContacts] = useState<PublicUser[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(initialPartnerId || null);
  const [thread, setThread] = useState<ChatMessage[]>([]);
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [text, setText] = useState('');
  const [partnerTyping, setPartnerTyping] = useState(false);

  const [shareOpen, setShareOpen] = useState(false);
  const [selectedResId, setSelectedResId] = useState<number | ''>('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inappropriate Behavior');
  const [reportDetails, setReportDetails] = useState('');

  const boxRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const partnerTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadContactsAndResources = useCallback(async () => {
    try {
      const [cs, rs] = await Promise.all([api.getContacts(), api.getResources()]);
      setContacts(cs);
      setResources(rs);
      setSelectedId((prev) => {
        if (initialPartnerId && cs.some((c) => c.id === initialPartnerId)) return initialPartnerId;
        if (prev && cs.some((c) => c.id === prev)) return prev;
        return cs[0]?.id ?? null;
      });
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }, [initialPartnerId, onNotify]);

  useEffect(() => {
    void loadContactsAndResources();
  }, [loadContactsAndResources]);

  useEffect(() => {
    if (!selectedId) {
      setThread([]);
      return;
    }
    api
      .getThread(selectedId)
      .then(setThread)
      .catch((err) => onNotify((err as Error).message, 'error'));
  }, [selectedId, onNotify]);

  useEffect(() => {
    if (boxRef.current) {
      boxRef.current.scrollTop = boxRef.current.scrollHeight;
    }
  }, [thread, partnerTyping]);

  useEffect(() => {
    const offMsg = realtime.on('chat:message', (msg: ChatMessage) => {
      if (
        selectedId &&
        ((msg.senderId === me.id && msg.receiverId === selectedId) ||
          (msg.senderId === selectedId && msg.receiverId === me.id))
      ) {
        setThread((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        setPartnerTyping(false);
      }
    });

    const offTyping = realtime.on('chat:typing', (p: { fromUserId: number; typing: boolean }) => {
      if (p.fromUserId === selectedId) {
        setPartnerTyping(p.typing);
        if (partnerTypingTimerRef.current) clearTimeout(partnerTypingTimerRef.current);
        if (p.typing) {
          partnerTypingTimerRef.current = setTimeout(() => setPartnerTyping(false), 3500);
        }
      }
    });

    const offPresence = realtime.on('presence:update', (p: { userId: number; liveConnected: boolean; availabilityStatus: any }) => {
      setContacts((prev) =>
        prev.map((c) =>
          c.id === p.userId ? { ...c, liveConnected: p.liveConnected, availabilityStatus: p.availabilityStatus } : c
        )
      );
    });

    return () => {
      offMsg();
      offTyping();
      offPresence();
    };
  }, [selectedId, me.id]);

  const activePartner = contacts.find((c) => c.id === selectedId) || null;

  const handleTyping = (val: string) => {
    setText(val);
    if (!selectedId) return;
    realtime.send('chat:typing', { targetUserId: selectedId, typing: true });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      realtime.send('chat:typing', { targetUserId: selectedId, typing: false });
    }, 1500);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !text.trim()) return;
    try {
      const sent = await api.sendMessage({ partnerId: selectedId, text });
      setText('');
      realtime.send('chat:typing', { targetUserId: selectedId, typing: false });
      setThread((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleShareResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !selectedResId) return;
    const res = resources.find((r) => r.id === Number(selectedResId));
    if (!res) return;
    try {
      const sent = await api.sendMessage({
        partnerId: selectedId,
        text: `Shared study resource: ${res.title}`,
        resourceId: res.id,
      });
      setThread((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
      setShareOpen(false);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePartner) return;
    try {
      await api.reportUser({ reportedUserId: activePartner.id, reason: reportReason, details: reportDetails });
      setReportOpen(false);
      setReportDetails('');
      onNotify('Report submitted.', 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5 py-2">
      <div>
        <h1 className="text-2xl font-bold text-[#14172b]">In-Platform Messaging & Live Calls</h1>
        <p className="mt-1 text-sm text-[#6c738d]">
          Chat in real time, share study resources, and launch encrypted peer-to-peer audio or video calls.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-3 lg:col-span-4">
          {contacts.length ? (
            <div className="space-y-1">
              {contacts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition ${
                    c.id === selectedId ? 'bg-[#eef0ff]' : 'hover:bg-[#f7f8fc]'
                  }`}
                >
                  <Avatar name={c.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[#14172b]">{c.name}</div>
                    {c.privacy.showOnlineStatus && (
                      <StatusLabel status={c.availabilityStatus} liveConnected={c.liveConnected} />
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="p-3 text-sm text-[#6c738d]">Match or book a session to unlock chat.</p>
          )}
        </div>

        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-4 lg:col-span-8">
          {activePartner ? (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e7f1] pb-3">
                <div>
                  <div className="font-bold text-[#14172b]">{activePartner.name}</div>
                  {activePartner.privacy.showOnlineStatus && (
                    <StatusLabel status={activePartner.availabilityStatus} liveConnected={activePartner.liveConnected} />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onStartCall({ targetUserId: activePartner.id, targetName: activePartner.name, callType: 'audio' })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Audio
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onStartCall({ targetUserId: activePartner.id, targetName: activePartner.name, callType: 'video' })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#3730a3]/25 bg-[#eef0ff] px-3 py-1.5 text-xs font-semibold text-[#3730a3] hover:bg-[#dfe2ff]"
                  >
                    <Video className="h-3.5 w-3.5" />
                    Video
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedResId(resources[0]?.id ?? '');
                      setShareOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e7f1] px-3 py-1.5 text-xs font-semibold text-[#14172b] hover:border-[#3730a3]"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    Share Resource
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    title="Report user"
                    className="rounded-xl border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div
                ref={boxRef}
                className="mb-3 flex h-[380px] flex-col gap-2.5 overflow-y-auto rounded-xl border border-[#e4e7f1] bg-[#f7f8fc] p-4"
              >
                {thread.length ? (
                  thread.map((m) => {
                    const isMe = m.senderId === me.id;
                    const att = m.resourceId ? resources.find((r) => r.id === m.resourceId) : null;
                    return (
                      <div
                        key={m.id}
                        className={`max-w-[78%] rounded-xl px-3.5 py-2.5 text-sm ${
                          isMe
                            ? 'self-end bg-[#3730a3] text-white'
                            : 'self-start border border-[#e4e7f1] bg-white text-[#14172b]'
                        }`}
                      >
                        <div>{m.text}</div>
                        {att && (
                          <div className="mt-2 rounded-lg border border-[#e4e7f1] bg-[#f7f8fc] p-2 text-xs text-[#14172b]">
                            <strong>{att.title}</strong>
                            {att.url && (
                              <a
                                href={att.url}
                                target="_blank"
                                rel="noreferrer"
                                className="ml-2 inline-flex items-center gap-1 text-[#3730a3] underline"
                              >
                                Open <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="m-auto text-xs text-[#6c738d]">Start the conversation in real time.</div>
                )}
                {partnerTyping && (
                  <div className="self-start text-xs italic text-[#6c738d]">{activePartner.name} is typing...</div>
                )}
              </div>

              <form onSubmit={handleSend} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={text}
                  onChange={(e) => handleTyping(e.target.value)}
                  placeholder="Type a message (no phone numbers or emails)..."
                  className="flex-1 rounded-xl border border-[#e4e7f1] px-3.5 py-2 text-sm focus:border-[#3730a3] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#3730a3] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2e278c]"
                >
                  <Send className="h-4 w-4" />
                  Send
                </button>
              </form>
            </>
          ) : (
            <p className="py-12 text-center text-sm text-[#6c738d]">Select a partner on the left to chat.</p>
          )}
        </div>
      </div>

      <Modal open={shareOpen} title="Share Resource in Chat" onClose={() => setShareOpen(false)}>
        <form onSubmit={handleShareResource} className="space-y-3">
          {resources.length ? (
            <select
              value={selectedResId}
              onChange={(e) => setSelectedResId(Number(e.target.value))}
              className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
            >
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.skill})
                </option>
              ))}
            </select>
          ) : (
            <p className="text-sm text-[#6c738d]">Add a learning resource first in the Learning Resources tab.</p>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShareOpen(false)} className="rounded-xl border px-4 py-2 text-xs">
              Cancel
            </button>
            {resources.length > 0 && (
              <button type="submit" className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white">
                Share
              </button>
            )}
          </div>
        </form>
      </Modal>

      <Modal open={reportOpen} title={`Report ${activePartner?.name || ''}`} onClose={() => setReportOpen(false)}>
        <form onSubmit={handleReport} className="space-y-3">
          <select
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          >
            <option>Inappropriate Behavior</option>
            <option>Missed Scheduled Session</option>
            <option>Sharing Prohibited Contact Info</option>
          </select>
          <textarea
            rows={3}
            required
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Provide details..."
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReportOpen(false)} className="rounded-xl border px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white">
              Submit Report
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ResourcesView({
  me,
  onNotify,
}: {
  me: PublicUser;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [contacts, setContacts] = useState<PublicUser[]>([]);
  const [filter, setFilter] = useState<'all' | 'document' | 'link' | 'note'>('all');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    type: 'note' as 'note' | 'link' | 'document',
    title: '',
    skill: '',
    sharedWithId: '' as string,
    url: '',
    content: '',
  });

  const load = useCallback(async () => {
    try {
      const [rs, cs] = await Promise.all([api.getResources(), api.getContacts()]);
      setResources(rs);
      setContacts(cs);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }, [onNotify]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = resources.filter(
    (r) =>
      (filter === 'all' || r.type === filter) &&
      (!search || `${r.title} ${r.skill}`.toLowerCase().includes(search.toLowerCase()))
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.addResource({
        type: form.type,
        title: form.title,
        skill: form.skill,
        sharedWithId: form.sharedWithId ? Number(form.sharedWithId) : null,
        url: form.url || undefined,
        content: form.content || undefined,
      });
      setAddOpen(false);
      setForm({ type: 'note', title: '', skill: '', sharedWithId: '', url: '', content: '' });
      onNotify('Resource saved.', 'success');
      void load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteResource(id);
      onNotify('Resource removed.', 'info');
      void load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14172b]">Learning Resources</h1>
          <p className="mt-1 text-sm text-[#6c738d]">Share documents, study links, and lesson notes with partners.</p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2e278c]"
        >
          <Plus className="h-4 w-4" />
          Add Resource
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#e4e7f1] bg-[#f1f3f9] p-1">
          {(
            [
              ['all', 'All'],
              ['document', 'Documents'],
              ['link', 'Links'],
              ['note', 'Notes'],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filter === k ? 'bg-white text-[#14172b] shadow-xs' : 'text-[#4b526d]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search resources..."
          className="w-full max-w-xs rounded-xl border border-[#e4e7f1] bg-white px-3.5 py-2 text-sm"
        />
      </div>

      {filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => (
            <div key={r.id} className="flex flex-col rounded-2xl border border-[#e4e7f1] bg-white p-5">
              <div className="mb-1 text-xs font-semibold capitalize text-[#3730a3]">
                {r.type} · {r.skill}
              </div>
              <h3 className="text-base font-bold text-[#14172b]">{r.title}</h3>
              <p className="mt-2 flex-1 whitespace-pre-line text-xs text-[#4b526d]">{r.content || r.fileName || ''}</p>
              <div className="mt-4 flex items-center justify-between border-t border-[#e4e7f1] pt-3 text-xs">
                <span className="text-[#6c738d]">By {r.ownerName}</span>
                <div className="flex items-center gap-2">
                  {r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#e4e7f1] px-2.5 py-1 font-semibold text-[#14172b] hover:border-[#3730a3] hover:text-[#3730a3]"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {r.ownerId === me.id && (
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      className="rounded-lg border border-red-200 p-1 text-red-600 hover:bg-red-50"
                      title="Delete resource"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-10 text-center text-sm text-[#6c738d]">
          <FileText className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          No learning resources yet.
        </div>
      )}

      <Modal open={addOpen} title="Add Learning Resource" onClose={() => setAddOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-3">
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value as 'note' | 'link' | 'document' })}
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          >
            <option value="note">Study Note</option>
            <option value="link">Study Link</option>
            <option value="document">Document</option>
          </select>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Title"
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            value={form.skill}
            onChange={(e) => setForm({ ...form, skill: e.target.value })}
            placeholder="Skill (e.g. Python, Figma)"
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <select
            value={form.sharedWithId}
            onChange={(e) => setForm({ ...form, sharedWithId: e.target.value })}
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          >
            <option value="">All Matched Partners</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="url"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            placeholder="https://... (optional link)"
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="Notes or summary"
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white">
              Save Resource
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CreditsView({ me }: { me: PublicUser }) {
  const [txs, setTxs] = useState<CreditTransaction[]>([]);
  const [filter, setFilter] = useState<'all' | 'earned' | 'spent'>('all');

  const load = useCallback(() => {
    api
      .getCreditTransactions()
      .then(setTxs)
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const off = realtime.on('credits:updated', load);
    return () => off();
  }, [load]);

  const earned = txs.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);
  const spent = txs.filter((t) => t.amount < 0).reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const list = txs.filter((t) => (filter === 'all' ? true : filter === 'earned' ? t.amount > 0 : t.amount < 0));

  return (
    <div className="space-y-5 py-2">
      <div>
        <h1 className="text-2xl font-bold text-[#14172b]">Credit Transaction History</h1>
        <p className="mt-1 text-sm text-[#6c738d]">
          Virtual credits have no monetary value and track teaching and learning exchanges.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <div className="text-xs text-[#6c738d]">Current Balance</div>
          <div className="ss-mono mt-1 text-3xl font-bold text-[#3730a3]">{me.credits}</div>
        </div>
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <div className="text-xs text-[#6c738d]">Credits Earned</div>
          <div className="ss-mono mt-1 text-3xl font-bold text-emerald-700">+{earned}</div>
        </div>
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <div className="text-xs text-[#6c738d]">Credits Spent</div>
          <div className="ss-mono mt-1 text-3xl font-bold text-red-600">-{spent}</div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#14172b]">Ledger</h2>
          <div className="inline-flex rounded-xl border border-[#e4e7f1] bg-[#f1f3f9] p-1">
            {(
              [
                ['all', 'All'],
                ['earned', 'Earned'],
                ['spent', 'Spent'],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                  filter === k ? 'bg-white text-[#14172b] shadow-xs' : 'text-[#4b526d]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#e4e7f1] text-xs text-[#6c738d]">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Skill</th>
                <th className="py-2 pr-3">Partner</th>
                <th className="py-2 pr-3">Details</th>
                <th className="py-2 pr-3 text-right">Amount</th>
                <th className="py-2 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4e7f1]">
              {list.map((t) => (
                <tr key={t.id}>
                  <td className="ss-mono py-2.5 pr-3 text-xs">{t.createdAt}</td>
                  <td className="py-2.5 pr-3 text-xs capitalize">{t.type.replace('_', ' ')}</td>
                  <td className="py-2.5 pr-3 text-xs font-semibold">{t.skill}</td>
                  <td className="py-2.5 pr-3 text-xs">{t.partnerName}</td>
                  <td className="py-2.5 pr-3 text-xs text-[#6c738d]">{t.description}</td>
                  <td
                    className={`ss-mono py-2.5 pr-3 text-right text-xs font-bold ${
                      t.amount >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {t.amount >= 0 ? `+${t.amount}` : t.amount}
                  </td>
                  <td className="ss-mono py-2.5 text-right text-xs">{t.balanceAfter}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ProgressView({
  me,
  onNotify,
}: {
  me: PublicUser;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [goals, setGoals] = useState<LearningGoal[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    skill: '',
    targetLevel: 'Intermediate' as SkillLevel,
    targetSessions: 4,
    deadline: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });

  const load = useCallback(async () => {
    try {
      const [s, g] = await Promise.all([api.getSessions(), api.getGoals()]);
      setSessions(s);
      setGoals(g);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }, [onNotify]);

  useEffect(() => {
    void load();
  }, [load]);

  const done = sessions.filter((s) => s.status === 'completed');
  const taughtCount = done.filter((s) => s.role === 'teach').length;

  const badges = [
    { label: 'First Lesson Completed', unlocked: done.length >= 1, Icon: CheckCircle2 },
    { label: 'Consistent Swapper (3+ lessons)', unlocked: done.length >= 3, Icon: Flame },
    { label: 'Dedicated Mentor (2+ taught)', unlocked: taughtCount >= 2, Icon: GraduationCap },
    { label: 'Top Rated Partner (4.5+)', unlocked: me.rating >= 4.5, Icon: Star },
    { label: 'Verified Member', unlocked: me.emailVerified, Icon: ShieldCheck },
  ];

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.addGoal({ ...form, notes: '' });
      setAddOpen(false);
      setForm({ ...form, skill: '' });
      onNotify('Learning goal created.', 'success');
      void load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleStep = async (g: LearningGoal, delta: number) => {
    try {
      await api.updateGoal({ id: g.id, completedSessions: g.completedSessions + delta });
      void load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteGoal(id);
      void load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6 py-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14172b]">Learning Progress & Badges</h1>
          <p className="mt-1 text-sm text-[#6c738d]">Track learning goals, completed lessons, and earned milestones.</p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2e278c]"
        >
          New Learning Goal
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
            <h2 className="mb-3 text-base font-bold text-[#14172b]">Learning Goals</h2>
            {goals.length ? (
              <div className="space-y-3">
                {goals.map((g) => {
                  const pct = Math.min(100, Math.round((g.completedSessions / g.targetSessions) * 100));
                  return (
                    <div key={g.id} className="rounded-xl border border-[#e4e7f1] p-3.5">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="text-sm">
                          <strong className="text-[#14172b]">{g.skill}</strong>{' '}
                          <span className="text-xs text-[#6c738d]">
                            ({g.targetLevel}) · Due {g.deadline}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleStep(g, -1)}
                            className="rounded-lg border border-[#e4e7f1] p-1 hover:bg-[#f7f8fc]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="ss-mono px-2 text-xs">
                            {g.completedSessions}/{g.targetSessions}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStep(g, 1)}
                            className="rounded-lg border border-[#e4e7f1] p-1 hover:bg-[#f7f8fc]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(g.id)}
                            className="ml-1 rounded-lg border border-red-200 p-1 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#f1f3f9]">
                        <div className="h-full rounded-full bg-[#0f766e]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-[#6c738d]">No learning goals added yet.</p>
            )}
          </div>

          <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
            <h2 className="mb-3 text-base font-bold text-[#14172b]">Completed Lessons ({done.length})</h2>
            {done.length ? (
              <div className="divide-y divide-[#e4e7f1]">
                {done.map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-2.5 text-xs">
                    <span>
                      <strong>{s.skill}</strong> · {s.partner.name}
                    </span>
                    <span className="ss-mono text-[#6c738d]">{s.date}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#6c738d]">No completed lessons yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5 lg:col-span-5">
          <h2 className="mb-3 text-base font-bold text-[#14172b]">Achievement Badges</h2>
          <div className="space-y-2.5">
            {badges.map(({ label, unlocked, Icon }) => (
              <div
                key={label}
                className={`flex items-center justify-between rounded-xl border border-[#e4e7f1] p-3 ${
                  unlocked ? 'bg-white' : 'bg-[#f7f8fc] opacity-70'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#14172b]">
                  <Icon className="h-4 w-4 text-amber-500" />
                  <span>{label}</span>
                </div>
                <span className={`text-xs font-semibold ${unlocked ? 'text-emerald-700' : 'text-[#6c738d]'}`}>
                  {unlocked ? 'Earned' : 'Locked'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={addOpen} title="New Learning Goal" onClose={() => setAddOpen(false)}>
        <form onSubmit={handleCreateGoal} className="space-y-3">
          <input
            type="text"
            required
            value={form.skill}
            onChange={(e) => setForm({ ...form, skill: e.target.value })}
            placeholder="Skill name"
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <select
            value={form.targetLevel}
            onChange={(e) => setForm({ ...form, targetLevel: e.target.value as SkillLevel })}
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          >
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
          <input
            type="number"
            min={1}
            value={form.targetSessions}
            onChange={(e) => setForm({ ...form, targetSessions: Number(e.target.value) })}
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white">
              Create Goal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
