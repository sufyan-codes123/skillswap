import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Coins,
  Download,
  GitCompareArrows,
  MessageSquare,
  ShieldCheck,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type { PublicUser } from '../types.ts';

export function HomeView({ onNavigate }: { onNavigate: (route: string) => void }) {
  const [imgFailed, setImgFailed] = useState(false);

  const steps = [
    {
      num: '01',
      icon: UserCheck,
      title: 'Build Your Skill Profile',
      desc: 'List skills you can teach and skills you want to learn with proficiency levels and weekly availability.',
    },
    {
      num: '02',
      icon: GitCompareArrows,
      title: 'Match or Spend Credits',
      desc: 'Pair directly with mutual skill-swap partners or book any mentor using virtual time credits.',
    },
    {
      num: '03',
      icon: Calendar,
      title: 'Schedule & Collaborate',
      desc: 'Send session requests, view your monthly calendar, chat in real time, and join live audio/video calls.',
    },
    {
      num: '04',
      icon: TrendingUp,
      title: 'Track Progress & Grow',
      desc: 'Complete sessions to earn credits, collect verified peer reviews, and reach your learning milestones.',
    },
  ];

  const features = [
    {
      icon: GitCompareArrows,
      title: 'Smart Mutual & Credit Matching',
      desc: 'Weighted compatibility checks desired skills, proficiency levels, and overlapping schedules.',
    },
    {
      icon: Calendar,
      title: 'Interactive Calendar & Rescheduling',
      desc: 'Inspect upcoming sessions on a monthly calendar with real-time cancel or reschedule alerts.',
    },
    {
      icon: Coins,
      title: 'Virtual Credit Ledger',
      desc: 'Earn one credit per hour taught and spend credits to learn from anyone without monetary fees.',
    },
    {
      icon: MessageSquare,
      title: 'Real-Time Chat & Live Calls',
      desc: 'Instant WebSocket messaging and peer-to-peer WebRTC audio/video calling while protecting personal contact details.',
    },
    {
      icon: ShieldCheck,
      title: 'Verified Profiles & Safety Controls',
      desc: 'Email verification, peer reviews, live presence status, and moderation controls keep the community trustworthy.',
    },
    {
      icon: Award,
      title: 'Goal Tracking & Achievement Badges',
      desc: 'Set personal skill targets, log completed lessons, and earn milestone badges as you teach and learn.',
    },
  ];

  return (
    <div className="space-y-12 py-2">
      {/* Hero Split */}
      <section className="rounded-2xl border border-[#e4e7f1] bg-white p-6 lg:p-10">
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#3730a3]">
              Peer-to-Peer Learning Network
            </div>
            <h1 className="text-3xl font-extrabold leading-tight text-[#14172b] sm:text-4xl lg:text-5xl">
              Your knowledge is your <span className="text-[#3730a3]">currency</span>
            </h1>
            <p className="mt-4 text-base text-[#4b526d] sm:text-lg">
              Teach what you know and learn what you need. SkillSwap connects verified learners and mentors in real time
              to exchange sessions directly or through non-monetary time credits.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="whitespace-nowrap rounded-xl bg-[#3730a3] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2e278c]"
              >
                Create Free Account
              </button>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="whitespace-nowrap rounded-xl border border-[#e4e7f1] bg-white px-5 py-3 text-sm font-semibold text-[#14172b] transition hover:border-[#3730a3] hover:bg-[#eef0ff] hover:text-[#3730a3]"
              >
                Sign In to Workspace
              </button>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#e4e7f1] pt-4 text-xs text-[#6c738d]">
              <span>Zero tuition fees</span>
              <span aria-hidden="true">·</span>
              <span>Real-time WebSocket chat & WebRTC calls</span>
              <span aria-hidden="true">·</span>
              <span>SQLite persistent backend</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[290px] overflow-hidden rounded-2xl border border-[#e4e7f1] bg-[#f1f3f9]">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/hero_skill_exchange_1797406445746.jpg"
                  alt="Peers collaborating on code and UI design wireframes"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[290px] flex-col items-center justify-center p-8 text-center">
                  <BookOpen className="h-12 w-12 text-[#3730a3]" />
                  <p className="mt-3 text-sm font-semibold text-[#14172b]">Live Peer-to-Peer Skill Exchange</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4 Steps */}
      <section>
        <h2 className="mb-4 text-2xl font-bold text-[#14172b]">How SkillSwap Works</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="ss-mono text-sm font-bold text-[#3730a3]">{s.num}</span>
                  <Icon className="h-5 w-5 text-[#6c738d]" />
                </div>
                <h3 className="text-base font-bold text-[#14172b]">{s.title}</h3>
                <p className="mt-1.5 text-sm text-[#4b526d]">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6 Features */}
      <section>
        <h2 className="mb-4 text-2xl font-bold text-[#14172b]">Complete Real-Time Workspace</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="rounded-2xl border border-[#e4e7f1] bg-white p-5">
                <Icon className="mb-3 h-5 w-5 text-[#3730a3]" />
                <h3 className="text-base font-bold text-[#14172b]">{f.title}</h3>
                <p className="mt-1.5 text-sm text-[#4b526d]">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Callout + Project ZIP / Guide */}
      <section className="rounded-2xl border border-[#e4e7f1] bg-white p-6 lg:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-xl font-bold text-[#14172b] sm:text-2xl">
              Ali teaches Python. Sara teaches Graphic Design.
            </h2>
            <p className="mt-1 text-sm text-[#4b526d]">
              Run SkillSwap live with SQLite persistence, WebSockets, and peer-to-peer WebRTC calling—or download the
              complete full-stack source ZIP for VS Code.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="/api/download-project"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[#e4e7f1] bg-white px-4 py-2.5 text-sm font-semibold text-[#14172b] transition hover:border-[#3730a3] hover:text-[#3730a3]"
            >
              <Download className="h-4 w-4" />
              Download Full Project ZIP
            </a>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="whitespace-nowrap rounded-xl bg-[#3730a3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2e278c]"
            >
              Join SkillSwap Now
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export function AuthView({
  mode,
  onSuccess,
  onNavigate,
  onNotify,
}: {
  mode: 'login' | 'register';
  onSuccess: (user: PublicUser, targetView: string) => void;
  onNavigate: (view: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [adminStatus, setAdminStatus] = useState<{ adminEmail: string; claimed: boolean; envConfigured: boolean } | null>(
    null
  );
  const [adminName, setAdminName] = useState('Platform Administrator');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminClaim, setShowAdminClaim] = useState(false);

  useEffect(() => {
    if (mode === 'login') {
      api
        .getAdminStatus()
        .then(setAdminStatus)
        .catch(() => {});
    }
  }, [mode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await api.login({ email, password });
        onNotify('Signed in successfully.', 'success');
        onSuccess(user, user.role === 'admin' ? 'admin' : 'dashboard');
      } else {
        const user = await api.register({ name, email, password });
        onNotify('Account created with 3 welcome credits!', 'success');
        onSuccess(user, 'skills');
      }
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (demoEmail: string) => {
    setSubmitting(true);
    try {
      const user = await api.login({ email: demoEmail, password: 'SkillSwap@2026' });
      onNotify(`Signed in as ${user.name}.`, 'success');
      onSuccess(user, 'dashboard');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await api.claimAdmin({ name: adminName, password: adminPassword });
      onNotify('Administrator account claimed and signed in.', 'success');
      onSuccess(user, 'admin');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-2xl border border-[#e4e7f1] bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#14172b]">
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h1>
        <p className="mt-1 text-sm text-[#6c738d]">
          {mode === 'login'
            ? 'Sign in to manage your skills, live sessions, and messages.'
            : 'Register with your name, email, and a protected password.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#14172b]">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ali Raza"
                className="w-full rounded-xl border border-[#e4e7f1] px-3.5 py-2.5 text-sm focus:border-[#3730a3] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#14172b]">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-[#e4e7f1] px-3.5 py-2.5 text-sm focus:border-[#3730a3] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#14172b]">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'login' ? 'Enter password' : 'Minimum 6 characters'}
              className="w-full rounded-xl border border-[#e4e7f1] px-3.5 py-2.5 text-sm focus:border-[#3730a3] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#3730a3] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2e278c] disabled:opacity-60"
          >
            {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="mt-6 space-y-3 border-t border-[#e4e7f1] pt-4">
            <div className="text-xs font-semibold text-[#4b526d]">Quick-Sign Demo Members (Test Real-Time Multi-Tab)</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo('ali.raza@skillswap.pk')}
                className="rounded-lg border border-[#e4e7f1] bg-[#f7f8fc] px-3 py-2 text-left text-xs hover:border-[#3730a3]"
              >
                <div className="font-semibold text-[#14172b]">Ali Raza</div>
                <div className="ss-mono truncate text-[11px] text-[#6c738d]">Python Mentor</div>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo('sara.khan@skillswap.pk')}
                className="rounded-lg border border-[#e4e7f1] bg-[#f7f8fc] px-3 py-2 text-left text-xs hover:border-[#3730a3]"
              >
                <div className="font-semibold text-[#14172b]">Sara Khan</div>
                <div className="ss-mono truncate text-[11px] text-[#6c738d]">Design Mentor</div>
              </button>
            </div>
            <p className="ss-mono text-[11px] text-[#6c738d]">
              Seeded password: SkillSwap@2026 (open an Incognito window as Sara to chat & call Ali in real time)
            </p>

            {adminStatus && !adminStatus.claimed && (
              <div className="rounded-xl border border-[#e4e7f1] bg-[#f7f8fc] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#14172b]">First-Run Admin Setup</span>
                  <button
                    type="button"
                    onClick={() => setShowAdminClaim((v) => !v)}
                    className="text-xs font-semibold text-[#3730a3] hover:underline"
                  >
                    {showAdminClaim ? 'Hide' : 'Claim Admin'}
                  </button>
                </div>
                {showAdminClaim && (
                  <form onSubmit={handleClaimAdmin} className="mt-3 space-y-2">
                    <p className="text-[11px] text-[#4b526d]">
                      Claim <span className="ss-mono">{adminStatus.adminEmail}</span> with your chosen password.
                    </p>
                    <input
                      type="text"
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="Administrator name"
                      className="w-full rounded-lg border border-[#e4e7f1] bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Choose admin password (8+ chars)"
                      className="w-full rounded-lg border border-[#e4e7f1] bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-lg bg-[#14172b] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Claim Administrator Account
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 text-center text-xs text-[#6c738d]">
          {mode === 'login' ? (
            <>
              New to SkillSwap?{' '}
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="font-semibold text-[#3730a3] hover:underline"
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="font-semibold text-[#3730a3] hover:underline"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
