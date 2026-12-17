import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  Calendar,
  ChevronDown,
  Coins,
  Download,
  FolderOpen,
  HelpCircle,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { CallPanel, type ActiveCallRequest } from './components/CallPanel.tsx';
import { Avatar, StatusLabel, ToastStack, type ToastItem } from './components/Ui.tsx';
import { api } from './lib/api.ts';
import { realtime } from './lib/realtime.ts';
import { AdminView, ProfileView, SettingsView, SetupGuideView, SupportView } from './pages/AccountViews.tsx';
import { CreditsView, MessagesView, ProgressView, ResourcesView } from './pages/ConnectViews.tsx';
import { AuthView, HomeView } from './pages/HomeAndAuth.tsx';
import { CalendarView, DashboardView, MatchesView, SessionsView, SkillsView } from './pages/WorkspaceViews.tsx';
import type { AvailabilityStatus, NotificationItem, PublicUser } from './types.ts';

const PUBLIC_VIEWS = new Set(['home', 'login', 'register', 'support', 'setup']);

function parseHash(): { view: string; withId?: number } {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const view = pathPart || 'home';
  const params = new URLSearchParams(queryPart || '');
  const withParam = params.get('with');
  return {
    view,
    withId: withParam ? Number(withParam) : undefined,
  };
}

export default function App() {
  const [me, setMe] = useState<PublicUser | null>(null);
  const [booting, setBooting] = useState(true);
  const [route, setRoute] = useState<{ view: string; withId?: number }>(() => parseHash());
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [outgoingCall, setOutgoingCall] = useState<ActiveCallRequest | null>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const notify = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const navigate = useCallback((target: string) => {
    const normalized = target.startsWith('/') ? target.slice(1) : target;
    window.location.hash = `#/${normalized}`;
    setMobileMenuOpen(false);
    setWorkspaceOpen(false);
    setNotifOpen(false);
    setAccountOpen(false);
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const list = await api.getNotifications();
      setNotifications(list);
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const user = await api.me();
      setMe(user);
      if (user) {
        realtime.connect();
        await refreshNotifications();
      } else {
        realtime.disconnect();
        setNotifications([]);
      }
    } catch {
      setMe(null);
    } finally {
      setBooting(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Global real-time WebSocket listeners
  useEffect(() => {
    if (!me) return;
    const offNotif = realtime.on('notification:new', (n: NotificationItem) => {
      setNotifications((prev) => (prev.some((x) => x.id === n.id) ? prev : [n, ...prev]));
      notify(`${n.title}: ${n.message}`, 'info');
    });
    const offCredits = realtime.on('credits:updated', (p: { credits: number }) => {
      setMe((prev) => (prev ? { ...prev, credits: p.credits } : prev));
    });
    const offSess = realtime.on('session:updated', () => {
      void refreshNotifications();
    });
    return () => {
      offNotif();
      offCredits();
      offSess();
    };
  }, [me?.id, notify, refreshNotifications]);

  // Route guard
  useEffect(() => {
    if (booting) return;
    if (!me && !PUBLIC_VIEWS.has(route.view)) {
      navigate('login');
    } else if (me && (route.view === 'login' || route.view === 'register')) {
      navigate(me.role === 'admin' ? 'admin' : 'dashboard');
    }
  }, [booting, me, route.view, navigate]);

  const handleAuthSuccess = (user: PublicUser, targetView: string) => {
    setMe(user);
    realtime.connect();
    void refreshNotifications();
    navigate(targetView);
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } finally {
      realtime.disconnect();
      setMe(null);
      setNotifications([]);
      navigate('');
      notify('Signed out.', 'info');
    }
  };

  const handleStatusChange = async (status: AvailabilityStatus) => {
    try {
      const updated = await api.updateAvailabilityStatus(status);
      setMe(updated);
      notify(`Availability status set to ${status}.`, 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  };

  const handleMarkAllRead = async () => {
    await api.markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleReadNotif = async (n: NotificationItem) => {
    await api.markNotificationRead(n.id);
    setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    navigate(n.linkView || 'dashboard');
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const renderMainView = () => {
    if (booting) {
      return (
        <div className="py-20 text-center text-sm text-[#6c738d]">Loading SkillSwap workspace...</div>
      );
    }

    switch (route.view) {
      case 'home':
        return <HomeView onNavigate={navigate} />;
      case 'login':
        return <AuthView mode="login" onSuccess={handleAuthSuccess} onNavigate={navigate} onNotify={notify} />;
      case 'register':
        return <AuthView mode="register" onSuccess={handleAuthSuccess} onNavigate={navigate} onNotify={notify} />;
      case 'support':
        return <SupportView me={me} onNotify={notify} />;
      case 'setup':
        return <SetupGuideView />;
      case 'dashboard':
        return me ? <DashboardView me={me} onNavigate={navigate} /> : null;
      case 'skills':
        return me ? <SkillsView me={me} onUserUpdated={setMe} onNotify={notify} /> : null;
      case 'matches':
        return me ? <MatchesView onNavigate={navigate} onNotify={notify} /> : null;
      case 'sessions':
        return me ? <SessionsView onNavigate={navigate} onNotify={notify} onRefreshMe={refreshMe} /> : null;
      case 'calendar':
        return me ? <CalendarView onNavigate={navigate} /> : null;
      case 'messages':
        return me ? (
          <MessagesView
            me={me}
            initialPartnerId={route.withId}
            onStartCall={setOutgoingCall}
            onNotify={notify}
          />
        ) : null;
      case 'resources':
        return me ? <ResourcesView me={me} onNotify={notify} /> : null;
      case 'credits':
        return me ? <CreditsView me={me} /> : null;
      case 'progress':
        return me ? <ProgressView me={me} onNotify={notify} /> : null;
      case 'profile':
        return me ? <ProfileView me={me} onUserUpdated={setMe} onNotify={notify} /> : null;
      case 'settings':
        return me ? <SettingsView me={me} onUserUpdated={setMe} onNotify={notify} /> : null;
      case 'admin':
        return me?.role === 'admin' ? <AdminView onNotify={notify} /> : me ? <DashboardView me={me} onNavigate={navigate} /> : null;
      default:
        return <HomeView onNavigate={navigate} />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f7f8fc] text-[#14172b]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#e4e7f1] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
          {/* Zone 1: Brand */}
          <button
            type="button"
            onClick={() => navigate(me ? 'dashboard' : '')}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-lg font-extrabold tracking-tight text-[#14172b]"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#3730a3] text-white">
              <ArrowLeftRight className="h-4 w-4" />
            </span>
            <span>SkillSwap</span>
          </button>

          {/* Zone 2: Navigation */}
          {!me ? (
            <nav className="hidden items-center gap-6 md:flex">
              {[
                ['home', 'How It Works'],
                ['setup', 'Setup & ZIP'],
                ['support', 'Support'],
                ['login', 'Sign In'],
              ].map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => navigate(k === 'home' ? '' : k)}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition ${
                    route.view === k
                      ? 'border-[#3730a3] font-semibold text-[#3730a3]'
                      : 'border-transparent text-[#4b526d] hover:text-[#3730a3]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          ) : (
            <nav className="hidden items-center gap-5 lg:flex">
              {[
                ['dashboard', 'Dashboard'],
                ['skills', 'Skills'],
                ['matches', 'Matches'],
                ['sessions', 'Sessions'],
                ['messages', 'Messages'],
              ].map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => navigate(k)}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition ${
                    route.view === k
                      ? 'border-[#3730a3] font-semibold text-[#3730a3]'
                      : 'border-transparent text-[#4b526d] hover:text-[#3730a3]'
                  }`}
                >
                  {label}
                </button>
              ))}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setWorkspaceOpen((v) => !v);
                    setNotifOpen(false);
                    setAccountOpen(false);
                  }}
                  className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 text-sm font-medium text-[#4b526d] hover:text-[#3730a3]"
                >
                  <span>Workspace</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                {workspaceOpen && (
                  <div className="absolute left-0 top-10 w-56 rounded-xl border border-[#e4e7f1] bg-white p-2 shadow-lg">
                    {[
                      ['calendar', 'Calendar Schedule', Calendar],
                      ['resources', 'Learning Resources', FolderOpen],
                      ['credits', 'Credit History', Coins],
                      ['progress', 'Learning Progress', Trophy],
                      ['support', 'Feedback & Support', HelpCircle],
                      ['setup', 'VS Code & ZIP Guide', Download],
                    ].map(([k, label, Icon]) => {
                      const Ic = Icon as typeof Calendar;
                      return (
                        <button
                          key={k as string}
                          type="button"
                          onClick={() => navigate(k as string)}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#14172b] hover:bg-[#f7f8fc]"
                        >
                          <Ic className="h-4 w-4 text-[#3730a3]" />
                          <span>{label as string}</span>
                        </button>
                      );
                    })}
                    {me.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => navigate('admin')}
                        className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-[#e4e7f1] px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>Admin Console</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </nav>
          )}

          {/* Zone 3: Primary Action / User Controls */}
          <div className="flex shrink-0 items-center gap-2">
            {!me ? (
              <button
                type="button"
                onClick={() => navigate('register')}
                className="hidden whitespace-nowrap shrink-0 rounded-xl bg-[#3730a3] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2e278c] md:inline-flex"
              >
                Get Started
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('credits')}
                  className="ss-mono hidden items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e4e7f1] px-3 py-1.5 text-xs font-semibold text-[#14172b] hover:border-[#3730a3] sm:inline-flex"
                >
                  <Coins className="h-3.5 w-3.5 text-amber-500" />
                  <span>{me.credits} Credits</span>
                </button>

                {/* Notifications */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen((v) => !v);
                      setAccountOpen(false);
                      setWorkspaceOpen(false);
                    }}
                    aria-label="Notifications"
                    className="relative rounded-xl border border-[#e4e7f1] p-2 text-[#4b526d] hover:border-[#3730a3] hover:text-[#3730a3]"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="ss-mono absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-2xl border border-[#e4e7f1] bg-white shadow-xl">
                      <div className="flex items-center justify-between border-b border-[#e4e7f1] px-3.5 py-2.5">
                        <span className="text-xs font-bold text-[#14172b]">Notifications</span>
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-xs font-semibold text-[#3730a3] hover:underline"
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="max-h-80 divide-y divide-[#e4e7f1] overflow-y-auto">
                        {notifications.length ? (
                          notifications.slice(0, 8).map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => handleReadNotif(n)}
                              className={`block w-full px-3.5 py-2.5 text-left hover:bg-[#f7f8fc] ${
                                n.read ? 'opacity-70' : 'bg-[#f7f8fc]'
                              }`}
                            >
                              <div className="flex items-center justify-between text-xs">
                                <strong className="text-[#14172b]">{n.title}</strong>
                                <span className="ss-mono text-[10px] text-[#6c738d]">{n.createdAt}</span>
                              </div>
                              <div className="mt-0.5 text-xs text-[#4b526d]">{n.message}</div>
                            </button>
                          ))
                        ) : (
                          <div className="p-6 text-center text-xs text-[#6c738d]">No notifications yet.</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Account Menu */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen((v) => !v);
                      setNotifOpen(false);
                      setWorkspaceOpen(false);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#e4e7f1] bg-[#f7f8fc] px-2 py-1 text-xs font-semibold text-[#14172b] hover:border-[#3730a3]"
                  >
                    <Avatar name={me.name} size="sm" />
                    <span className="hidden max-w-[110px] truncate xl:inline">{me.name}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#6c738d]" />
                  </button>

                  {accountOpen && (
                    <div className="absolute right-0 top-11 z-50 w-64 rounded-2xl border border-[#e4e7f1] bg-white p-2 shadow-xl">
                      <div className="border-b border-[#e4e7f1] px-2.5 py-2">
                        <div className="text-xs font-bold text-[#14172b]">{me.name}</div>
                        <div className="truncate text-[11px] text-[#6c738d]">{me.email}</div>
                        <div className="mt-1.5">
                          <StatusLabel status={me.availabilityStatus} liveConnected />
                        </div>
                      </div>

                      <div className="border-b border-[#e4e7f1] px-2.5 py-2">
                        <div className="mb-1.5 text-[11px] font-semibold text-[#6c738d]">Availability Status</div>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              ['online', 'Online'],
                              ['unavailable', 'Busy'],
                              ['offline', 'Offline'],
                            ] as const
                          ).map(([st, label]) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleStatusChange(st)}
                              className={`rounded-lg border py-1 text-[11px] font-semibold ${
                                me.availabilityStatus === st
                                  ? 'border-[#3730a3] bg-[#eef0ff] text-[#3730a3]'
                                  : 'border-[#e4e7f1] text-[#4b526d]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="py-1">
                        <button
                          type="button"
                          onClick={() => navigate('profile')}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[#14172b] hover:bg-[#f7f8fc]"
                        >
                          <User className="h-3.5 w-3.5" />
                          <span>My Profile & Verification</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('settings')}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[#14172b] hover:bg-[#f7f8fc]"
                        >
                          <Settings className="h-3.5 w-3.5" />
                          <span>Privacy & Settings</span>
                        </button>
                        <a
                          href="/api/download-project"
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[#14172b] hover:bg-[#f7f8fc]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download Full Project ZIP</span>
                        </a>
                        {me.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => navigate('admin')}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Admin Console</span>
                          </button>
                        )}
                      </div>

                      <div className="border-t border-[#e4e7f1] pt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="rounded-lg p-1.5 text-[#14172b] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#e4e7f1] bg-white px-4 py-3 lg:hidden">
            {!me ? (
              <div className="flex flex-col gap-2">
                <button type="button" onClick={() => navigate('')} className="py-1.5 text-left text-sm font-medium">
                  How It Works
                </button>
                <button type="button" onClick={() => navigate('setup')} className="py-1.5 text-left text-sm font-medium">
                  Setup & ZIP
                </button>
                <button type="button" onClick={() => navigate('support')} className="py-1.5 text-left text-sm font-medium">
                  Support
                </button>
                <button type="button" onClick={() => navigate('login')} className="py-1.5 text-left text-sm font-medium">
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => navigate('register')}
                  className="mt-1 rounded-xl bg-[#3730a3] py-2 text-sm font-semibold text-white"
                >
                  Get Started
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                {[
                  ['dashboard', 'Dashboard'],
                  ['skills', 'Skills'],
                  ['matches', 'Matches'],
                  ['sessions', 'Sessions'],
                  ['messages', 'Messages'],
                  ['calendar', 'Calendar'],
                  ['resources', 'Resources'],
                  ['credits', 'Credits'],
                  ['progress', 'Progress'],
                  ['setup', 'Setup & ZIP'],
                ].map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => navigate(k)}
                    className="rounded-lg border border-[#e4e7f1] px-3 py-2 text-left"
                  >
                    {l}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{renderMainView()}</main>

      <footer className="mt-10 border-t border-[#e4e7f1] bg-white py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-[#6c738d] sm:flex-row sm:px-6">
          <div>
            <strong className="text-[#14172b]">SkillSwap</strong> — Your Knowledge Is Your Currency
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => navigate('setup')} className="hover:text-[#3730a3]">
              VS Code & SQLite Guide
            </button>
            <span aria-hidden="true">·</span>
            <a href="/api/download-project" className="hover:text-[#3730a3]">
              Download Project ZIP
            </a>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => navigate('support')} className="hover:text-[#3730a3]">
              Feedback & Support
            </button>
          </div>
        </div>
      </footer>

      {me && (
        <CallPanel
          outgoingRequest={outgoingCall}
          onClearOutgoing={() => setOutgoingCall(null)}
          onNotify={notify}
        />
      )}

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
