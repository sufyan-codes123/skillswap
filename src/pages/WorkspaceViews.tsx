import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Flag,
  Lightbulb,
  MessageSquare,
  ShieldBan,
  Trash2,
  GraduationCap,
} from 'lucide-react';
import { Avatar, Modal, StarRating, StatusLabel } from '../components/Ui.tsx';
import { api } from '../lib/api.ts';
import { realtime } from '../lib/realtime.ts';
import type {
  LearningGoal,
  MatchUser,
  NotificationItem,
  PublicUser,
  SessionItem,
  SkillLevel,
} from '../types.ts';

const CATEGORIES = ['Programming', 'Design', 'Languages', 'Business', 'Media', 'Academics'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function DashboardView({
  me,
  onNavigate,
}: {
  me: PublicUser;
  onNavigate: (view: string) => void;
}) {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [matches, setMatches] = useState<MatchUser[]>([]);
  const [goals, setGoals] = useState<LearningGoal[]>([]);
  const [notifs, setNotifs] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [s, m, g, n] = await Promise.all([
        api.getSessions(),
        api.getMatches(),
        api.getGoals(),
        api.getNotifications(),
      ]);
      setSessions(s);
      setMatches(m);
      setGoals(g);
      setNotifs(n);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const off1 = realtime.on('session:updated', () => void load());
    const off2 = realtime.on('notification:new', () => void load());
    const off3 = realtime.on('presence:update', () => void load());
    return () => {
      off1();
      off2();
      off3();
    };
  }, [load]);

  const upcoming = sessions.filter((s) => ['accepted', 'pending'].includes(s.status));
  const completedCount = sessions.filter((s) => s.status === 'completed').length;

  return (
    <div className="space-y-6 py-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14172b]">Hello, {me.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6c738d]">
            <StatusLabel status={me.availabilityStatus} liveConnected />
            <span aria-hidden="true">·</span>
            <span>{me.emailVerified ? 'Verified Account' : 'Email verification pending'}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!me.emailVerified && (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              Verify Email
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="rounded-xl border border-[#e4e7f1] bg-white px-3.5 py-2 text-xs font-semibold text-[#14172b] hover:border-[#3730a3] hover:text-[#3730a3]"
          >
            Calendar
          </button>
          <button
            type="button"
            onClick={() => onNavigate('matches')}
            className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2e278c]"
          >
            Find Partners
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <div className="text-xs font-medium text-[#6c738d]">Virtual Credits</div>
          <div className="ss-mono mt-1 text-3xl font-bold text-[#3730a3]">{me.credits}</div>
          <button
            type="button"
            onClick={() => onNavigate('credits')}
            className="mt-2 text-xs font-medium text-[#3730a3] hover:underline"
          >
            Credit ledger
          </button>
        </div>
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <div className="text-xs font-medium text-[#6c738d]">Upcoming Sessions</div>
          <div className="ss-mono mt-1 text-3xl font-bold text-[#14172b]">{upcoming.length}</div>
          <button
            type="button"
            onClick={() => onNavigate('sessions')}
            className="mt-2 text-xs font-medium text-[#3730a3] hover:underline"
          >
            Manage schedule
          </button>
        </div>
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <div className="text-xs font-medium text-[#6c738d]">Completed Lessons</div>
          <div className="ss-mono mt-1 text-3xl font-bold text-emerald-700">{completedCount}</div>
          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className="mt-2 text-xs font-medium text-[#3730a3] hover:underline"
          >
            Progress & goals
          </button>
        </div>
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <div className="text-xs font-medium text-[#6c738d]">Partner Rating</div>
          <div className="ss-mono mt-1 text-3xl font-bold text-[#14172b]">{me.rating || '—'}</div>
          <div className="mt-2 text-xs text-[#6c738d]">{me.reviewCount} reviews</div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-8 text-center text-sm text-[#6c738d]">
          Loading workspace...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#14172b]">Upcoming & Pending Sessions</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('sessions')}
                  className="text-xs font-semibold text-[#3730a3] hover:underline"
                >
                  View all
                </button>
              </div>
              {upcoming.length ? (
                <div className="divide-y divide-[#e4e7f1]">
                  {upcoming.slice(0, 4).map((s) => (
                    <div key={s.id} className="flex items-center gap-3 py-3">
                      <Avatar name={s.partner.name} />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-[#14172b]">{s.skill}</div>
                        <div className="truncate text-xs text-[#6c738d]">
                          {s.role === 'teach' ? 'Teaching' : 'Learning from'} {s.partner.name} ·{' '}
                          <span className="ss-mono">
                            {s.date} {s.time}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-semibold capitalize text-[#4b526d]">{s.status}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#6c738d]">No upcoming sessions scheduled yet.</p>
              )}
            </div>

            <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#14172b]">Active Learning Goals</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('progress')}
                  className="text-xs font-semibold text-[#3730a3] hover:underline"
                >
                  Manage
                </button>
              </div>
              {goals.length ? (
                <div className="divide-y divide-[#e4e7f1]">
                  {goals.slice(0, 3).map((g) => {
                    const pct = Math.min(100, Math.round((g.completedSessions / g.targetSessions) * 100));
                    return (
                      <div key={g.id} className="py-3">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#14172b]">{g.skill}</span>
                          <span className="ss-mono text-[#4b526d]">
                            {g.completedSessions}/{g.targetSessions} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-[#f1f3f9]">
                          <div className="h-full rounded-full bg-[#0f766e]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[#6c738d]">No active goals yet.</p>
              )}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#14172b]">Recommended Partners</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('matches')}
                  className="text-xs font-semibold text-[#3730a3] hover:underline"
                >
                  Explore
                </button>
              </div>
              {matches.length ? (
                <div className="divide-y divide-[#e4e7f1]">
                  {matches.slice(0, 3).map((m) => (
                    <div key={m.id} className="flex items-center gap-3 py-3">
                      <Avatar name={m.name} tone={m.mutual ? 'teal' : 'brand'} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold text-[#14172b]">{m.name}</div>
                        <div className="truncate text-xs text-[#6c738d]">
                          Teaches {m.theyTeach} · {m.liveConnected ? 'Live now' : m.availabilityStatus}
                        </div>
                      </div>
                      <span className="ss-mono text-xs font-bold text-emerald-700">{m.score}%</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#6c738d]">Add skills to discover compatible partners.</p>
              )}
            </div>

            <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
              <h2 className="mb-3 text-base font-bold text-[#14172b]">Recent Alerts</h2>
              {notifs.length ? (
                <div className="divide-y divide-[#e4e7f1]">
                  {notifs.slice(0, 4).map((n) => (
                    <div key={n.id} className="py-2.5 text-xs">
                      <div className="font-semibold text-[#14172b]">{n.title}</div>
                      <div className="mt-0.5 text-[#6c738d]">{n.message}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#6c738d]">No alerts yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SkillsView({
  me,
  onUserUpdated,
  onNotify,
}: {
  me: PublicUser;
  onUserUpdated: (user: PublicUser) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [teachForm, setTeachForm] = useState({ name: '', level: 'Intermediate' as SkillLevel, category: 'Programming' });
  const [learnForm, setLearnForm] = useState({ name: '', level: 'Beginner' as SkillLevel, category: 'Design' });

  const handleAdd = async (type: 'teach' | 'learn', e: React.FormEvent) => {
    e.preventDefault();
    const form = type === 'teach' ? teachForm : learnForm;
    try {
      const updated = await api.addSkill({ type, ...form });
      onUserUpdated(updated);
      if (type === 'teach') setTeachForm({ ...teachForm, name: '' });
      else setLearnForm({ ...learnForm, name: '' });
      onNotify(`Added ${form.name} to your ${type} list.`, 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleRemove = async (type: 'teach' | 'learn', name: string) => {
    try {
      const updated = await api.removeSkill({ type, name });
      onUserUpdated(updated);
      onNotify(`Removed ${name}.`, 'info');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const renderColumn = (type: 'teach' | 'learn', title: string, Icon: typeof GraduationCap) => {
    const form = type === 'teach' ? teachForm : learnForm;
    const setForm = type === 'teach' ? setTeachForm : setLearnForm;
    const list = me[type];

    return (
      <div className="rounded-2xl border border-[#e4e7f1] bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <Icon className="h-5 w-5 text-[#3730a3]" />
          <h2 className="text-lg font-bold text-[#14172b]">{title}</h2>
        </div>

        <form onSubmit={(e) => handleAdd(type, e)} className="mb-5 grid gap-2 sm:grid-cols-12">
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Python, Figma, Spoken English"
            className="rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm sm:col-span-5"
          />
          <select
            value={form.level}
            onChange={(e) => setForm({ ...form, level: e.target.value as SkillLevel })}
            className="rounded-xl border border-[#e4e7f1] px-2.5 py-2 text-sm sm:col-span-3"
          >
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="rounded-xl border border-[#e4e7f1] px-2.5 py-2 text-sm sm:col-span-2"
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-[#3730a3] px-3 py-2 text-sm font-semibold text-white hover:bg-[#2e278c] sm:col-span-2"
          >
            Add
          </button>
        </form>

        {list.length ? (
          <div className="divide-y divide-[#e4e7f1]">
            {list.map((s) => (
              <div key={s.name} className="flex items-center justify-between py-3">
                <div>
                  <div className="font-semibold text-[#14172b]">{s.name}</div>
                  <div className="text-xs text-[#6c738d]">
                    {s.level} · {s.category}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(type, s.name)}
                  aria-label={`Remove ${s.name}`}
                  className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#6c738d]">No skills added yet.</p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 py-2">
      <div>
        <h1 className="text-2xl font-bold text-[#14172b]">Skill Management</h1>
        <p className="mt-1 text-sm text-[#6c738d]">
          Add skills you can teach and skills you want to learn so the matching engine can pair you accurately.
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {renderColumn('teach', 'Skills I Can Teach', GraduationCap)}
        {renderColumn('learn', 'Skills I Want to Learn', Lightbulb)}
      </div>
    </div>
  );
}

export function MatchesView({
  onNavigate,
  onNotify,
}: {
  onNavigate: (view: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [matches, setMatches] = useState<MatchUser[]>([]);
  const [filter, setFilter] = useState<'all' | 'mutual' | 'credit' | 'online'>('all');
  const [query, setQuery] = useState('');
  const [reqModal, setReqModal] = useState<MatchUser | null>(null);
  const [reqDate, setReqDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [reqTime, setReqTime] = useState('18:30');
  const [reqNotes, setReqNotes] = useState('');

  const [reportTarget, setReportTarget] = useState<MatchUser | null>(null);
  const [reportReason, setReportReason] = useState('Inappropriate Behavior');
  const [reportDetails, setReportDetails] = useState('');

  const load = useCallback(async () => {
    try {
      setMatches(await api.getMatches());
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }, [onNotify]);

  useEffect(() => {
    void load();
    const off = realtime.on('presence:update', () => void load());
    return () => off();
  }, [load]);

  const filtered = matches.filter((m) => {
    if (filter === 'mutual' && !m.mutual) return false;
    if (filter === 'credit' && m.mutual) return false;
    if (filter === 'online' && (!m.privacy.showOnlineStatus || (m.availabilityStatus !== 'online' && !m.liveConnected))) {
      return false;
    }
    if (query.trim()) {
      const hay = [m.name, ...m.teach.map((s) => s.name), ...m.learn.map((s) => s.name)].join(' ').toLowerCase();
      if (!hay.includes(query.toLowerCase())) return false;
    }
    return true;
  });

  const submitSessionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqModal || !reqModal.theyTeach) return;
    try {
      await api.requestSession({
        partnerId: reqModal.id,
        skill: reqModal.theyTeach,
        date: reqDate,
        time: reqTime,
        notes: reqNotes,
        exchangeMode: reqModal.mutual ? 'mutual' : 'credit',
      });
      onNotify(`Session request sent to ${reqModal.name}.`, 'success');
      setReqModal(null);
      setReqNotes('');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    try {
      await api.reportUser({ reportedUserId: reportTarget.id, reason: reportReason, details: reportDetails });
      onNotify('Safety report submitted.', 'success');
      setReportTarget(null);
      setReportDetails('');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleBlock = async (m: MatchUser) => {
    try {
      await api.blockUser(m.id);
      onNotify(`${m.name} has been blocked.`, 'info');
      void load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5 py-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14172b]">Smart Skill Matches & Recommendations</h1>
          <p className="mt-1 text-sm text-[#6c738d]">
            Mutual swaps are ranked first. Credit-based mentors are available when no direct mutual swap exists.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#e4e7f1] bg-[#f1f3f9] p-1">
          {(
            [
              ['all', 'All'],
              ['mutual', 'Mutual'],
              ['credit', 'Credit'],
              ['online', 'Online'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === k ? 'bg-white text-[#14172b] shadow-xs' : 'text-[#4b526d] hover:text-[#14172b]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by skill or partner name..."
          className="w-full max-w-sm rounded-xl border border-[#e4e7f1] bg-white px-3.5 py-2 text-sm focus:border-[#3730a3] focus:outline-none"
        />
      </div>

      {filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((m) => (
            <div key={m.id} className="flex flex-col rounded-2xl border border-[#e4e7f1] bg-white p-5">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Avatar name={m.name} tone={m.mutual ? 'teal' : 'brand'} />
                  <div>
                    <div className="font-bold text-[#14172b]">
                      {m.name} {m.emailVerified ? <span className="text-xs text-[#3730a3]">✓</span> : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <StarRating rating={m.rating} />
                      {m.privacy.showOnlineStatus && (
                        <StatusLabel status={m.availabilityStatus} liveConnected={m.liveConnected} />
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`ss-mono text-sm font-bold ${m.mutual ? 'text-emerald-700' : 'text-[#3730a3]'}`}>
                    {m.score}%
                  </div>
                  <div className="text-[11px] text-[#6c738d]">{m.mutual ? 'Mutual' : 'Credit'}</div>
                </div>
              </div>

              {m.privacy.showBio && m.bio && <p className="mb-3 text-xs text-[#4b526d]">{m.bio}</p>}

              <div className="space-y-1 text-xs text-[#14172b]">
                <div>
                  <span className="font-semibold">Teaches:</span>{' '}
                  {m.teach.map((s) => `${s.name} (${s.level})`).join(', ')}
                </div>
                <div>
                  <span className="font-semibold">Wants:</span>{' '}
                  {m.learn.map((s) => s.name).join(', ') || 'Open to suggestions'}
                </div>
              </div>

              <div className="my-4 h-1.5 overflow-hidden rounded-full bg-[#f1f3f9]">
                <div
                  className={`h-full rounded-full ${m.mutual ? 'bg-[#0f766e]' : 'bg-[#3730a3]'}`}
                  style={{ width: `${m.score}%` }}
                />
              </div>

              <div className="mt-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReqModal(m)}
                  className="flex-1 whitespace-nowrap rounded-xl bg-[#3730a3] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2e278c]"
                >
                  Request Session
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(`messages?with=${m.id}`)}
                  title="Chat"
                  className="rounded-xl border border-[#e4e7f1] p-2 text-[#4b526d] hover:border-[#3730a3] hover:text-[#3730a3]"
                >
                  <MessageSquare className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setReportTarget(m)}
                  title="Report user"
                  className="rounded-xl border border-[#e4e7f1] p-2 text-[#4b526d] hover:border-red-300 hover:text-red-600"
                >
                  <Flag className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleBlock(m)}
                  title="Block user"
                  className="rounded-xl border border-[#e4e7f1] p-2 text-[#4b526d] hover:border-red-300 hover:text-red-600"
                >
                  <ShieldBan className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#14172b]">No partners matched your filter</p>
          <p className="mt-1 text-xs text-[#6c738d]">Try clearing your search or adding more skills to learn.</p>
        </div>
      )}

      <Modal open={Boolean(reqModal)} title={`Request Session with ${reqModal?.name || ''}`} onClose={() => setReqModal(null)}>
        <form onSubmit={submitSessionRequest} className="space-y-3">
          <div className="text-xs text-[#4b526d]">
            Skill: <strong className="text-[#14172b]">{reqModal?.theyTeach}</strong> · Mode:{' '}
            <strong>{reqModal?.mutual ? 'Mutual Swap' : 'Credit Session (1 Credit)'}</strong>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Date</label>
            <input
              type="date"
              required
              value={reqDate}
              onChange={(e) => setReqDate(e.target.value)}
              className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Time</label>
            <input
              type="time"
              required
              value={reqTime}
              onChange={(e) => setReqTime(e.target.value)}
              className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Agenda Notes</label>
            <textarea
              rows={2}
              value={reqNotes}
              onChange={(e) => setReqNotes(e.target.value)}
              placeholder="What would you like to cover?"
              className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReqModal(null)}
              className="rounded-xl border border-[#e4e7f1] px-4 py-2 text-xs font-semibold text-[#4b526d]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2e278c]"
            >
              Send Request
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(reportTarget)} title={`Report ${reportTarget?.name || ''}`} onClose={() => setReportTarget(null)}>
        <form onSubmit={submitReport} className="space-y-3">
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
            placeholder="Describe what happened..."
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReportTarget(null)}
              className="rounded-xl border border-[#e4e7f1] px-4 py-2 text-xs font-semibold"
            >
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

export function SessionsView({
  onNavigate,
  onNotify,
  onRefreshMe,
}: {
  onNavigate: (view: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  onRefreshMe: () => Promise<void>;
}) {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'completed' | 'cancelled'>('all');
  const [reschedTarget, setReschedTarget] = useState<SessionItem | null>(null);
  const [rsDate, setRsDate] = useState('');
  const [rsTime, setRsTime] = useState('');
  const [rsNote, setRsNote] = useState('');

  const [cancelTarget, setCancelTarget] = useState<SessionItem | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [rateTarget, setRateTarget] = useState<SessionItem | null>(null);
  const [stars, setStars] = useState(5);
  const [reviewText, setReviewText] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await api.getSessions();
      setSessions([...data].reverse());
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }, [onNotify]);

  useEffect(() => {
    void load();
    const off = realtime.on('session:updated', () => void load());
    return () => off();
  }, [load]);

  const filtered = sessions.filter((s) =>
    filter === 'all'
      ? true
      : filter === 'cancelled'
        ? ['cancelled', 'rejected'].includes(s.status)
        : s.status === filter
  );

  const handleStatus = async (id: number, status: 'accepted' | 'rejected' | 'completed') => {
    try {
      await api.updateSession(id, status);
      await onRefreshMe();
      await load();
      onNotify(`Session marked ${status}.`, 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const submitReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reschedTarget) return;
    try {
      await api.rescheduleSession({ id: reschedTarget.id, date: rsDate, time: rsTime, note: rsNote });
      setReschedTarget(null);
      await load();
      onNotify('Session rescheduled.', 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const submitCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    try {
      await api.cancelSession({ id: cancelTarget.id, reason: cancelReason || 'Schedule conflict' });
      setCancelTarget(null);
      setCancelReason('');
      await load();
      onNotify('Session cancelled.', 'info');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rateTarget) return;
    try {
      await api.addReview({ sessionId: rateTarget.id, stars, text: reviewText });
      setRateTarget(null);
      setReviewText('');
      await load();
      onNotify('Review saved.', 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14172b]">Session Management</h1>
          <p className="mt-1 text-sm text-[#6c738d]">
            Accept, reschedule, cancel, complete, and review your skill sessions.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-[#e4e7f1] bg-[#f1f3f9] p-1">
          {(
            [
              ['all', 'All'],
              ['pending', 'Pending'],
              ['accepted', 'Confirmed'],
              ['completed', 'Completed'],
              ['cancelled', 'Cancelled'],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filter === k ? 'bg-white text-[#14172b] shadow-xs' : 'text-[#4b526d]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {filtered.length ? (
        <div className="space-y-3">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e4e7f1] bg-white p-5"
            >
              <div className="flex items-start gap-3">
                <Avatar name={s.partner.name} />
                <div>
                  <div className="text-sm font-bold text-[#14172b]">
                    {s.skill} <span className="font-normal text-[#6c738d]">·</span>{' '}
                    <span className="text-xs font-semibold capitalize text-[#3730a3]">{s.status}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-[#4b526d]">
                    {s.role === 'teach' ? 'You teach' : 'You learn from'} <strong>{s.partner.name}</strong> ·{' '}
                    <span className="ss-mono">
                      {s.date} {s.time} ({s.durationMins}m)
                    </span>
                  </div>
                  {s.notes && <div className="mt-1 text-xs text-[#6c738d]">Notes: {s.notes}</div>}
                  {s.cancelReason && <div className="mt-1 text-xs text-red-600">Reason: {s.cancelReason}</div>}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {s.canAct && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStatus(s.id, 'accepted')}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatus(s.id, 'rejected')}
                      className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Decline
                    </button>
                  </>
                )}
                {s.status === 'accepted' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStatus(s.id, 'completed')}
                      className="rounded-xl bg-[#3730a3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2e278c]"
                    >
                      Mark Completed
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReschedTarget(s);
                        setRsDate(s.date);
                        setRsTime(s.time);
                        setRsNote(s.notes || '');
                      }}
                      className="rounded-xl border border-[#e4e7f1] px-3 py-1.5 text-xs font-semibold text-[#14172b] hover:border-[#3730a3]"
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => setCancelTarget(s)}
                      className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`messages?with=${s.partner.id}`)}
                      className="rounded-xl border border-[#e4e7f1] p-1.5 text-[#4b526d] hover:text-[#3730a3]"
                      title="Message partner"
                    >
                      <MessageSquare className="h-4 w-4" />
                    </button>
                  </>
                )}
                {s.status === 'completed' && !s.reviewed && (
                  <button
                    type="button"
                    onClick={() => {
                      setRateTarget(s);
                      setStars(5);
                    }}
                    className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
                  >
                    Leave Review
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#14172b]">No sessions found</p>
          <button
            type="button"
            onClick={() => onNavigate('matches')}
            className="mt-3 rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white"
          >
            Find a Partner
          </button>
        </div>
      )}

      <Modal open={Boolean(reschedTarget)} title="Reschedule Session" onClose={() => setReschedTarget(null)}>
        <form onSubmit={submitReschedule} className="space-y-3">
          <input
            type="date"
            required
            value={rsDate}
            onChange={(e) => setRsDate(e.target.value)}
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <input
            type="time"
            required
            value={rsTime}
            onChange={(e) => setRsTime(e.target.value)}
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={rsNote}
            onChange={(e) => setRsNote(e.target.value)}
            placeholder="Updated note"
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReschedTarget(null)} className="rounded-xl border px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white">
              Confirm
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(cancelTarget)} title="Cancel Session" onClose={() => setCancelTarget(null)}>
        <form onSubmit={submitCancel} className="space-y-3">
          <textarea
            rows={3}
            required
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Reason for cancellation"
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCancelTarget(null)} className="rounded-xl border px-4 py-2 text-xs">
              Keep Session
            </button>
            <button type="submit" className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white">
              Cancel Session
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(rateTarget)} title="Rate Partner" onClose={() => setRateTarget(null)}>
        <form onSubmit={submitReview} className="space-y-3">
          <select
            value={stars}
            onChange={(e) => setStars(Number(e.target.value))}
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          >
            <option value={5}>5 Stars — Excellent</option>
            <option value={4}>4 Stars — Good</option>
            <option value={3}>3 Stars — Okay</option>
            <option value={2}>2 Stars — Poor</option>
            <option value={1}>1 Star — Unsatisfactory</option>
          </select>
          <textarea
            rows={3}
            required
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder="Share feedback about your session..."
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRateTarget(null)} className="rounded-xl border px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white">
              Submit Review
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CalendarView({ onNavigate }: { onNavigate: (view: string) => void }) {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    const load = () => {
      api
        .getSessions()
        .then(setSessions)
        .catch(() => {});
    };
    load();
    const off = realtime.on('session:updated', load);
    return () => off();
  }, []);

  const y = monthCursor.getFullYear();
  const m = monthCursor.getMonth();
  const firstDow = new Date(y, m, 1).getDay();
  const offset = firstDow === 0 ? 6 : firstDow - 1;
  const daysInMonth = new Date(y, m + 1, 0).getDate();

  const cells: Array<{ ds: string; num: number; inM: boolean }> = [];
  for (let i = offset - 1; i >= 0; i--) {
    const d = new Date(y, m, -i);
    cells.push({ ds: d.toISOString().slice(0, 10), num: d.getDate(), inM: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(y, m, d);
    cells.push({ ds: dt.toISOString().slice(0, 10), num: d, inM: true });
  }
  while (cells.length % 7 !== 0) {
    const dt = new Date(y, m + 1, cells.length - (offset + daysInMonth) + 1);
    cells.push({ ds: dt.toISOString().slice(0, 10), num: dt.getDate(), inM: false });
  }

  const daySessions = sessions.filter((s) => s.date === selectedDate);

  const badgeTone = (status: string) => {
    if (status === 'accepted') return 'bg-[#eef0ff] text-[#3730a3]';
    if (status === 'pending') return 'bg-amber-50 text-amber-800';
    if (status === 'completed') return 'bg-[#e6f6f4] text-[#0f766e]';
    return 'bg-red-50 text-red-700';
  };

  return (
    <div className="space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14172b]">Learning Calendar</h1>
          <p className="mt-1 text-sm text-[#6c738d]">View upcoming sessions and inspect available weekdays.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMonthCursor(new Date(y, m - 1, 1))}
            className="rounded-xl border border-[#e4e7f1] bg-white p-2 text-[#14172b] hover:border-[#3730a3]"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="ss-mono px-2 text-sm font-bold text-[#14172b]">
            {monthCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
          <button
            type="button"
            onClick={() => setMonthCursor(new Date(y, m + 1, 1))}
            className="rounded-xl border border-[#e4e7f1] bg-white p-2 text-[#14172b] hover:border-[#3730a3]"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-4 lg:col-span-8">
          <div className="grid grid-cols-7 overflow-hidden rounded-xl border-l border-t border-[#e4e7f1]">
            {DAYS.map((d) => (
              <div
                key={d}
                className="border-b border-r border-[#e4e7f1] bg-[#f1f3f9] py-2 text-center text-xs font-bold text-[#4b526d]"
              >
                {d}
              </div>
            ))}
            {cells.map((c) => {
              const evs = sessions.filter((s) => s.date === c.ds);
              const isSelected = selectedDate === c.ds;
              return (
                <button
                  key={c.ds}
                  type="button"
                  onClick={() => setSelectedDate(c.ds)}
                  className={`flex min-h-[82px] flex-col gap-1 border-b border-r border-[#e4e7f1] p-1.5 text-left transition ${
                    isSelected
                      ? 'bg-[#eef0ff] ring-1 ring-inset ring-[#3730a3]'
                      : c.inM
                        ? 'bg-white hover:bg-[#f7f8fc]'
                        : 'bg-[#fafbfd] text-slate-400'
                  }`}
                >
                  <span className="ss-mono text-xs font-bold">{c.num}</span>
                  {evs.slice(0, 2).map((e) => (
                    <div key={e.id} className={`truncate rounded px-1.5 py-0.5 text-[11px] font-semibold ${badgeTone(e.status)}`}>
                      {e.time} {e.skill}
                    </div>
                  ))}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5 lg:col-span-4">
          <div className="mb-3 flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-[#3730a3]" />
            <h2 className="ss-mono text-base font-bold text-[#14172b]">{selectedDate}</h2>
          </div>

          {daySessions.length ? (
            <div className="space-y-2.5">
              {daySessions.map((s) => (
                <div key={s.id} className="rounded-xl border border-[#e4e7f1] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#14172b]">{s.skill}</span>
                    <span className="ss-mono text-xs text-[#6c738d]">
                      {s.time} ({s.durationMins}m)
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#4b526d]">
                    {s.role === 'teach' ? 'Teaching' : 'Learning from'} {s.partner.name} ·{' '}
                    <span className="capitalize">{s.status}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#6c738d]">No sessions scheduled on this date.</p>
          )}

          <button
            type="button"
            onClick={() => onNavigate('matches')}
            className="mt-4 w-full rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2e278c]"
          >
            Schedule New Session
          </button>
        </div>
      </div>
    </div>
  );
}
