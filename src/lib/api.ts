import type {
  AvailabilityStatus,
  ChatMessage,
  CreditTransaction,
  LearningGoal,
  LearningResource,
  MatchUser,
  NotificationItem,
  NotificationPrefs,
  PlatformStats,
  PrivacySettings,
  PublicUser,
  SessionItem,
  SkillLevel,
  SupportTicket,
  UserReport,
} from '../types.ts';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'SkillSwap',
  };
  if (method === 'POST') {
    headers['Content-Type'] = 'application/json';
  }
  if (memoryToken) {
    headers['Authorization'] = `Bearer ${memoryToken}`;
  }

  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'include',
    headers,
    body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined,
  });

  const json = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json;
}

export const api = {
  getAdminStatus: () =>
    request<{ adminEmail: string; claimed: boolean; envConfigured: boolean }>('GET', '/auth/admin-status'),
  claimAdmin: async (data: { name: string; password: string }) => {
    const res = await request<{ user: PublicUser; token: string }>('POST', '/auth/claim-admin', data);
    setAuthToken(res.token);
    return res.user;
  },
  register: async (data: { name: string; email: string; password: string }) => {
    const res = await request<{ user: PublicUser; token: string }>('POST', '/auth/register', data);
    setAuthToken(res.token);
    return res.user;
  },
  login: async (data: { email: string; password: string }) => {
    const res = await request<{ user: PublicUser; token: string }>('POST', '/auth/login', data);
    setAuthToken(res.token);
    return res.user;
  },
  logout: async () => {
    await request<{ ok: boolean }>('POST', '/auth/logout', {});
    setAuthToken(null);
  },
  me: async () => {
    const res = await request<{ user: PublicUser | null; token: string | null }>('GET', '/users/me');
    if (res.token) setAuthToken(res.token);
    return res.user;
  },
  updateProfile: (data: { name: string; bio: string; days: string[]; timeSlots: string[] }) =>
    request<PublicUser>('POST', '/users/update', data),
  updateAvailabilityStatus: (status: AvailabilityStatus) =>
    request<PublicUser>('POST', '/users/availability-status', { status }),
  requestVerificationCode: () =>
    request<{ email: string; codePreview: string }>('POST', '/users/request-verification', {}),
  verifyEmailCode: (code: string) => request<PublicUser>('POST', '/users/verify-email', { code }),
  updatePassword: (data: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>('POST', '/users/update-password', data),
  updatePrivacy: (privacy: PrivacySettings) =>
    request<PublicUser>('POST', '/users/update-privacy', privacy),
  updateNotificationPrefs: (prefs: NotificationPrefs) =>
    request<PublicUser>('POST', '/users/update-notification-prefs', prefs),

  addSkill: (data: { type: 'teach' | 'learn'; name: string; level: SkillLevel; category: string }) =>
    request<PublicUser>('POST', '/skills/add', data),
  removeSkill: (data: { type: 'teach' | 'learn'; name: string }) =>
    request<PublicUser>('POST', '/skills/remove', data),

  getMatches: () => request<MatchUser[]>('GET', '/matches/list'),

  requestSession: (data: {
    partnerId: number;
    skill: string;
    date: string;
    time: string;
    durationMins?: number;
    notes?: string;
    exchangeMode: 'mutual' | 'credit';
  }) => request<{ id: number }>('POST', '/sessions/request', data),
  getSessions: () => request<SessionItem[]>('GET', '/sessions/list'),
  updateSession: (id: number, status: 'accepted' | 'rejected' | 'completed') =>
    request<{ ok: boolean }>('POST', '/sessions/update', { id, status }),
  rescheduleSession: (data: { id: number; date: string; time: string; note?: string }) =>
    request<{ ok: boolean }>('POST', '/sessions/reschedule', data),
  cancelSession: (data: { id: number; reason: string }) =>
    request<{ ok: boolean }>('POST', '/sessions/cancel', data),

  getContacts: () => request<PublicUser[]>('GET', '/messages/contacts'),
  getThread: (partnerId: number) =>
    request<ChatMessage[]>('GET', `/messages/thread?partnerId=${encodeURIComponent(String(partnerId))}`),
  sendMessage: (data: { partnerId: number; text: string; resourceId?: number | null }) =>
    request<ChatMessage>('POST', '/messages/send', data),

  addReview: (data: { sessionId: number; stars: number; text: string }) =>
    request<{ ok: boolean }>('POST', '/reviews/add', data),

  getCreditTransactions: () => request<CreditTransaction[]>('GET', '/credits/history'),

  getGoals: () => request<LearningGoal[]>('GET', '/progress/goals'),
  addGoal: (data: { skill: string; targetLevel: SkillLevel; targetSessions: number; deadline: string; notes: string }) =>
    request<{ id: number }>('POST', '/progress/goals/add', data),
  updateGoal: (data: { id: number; completedSessions: number }) =>
    request<{ ok: boolean }>('POST', '/progress/goals/update', data),
  deleteGoal: (id: number) => request<{ ok: boolean }>('POST', '/progress/goals/delete', { id }),

  getResources: () => request<LearningResource[]>('GET', '/resources/list'),
  addResource: (data: {
    title: string;
    type: 'note' | 'link' | 'document';
    skill: string;
    sharedWithId: number | null;
    url?: string;
    content?: string;
  }) => request<{ id: number }>('POST', '/resources/add', data),
  deleteResource: (id: number) => request<{ ok: boolean }>('POST', '/resources/delete', { id }),

  getNotifications: () => request<NotificationItem[]>('GET', '/notifications/list'),
  markNotificationRead: (id: number) => request<{ ok: boolean }>('POST', '/notifications/mark-read', { id }),
  markAllNotificationsRead: () => request<{ ok: boolean }>('POST', '/notifications/mark-all-read', {}),

  reportUser: (data: { reportedUserId: number; reason: string; details: string }) =>
    request<{ ok: boolean }>('POST', '/safety/report', data),
  blockUser: (userId: number) => request<{ ok: boolean }>('POST', '/safety/block', { userId }),
  unblockUser: (userId: number) => request<{ ok: boolean }>('POST', '/safety/unblock', { userId }),
  getBlockedUsers: () => request<PublicUser[]>('GET', '/safety/blocked'),

  getSupportTickets: () => request<SupportTicket[]>('GET', '/support/list'),
  submitSupportTicket: (data: {
    category: string;
    subject: string;
    message: string;
    guestName?: string;
    guestEmail?: string;
  }) => request<{ ok: boolean }>('POST', '/support/create', data),

  getIceConfig: () => request<{ iceServers: RTCIceServer[] }>('GET', '/calls/ice-config'),

  adminGetUsers: () => request<PublicUser[]>('GET', '/admin/users'),
  adminToggleUser: (id: number) => request<{ ok: boolean }>('POST', '/admin/toggle-user', { id }),
  adminToggleVerified: (id: number) => request<{ ok: boolean }>('POST', '/admin/toggle-verified', { id }),
  adminGetReports: () => request<UserReport[]>('GET', '/admin/reports'),
  adminResolveReport: (data: { id: number; status: string; adminNote: string; deactivateAccount: boolean }) =>
    request<{ ok: boolean }>('POST', '/admin/resolve-report', data),
  adminGetTickets: () => request<SupportTicket[]>('GET', '/admin/tickets'),
  adminRespondTicket: (data: { id: number; status: string; adminReply: string }) =>
    request<{ ok: boolean }>('POST', '/admin/respond-ticket', data),
  adminGetPlatformStats: () => request<PlatformStats>('GET', '/admin/stats'),
};
