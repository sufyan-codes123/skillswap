export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type AvailabilityStatus = 'online' | 'unavailable' | 'offline';
export type UserRole = 'user' | 'admin';

export interface SkillItem {
  id?: number;
  name: string;
  level: SkillLevel;
  category: string;
}

export interface PrivacySettings {
  showBio: boolean;
  showAvailability: boolean;
  showReviews: boolean;
  showOnlineStatus: boolean;
}

export interface NotificationPrefs {
  sessionRequests: boolean;
  sessionUpdates: boolean;
  messages: boolean;
  approachingReminders: boolean;
  credits: boolean;
  reviews: boolean;
}

export interface ReviewItem {
  id: number;
  sessionId: number;
  fromUserId: number;
  toUserId: number;
  fromName: string;
  stars: number;
  text: string;
  createdAt: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  bio: string;
  role: UserRole;
  active: boolean;
  emailVerified: boolean;
  credits: number;
  days: string[];
  timeSlots: string[];
  availabilityStatus: AvailabilityStatus;
  liveConnected?: boolean;
  privacy: PrivacySettings;
  notificationPrefs: NotificationPrefs;
  joinedAt: string;
  teach: SkillItem[];
  learn: SkillItem[];
  reviewCount: number;
  reviews: ReviewItem[];
  rating: number;
}

export interface MatchUser extends PublicUser {
  score: number;
  mutual: boolean;
  theyTeach: string | null;
  theyWant: string | null;
  sharedDays: string[];
}

export interface SessionItem {
  id: number;
  teacherId: number;
  learnerId: number;
  skill: string;
  date: string;
  time: string;
  durationMins: number;
  notes: string;
  exchangeMode: 'mutual' | 'credit';
  status: 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';
  requestedBy: number;
  cancelReason?: string | null;
  rescheduledFrom?: string | null;
  createdAt: string;
  role: 'teach' | 'learn';
  partner: PublicUser;
  canAct: boolean;
  reviewed: boolean;
}

export interface ChatMessage {
  id: number;
  senderId: number;
  receiverId: number;
  text: string;
  resourceId: number | null;
  createdAt: number;
}

export interface CreditTransaction {
  id: number;
  userId: number;
  type: string;
  amount: number;
  balanceAfter: number;
  skill: string;
  partnerName: string;
  sessionId: number | null;
  description: string;
  createdAt: string;
}

export interface LearningGoal {
  id: number;
  userId: number;
  skill: string;
  targetLevel: SkillLevel;
  targetSessions: number;
  completedSessions: number;
  deadline: string;
  notes: string;
  createdAt: string;
}

export interface LearningResource {
  id: number;
  ownerId: number;
  ownerName: string;
  sharedWithId: number | null;
  sharedWithName: string;
  title: string;
  type: 'note' | 'link' | 'document';
  skill: string;
  url: string | null;
  content: string | null;
  fileName: string | null;
  fileSize: number | null;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  userId: number;
  category: string;
  title: string;
  message: string;
  linkView: string;
  read: boolean;
  createdAt: string;
}

export interface UserReport {
  id: number;
  reporterId: number;
  reporterName: string;
  reportedUserId: number;
  reportedUserName: string;
  reason: string;
  details: string;
  status: string;
  adminNote?: string | null;
  createdAt: string;
}

export interface SupportTicket {
  id: number;
  userId: number | null;
  userName: string;
  userEmail: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  adminReply?: string | null;
  repliedAt?: string | null;
  createdAt: string;
}

export interface PlatformStats {
  totalUsers: number;
  activeUsers: number;
  verifiedUsers: number;
  totalSessions: number;
  pendingReports: number;
  openTickets: number;
}
