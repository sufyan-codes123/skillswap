import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Download, Terminal } from 'lucide-react';
import { Avatar, Modal, StarRating } from '../components/Ui.tsx';
import { api } from '../lib/api.ts';
import type {
  NotificationPrefs,
  PlatformStats,
  PrivacySettings,
  PublicUser,
  SupportTicket,
  UserReport,
} from '../types.ts';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIME_SLOTS = ['Morning (09:00-12:00)', 'Afternoon (13:00-17:00)', 'Evening (18:00-21:00)'];

export function ProfileView({
  me,
  onUserUpdated,
  onNotify,
}: {
  me: PublicUser;
  onUserUpdated: (user: PublicUser) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [name, setName] = useState(me.name);
  const [bio, setBio] = useState(me.bio);
  const [days, setDays] = useState<string[]>(me.days);
  const [timeSlots, setTimeSlots] = useState<string[]>(me.timeSlots);

  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyPreview, setVerifyPreview] = useState<{ email: string; codePreview: string } | null>(null);
  const [codeInput, setCodeInput] = useState('');

  const toggleDay = (d: string) =>
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  const toggleSlot = (s: string) =>
    setTimeSlots((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.updateProfile({ name, bio, days, timeSlots });
      onUserUpdated(updated);
      onNotify('Profile saved.', 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleStartVerify = async () => {
    try {
      const res = await api.requestVerificationCode();
      setVerifyPreview(res);
      setVerifyOpen(true);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleConfirmVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.verifyEmailCode(codeInput);
      onUserUpdated(updated);
      setVerifyOpen(false);
      setCodeInput('');
      onNotify('Email verified!', 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6 py-2">
      <h1 className="text-2xl font-bold text-[#14172b]">Profile & Email Verification</h1>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
            <div className="mb-4 flex items-center gap-3">
              <Avatar name={me.name} size="lg" />
              <div>
                <div className="text-base font-bold text-[#14172b]">
                  {me.name} {me.emailVerified ? <span className="text-xs text-[#3730a3]">✓</span> : null}
                </div>
                <div className="text-xs text-[#6c738d]">{me.email}</div>
                <div className="mt-1 flex items-center gap-1.5 text-xs">
                  <StarRating rating={me.rating} />
                  <span>{me.rating || 'New'}</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Short Introduction</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Available Days</label>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(d)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        days.includes(d)
                          ? 'border-[#3730a3] bg-[#3730a3] text-white'
                          : 'border-[#e4e7f1] bg-white text-[#4b526d]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Time Windows</label>
                <div className="space-y-1.5">
                  {TIME_SLOTS.map((slot) => (
                    <label key={slot} className="flex items-center gap-2 text-xs text-[#4b526d]">
                      <input
                        type="checkbox"
                        checked={timeSlots.includes(slot)}
                        onChange={() => toggleSlot(slot)}
                      />
                      <span>{slot}</span>
                    </label>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2e278c]"
              >
                Save Profile
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
            <h2 className="text-sm font-bold text-[#14172b]">Email Verification</h2>
            {me.emailVerified ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Your email address is verified.
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                <p className="text-xs text-[#6c738d]">Verify your email address to build trust with partners.</p>
                <button
                  type="button"
                  onClick={handleStartVerify}
                  className="rounded-xl border border-[#3730a3] px-3.5 py-1.5 text-xs font-semibold text-[#3730a3] hover:bg-[#eef0ff]"
                >
                  Verify Email Now
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5 lg:col-span-7">
          <h2 className="mb-3 text-base font-bold text-[#14172b]">Received Reviews ({me.reviews.length})</h2>
          {me.reviews.length ? (
            <div className="divide-y divide-[#e4e7f1]">
              {me.reviews.map((r) => (
                <div key={r.id} className="py-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <StarRating rating={r.stars} />
                      <span className="text-xs font-semibold text-[#14172b]">{r.fromName}</span>
                    </div>
                    <span className="ss-mono text-xs text-[#6c738d]">{r.createdAt}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#4b526d]">{r.text}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#6c738d]">No reviews yet.</p>
          )}
        </div>
      </div>

      <Modal open={verifyOpen} title="Verify Email Address" onClose={() => setVerifyOpen(false)}>
        <form onSubmit={handleConfirmVerify} className="space-y-3">
          {verifyPreview && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900">
              Verification code for <strong>{verifyPreview.email}</strong>:{' '}
              <strong className="ss-mono">{verifyPreview.codePreview}</strong>
            </div>
          )}
          <input
            type="text"
            required
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Enter 6-digit code"
            className="ss-mono w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setVerifyOpen(false)} className="rounded-xl border px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white">
              Verify
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SettingsView({
  me,
  onUserUpdated,
  onNotify,
}: {
  me: PublicUser;
  onUserUpdated: (user: PublicUser) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [privacy, setPrivacy] = useState<PrivacySettings>(me.privacy);
  const [prefs, setPrefs] = useState<NotificationPrefs>(me.notificationPrefs);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [blocked, setBlocked] = useState<PublicUser[]>([]);

  const loadBlocked = useCallback(() => {
    api
      .getBlockedUsers()
      .then(setBlocked)
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadBlocked();
  }, [loadBlocked]);

  const handleSavePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.updatePrivacy(privacy);
      onUserUpdated(updated);
      onNotify('Privacy settings updated.', 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.updateNotificationPrefs(prefs);
      onUserUpdated(updated);
      onNotify('Notification preferences saved.', 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updatePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      onNotify('Password updated.', 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleUnblock = async (id: number) => {
    try {
      await api.unblockUser(id);
      onNotify('User unblocked.', 'info');
      loadBlocked();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6 py-2">
      <h1 className="text-2xl font-bold text-[#14172b]">Privacy & Account Settings</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
            <h2 className="mb-3 text-base font-bold text-[#14172b]">Profile Visibility</h2>
            <form onSubmit={handleSavePrivacy} className="space-y-2.5">
              {(
                [
                  ['showBio', 'Show introduction bio'],
                  ['showAvailability', 'Show available days & times'],
                  ['showReviews', 'Show received reviews'],
                  ['showOnlineStatus', 'Show online/offline status'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between text-xs text-[#4b526d]">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={privacy[key]}
                    onChange={(e) => setPrivacy({ ...privacy, [key]: e.target.checked })}
                  />
                </label>
              ))}
              <button
                type="submit"
                className="mt-2 rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Visibility
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
            <h2 className="mb-3 text-base font-bold text-[#14172b]">Update Password</h2>
            <form onSubmit={handlePassword} className="space-y-2.5">
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 characters)"
                className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white"
              >
                Update Password
              </button>
            </form>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
            <h2 className="mb-3 text-base font-bold text-[#14172b]">Notification Preferences</h2>
            <form onSubmit={handleSavePrefs} className="space-y-2.5">
              {(
                [
                  ['sessionRequests', 'New session requests'],
                  ['sessionUpdates', 'Session status updates'],
                  ['messages', 'New messages'],
                  ['approachingReminders', 'Upcoming session reminders'],
                  ['credits', 'Credit earned/spent updates'],
                  ['reviews', 'New reviews received'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between text-xs text-[#4b526d]">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={prefs[key]}
                    onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
                  />
                </label>
              ))}
              <button
                type="submit"
                className="mt-2 rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Preferences
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
            <h2 className="mb-3 text-base font-bold text-[#14172b]">Blocked Users</h2>
            {blocked.length ? (
              <div className="divide-y divide-[#e4e7f1]">
                {blocked.map((u) => (
                  <div key={u.id} className="flex items-center justify-between py-2.5 text-xs">
                    <span className="font-semibold text-[#14172b]">{u.name}</span>
                    <button
                      type="button"
                      onClick={() => handleUnblock(u.id)}
                      className="rounded-lg border border-[#e4e7f1] px-3 py-1 font-semibold hover:border-[#3730a3]"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#6c738d]">No blocked accounts.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SupportView({
  me,
  onNotify,
}: {
  me: PublicUser | null;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [category, setCategory] = useState('Question');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    if (!me) return;
    api
      .getSupportTickets()
      .then(setTickets)
      .catch(() => {});
  }, [me]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.submitSupportTicket({ category, subject, message, guestName, guestEmail });
      setSubject('');
      setMessage('');
      onNotify('Support request submitted.', 'success');
      load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6 py-2">
      <h1 className="text-2xl font-bold text-[#14172b]">Feedback & Support</h1>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5 lg:col-span-5">
          <h2 className="mb-3 text-base font-bold text-[#14172b]">Submit a Request</h2>
          <form onSubmit={handleSubmit} className="space-y-3">
            {!me && (
              <>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
                />
              </>
            )}
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
            >
              <option>Question</option>
              <option>Suggestion</option>
              <option>Technical Complaint</option>
              <option>Account Help</option>
            </select>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
            />
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your inquiry or feedback..."
              className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2e278c]"
            >
              Submit Request
            </button>
          </form>
        </div>

        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5 lg:col-span-7">
          <h2 className="mb-3 text-base font-bold text-[#14172b]">Submitted Tickets</h2>
          {me ? (
            tickets.length ? (
              <div className="space-y-3">
                {tickets.map((t) => (
                  <div key={t.id} className="rounded-xl border border-[#e4e7f1] p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <strong className="text-sm text-[#14172b]">{t.subject}</strong>
                      <span className="ss-mono capitalize text-[#3730a3]">{t.status}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#6c738d]">
                      {t.category} · {t.createdAt}
                    </div>
                    <p className="mt-2 text-xs text-[#4b526d]">{t.message}</p>
                    {t.adminReply && (
                      <div className="mt-2 rounded-lg border border-[#e4e7f1] bg-[#f7f8fc] p-2.5 text-xs">
                        <strong>Admin Reply:</strong> {t.adminReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#6c738d]">No support tickets yet.</p>
            )
          ) : (
            <p className="text-sm text-[#6c738d]">Sign in to view ticket history.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminView({
  onNotify,
}: {
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [tab, setTab] = useState<'users' | 'reports' | 'tickets'>('users');
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [reports, setReports] = useState<UserReport[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);

  const [reportModal, setReportModal] = useState<UserReport | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [deactivateAccount, setDeactivateAccount] = useState(false);

  const [ticketModal, setTicketModal] = useState<SupportTicket | null>(null);
  const [ticketStatus, setTicketStatus] = useState('resolved');
  const [adminReply, setAdminReply] = useState('');

  const load = useCallback(async () => {
    try {
      const [u, r, t, s] = await Promise.all([
        api.adminGetUsers(),
        api.adminGetReports(),
        api.adminGetTickets(),
        api.adminGetPlatformStats(),
      ]);
      setUsers(u);
      setReports(r);
      setTickets(t);
      setStats(s);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }, [onNotify]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleToggleUser = async (id: number) => {
    try {
      await api.adminToggleUser(id);
      void load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleToggleVerify = async (id: number) => {
    try {
      await api.adminToggleVerified(id);
      void load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleResolveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportModal) return;
    try {
      await api.adminResolveReport({
        id: reportModal.id,
        status: 'action_taken',
        adminNote,
        deactivateAccount,
      });
      setReportModal(null);
      setAdminNote('');
      setDeactivateAccount(false);
      onNotify('Report resolved.', 'success');
      void load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  const handleRespondTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketModal) return;
    try {
      await api.adminRespondTicket({ id: ticketModal.id, status: ticketStatus, adminReply });
      setTicketModal(null);
      setAdminReply('');
      onNotify('Reply sent.', 'success');
      void load();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14172b]">Administrator Console</h1>
          <p className="mt-1 text-sm text-[#6c738d]">Manage users, review reports, and respond to support tickets.</p>
        </div>

        <div className="inline-flex rounded-xl border border-[#e4e7f1] bg-[#f1f3f9] p-1">
          {(
            [
              ['users', `Users (${users.length})`],
              ['reports', `Reports (${stats?.pendingReports ?? 0})`],
              ['tickets', `Support (${stats?.openTickets ?? 0})`],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === k ? 'bg-white text-[#14172b] shadow-xs' : 'text-[#4b526d]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {tab === 'users' && (
        <div className="overflow-x-auto rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#e4e7f1] text-xs text-[#6c738d]">
                <th className="py-2 pr-3">Member</th>
                <th className="py-2 pr-3">Skills</th>
                <th className="py-2 pr-3">Verified</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4e7f1]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-[#14172b]">{u.name}</div>
                    <div className="text-xs text-[#6c738d]">{u.email}</div>
                  </td>
                  <td className="ss-mono py-2.5 pr-3 text-xs">
                    {u.teach.length}T / {u.learn.length}L
                  </td>
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => handleToggleVerify(u.id)}
                      className="rounded-lg border border-[#3730a3] px-2.5 py-1 text-xs font-semibold text-[#3730a3]"
                    >
                      {u.emailVerified ? 'Verified' : 'Verify'}
                    </button>
                  </td>
                  <td className={`py-2.5 pr-3 text-xs font-semibold ${u.active ? 'text-emerald-700' : 'text-red-600'}`}>
                    {u.active ? 'Active' : 'Deactivated'}
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleUser(u.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        u.active ? 'border-red-200 text-red-600' : 'border-emerald-200 text-emerald-700'
                      }`}
                    >
                      {u.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-3 rounded-2xl border border-[#e4e7f1] bg-white p-5">
          {reports.length ? (
            reports.map((r) => (
              <div key={r.id} className="rounded-xl border border-[#e4e7f1] p-4">
                <div className="flex items-center justify-between">
                  <strong className="text-sm text-[#14172b]">
                    {r.reason} — {r.reportedUserName}
                  </strong>
                  <span className="ss-mono text-xs text-[#6c738d]">{r.status}</span>
                </div>
                <p className="mt-1 text-xs text-[#4b526d]">{r.details}</p>
                <button
                  type="button"
                  onClick={() => setReportModal(r)}
                  className="mt-2 rounded-lg border border-[#e4e7f1] px-3 py-1 text-xs font-semibold hover:border-[#3730a3]"
                >
                  Resolve Case
                </button>
              </div>
            ))
          ) : (
            <p className="text-sm text-[#6c738d]">No reports.</p>
          )}
        </div>
      )}

      {tab === 'tickets' && (
        <div className="space-y-3 rounded-2xl border border-[#e4e7f1] bg-white p-5">
          {tickets.length ? (
            tickets.map((t) => (
              <div key={t.id} className="rounded-xl border border-[#e4e7f1] p-4">
                <div className="flex items-center justify-between">
                  <strong className="text-sm text-[#14172b]">{t.subject}</strong>
                  <span className="ss-mono text-xs text-[#6c738d]">{t.status}</span>
                </div>
                <div className="mt-0.5 text-xs text-[#6c738d]">
                  {t.userName} · {t.category}
                </div>
                <p className="mt-2 text-xs text-[#4b526d]">{t.message}</p>
                <button
                  type="button"
                  onClick={() => setTicketModal(t)}
                  className="mt-2 rounded-lg bg-[#3730a3] px-3 py-1 text-xs font-semibold text-white"
                >
                  Respond
                </button>
              </div>
            ))
          ) : (
            <p className="text-sm text-[#6c738d]">No tickets.</p>
          )}
        </div>
      )}

      <Modal open={Boolean(reportModal)} title="Resolve Report" onClose={() => setReportModal(null)}>
        <form onSubmit={handleResolveReport} className="space-y-3">
          <textarea
            rows={3}
            required
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            placeholder="Moderation note"
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-xs font-semibold text-red-600">
            <input
              type="checkbox"
              checked={deactivateAccount}
              onChange={(e) => setDeactivateAccount(e.target.checked)}
            />
            <span>Deactivate reported account</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setReportModal(null)} className="rounded-xl border px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white">
              Take Action
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(ticketModal)} title="Respond to Support Ticket" onClose={() => setTicketModal(null)}>
        <form onSubmit={handleRespondTicket} className="space-y-3">
          <select
            value={ticketStatus}
            onChange={(e) => setTicketStatus(e.target.value)}
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          >
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
          <textarea
            rows={3}
            required
            value={adminReply}
            onChange={(e) => setAdminReply(e.target.value)}
            placeholder="Reply to user"
            className="w-full rounded-xl border border-[#e4e7f1] px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTicketModal(null)} className="rounded-xl border px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#3730a3] px-4 py-2 text-xs font-semibold text-white">
              Send Reply
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SetupGuideView() {
  return (
    <div className="space-y-6 py-2">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14172b]">VS Code, SQLite & Live Deployment Guide</h1>
          <p className="mt-1 text-sm text-[#6c738d]">
            Download the complete source ZIP and follow these steps to run SkillSwap locally or go live.
          </p>
        </div>
        <a
          href="/api/download-project"
          className="inline-flex items-center gap-2 rounded-xl bg-[#3730a3] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2e278c]"
        >
          <Download className="h-4 w-4" />
          Download Complete ZIP
        </a>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#14172b]">
            <Terminal className="h-4 w-4 text-[#3730a3]" />
            1. Open in VS Code & Install Dependencies
          </div>
          <ol className="list-inside list-decimal space-y-1.5 text-xs text-[#4b526d]">
            <li>Extract <span className="ss-mono">skillswap-fullstack-sqlite.zip</span> and open the folder in VS Code.</li>
            <li>Copy <span className="ss-mono">.env.example</span> to <span className="ss-mono">.env</span>.</li>
            <li>Run <span className="ss-mono">npm install</span> in the VS Code terminal.</li>
            <li>Run <span className="ss-mono">npm run dev</span> and open <span className="ss-mono">http://localhost:3000</span>.</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <div className="mb-2 text-sm font-bold text-[#14172b]">2. Inspect SQLite Database in VS Code</div>
          <ol className="list-inside list-decimal space-y-1.5 text-xs text-[#4b526d]">
            <li>Starting the server automatically creates <span className="ss-mono">skillswap.db</span> using <span className="ss-mono">schema.sql</span>.</li>
            <li>In VS Code, right-click <span className="ss-mono">skillswap.db</span> and choose <strong>Open Database</strong> with your SQLite extension.</li>
            <li>Browse all 13 tables (<span className="ss-mono">users</span>, <span className="ss-mono">skills</span>, <span className="ss-mono">sessions</span>, <span className="ss-mono">messages</span>, <span className="ss-mono">call_logs</span>, etc.) live.</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <div className="mb-2 text-sm font-bold text-[#14172b]">3. Test Real-Time Chat & Audio/Video Calls</div>
          <ol className="list-inside list-decimal space-y-1.5 text-xs text-[#4b526d]">
            <li>Open Chrome normally and sign in as <strong>Ali Raza</strong>.</li>
            <li>Open an Incognito window and sign in as <strong>Sara Khan</strong>.</li>
            <li>Go to <strong>Messages</strong> on both windows—chat messages, typing indicators, notifications, and WebRTC Audio/Video calls work instantly over WebSockets.</li>
          </ol>
        </div>

        <div className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
          <div className="mb-2 text-sm font-bold text-[#14172b]">4. Deploy Live to Production (HTTPS + WebSockets)</div>
          <ol className="list-inside list-decimal space-y-1.5 text-xs text-[#4b526d]">
            <li>Push the extracted folder to GitHub or upload to Render, Railway, Fly.io, or a VPS.</li>
            <li>Set Build Command: <span className="ss-mono">npm install && npm run build</span>.</li>
            <li>Set Start Command: <span className="ss-mono">npm start</span> (runs on port 3000 with HTTPS/WSS automatically).</li>
            <li>Add a persistent disk mounted to <span className="ss-mono">/data</span> and set <span className="ss-mono">SQLITE_PATH=/data/skillswap.db</span>.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
