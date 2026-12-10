export type CourseDeliveryType = 'LIVE' | 'RECORDED';

export type LiveLinkPlatform =
  | 'ZOOM'
  | 'GOOGLE_MEET'
  | 'MICROSOFT_TEAMS'
  | 'YOUTUBE_LIVE'
  | 'OTHER'
  | string;

export interface LiveLinkCourseSummary {
  id: string;
  title: string;
  slug: string;
  courseType: CourseDeliveryType;
  trainerId: string | null;
}

export interface LiveLink {
  id: string;
  courseId: string;
  createdById: string | null;
  title: string;
  description: string | null;
  meetingUrl: string;
  liveUrl: string;
  platform: LiveLinkPlatform;
  meetingId: string | null;
  passcode: string | null;
  scheduledAt: string | null;
  durationMinutes: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  course?: LiveLinkCourseSummary;
}

export interface CreateLiveLinkPayload {
  courseId: string;
  title: string;
  description?: string | null;
  meetingUrl: string;
  platform?: LiveLinkPlatform;
  meetingId?: string | null;
  passcode?: string | null;
  scheduledAt?: string | null;
  durationMinutes?: number | null;
  isActive?: boolean;
}

export interface UpdateLiveLinkPayload {
  courseId?: string;
  title?: string;
  description?: string | null;
  meetingUrl?: string;
  platform?: LiveLinkPlatform;
  meetingId?: string | null;
  passcode?: string | null;
  scheduledAt?: string | null;
  durationMinutes?: number | null;
  isActive?: boolean;
}

export interface LiveLinksPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore?: boolean;
}

export interface LiveLinksPaginatedResponse {
  liveLinks: LiveLink[];
  pagination: LiveLinksPagination;
}
