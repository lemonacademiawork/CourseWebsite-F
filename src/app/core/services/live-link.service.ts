import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  LiveLink,
  LiveLinkPlatform,
  CreateLiveLinkPayload,
  UpdateLiveLinkPayload,
  LiveLinksPaginatedResponse
} from '../models/live-link.model';

export const LIVE_LINK_PLATFORMS: { value: LiveLinkPlatform; label: string; icon: string }[] = [
  { value: 'ZOOM', label: 'Zoom', icon: 'videocam' },
  { value: 'GOOGLE_MEET', label: 'Google Meet', icon: 'video_camera_front' },
  { value: 'MICROSOFT_TEAMS', label: 'Microsoft Teams', icon: 'groups' },
  { value: 'YOUTUBE_LIVE', label: 'YouTube Live', icon: 'smart_display' },
  { value: 'OTHER', label: 'Other Platform', icon: 'link' }
];

@Injectable({
  providedIn: 'root'
})
export class LiveLinkService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/live-links`;
  private coursesApiUrl = `${environment.apiUrl}/courses`;

  /** GET /api/v1/live-links — Role-scoped live links list */
  getLiveLinks(params?: {
    courseId?: string;
    isActive?: 'true' | 'false' | 'all' | string;
    upcoming?: boolean | 'true' | string;
    search?: string;
    page?: number;
    limit?: number;
  }): Observable<LiveLinksPaginatedResponse> {
    let httpParams = new HttpParams();
    if (params?.courseId) httpParams = httpParams.set('courseId', params.courseId);
    if (params?.isActive && params.isActive !== 'all') {
      httpParams = httpParams.set('isActive', String(params.isActive));
    } else if (params?.isActive === 'all') {
      httpParams = httpParams.set('isActive', 'all');
    }
    if (params?.upcoming !== undefined && params?.upcoming !== '' && params?.upcoming !== false) {
      httpParams = httpParams.set('upcoming', 'true');
    }
    if (params?.search?.trim()) httpParams = httpParams.set('search', params.search.trim());
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.limit) httpParams = httpParams.set('limit', String(params.limit));

    return this.http.get<any>(this.apiUrl, { params: httpParams }).pipe(
      map(res => this.extractPaginatedResponse(res, params?.page || 1, params?.limit || 20))
    );
  }

  /** GET /api/v1/live-links/my — Student's enrolled live links */
  getMyLiveLinks(params?: {
    courseId?: string;
    upcoming?: boolean | 'true' | string;
    page?: number;
    limit?: number;
  }): Observable<LiveLinksPaginatedResponse> {
    let httpParams = new HttpParams();
    if (params?.courseId) httpParams = httpParams.set('courseId', params.courseId);
    if (params?.upcoming !== undefined && params?.upcoming !== '' && params?.upcoming !== false) {
      httpParams = httpParams.set('upcoming', 'true');
    }
    if (params?.page) httpParams = httpParams.set('page', String(params.page));
    if (params?.limit) httpParams = httpParams.set('limit', String(params.limit));

    return this.http.get<any>(`${this.apiUrl}/my`, { params: httpParams }).pipe(
      map(res => this.extractPaginatedResponse(res, params?.page || 1, params?.limit || 20))
    );
  }

  /** GET /api/v1/courses/:courseId/live-links — Get live links for one course (returns 403 if not actively enrolled) */
  getCourseLiveLinks(courseId: string): Observable<LiveLink[]> {
    return this.http.get<any>(`${this.coursesApiUrl}/${courseId}/live-links`).pipe(
      map(res => {
        const raw = res?.liveLinks || res?.data?.liveLinks || res?.data || [];
        return (Array.isArray(raw) ? raw : []).map((l: any) => this.mapLiveLink(l));
      })
    );
  }

  /** GET /api/v1/live-links/:id — Get single live link */
  getLiveLink(id: string): Observable<LiveLink> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(
      map(res => this.mapLiveLink(res?.data || res?.liveLink || res))
    );
  }

  /** POST /api/v1/live-links — Create live link (Admin or course Trainer) */
  createLiveLink(payload: CreateLiveLinkPayload): Observable<LiveLink> {
    return this.http.post<any>(this.apiUrl, this.normalizePayload(payload)).pipe(
      map(res => this.mapLiveLink(res?.data || res?.liveLink || res))
    );
  }

  /** PATCH /api/v1/live-links/:id — Update live link (Admin or course Trainer) */
  updateLiveLink(id: string, payload: UpdateLiveLinkPayload): Observable<LiveLink> {
    return this.http.patch<any>(`${this.apiUrl}/${id}`, this.normalizePayload(payload)).pipe(
      map(res => this.mapLiveLink(res?.data || res?.liveLink || res))
    );
  }

  /** PATCH /api/v1/live-links/:id/toggle — Toggle active/inactive status */
  toggleLiveLink(id: string): Observable<LiveLink> {
    return this.http.patch<any>(`${this.apiUrl}/${id}/toggle`, {}).pipe(
      map(res => this.mapLiveLink(res?.data || res?.liveLink || res))
    );
  }

  /** DELETE /api/v1/live-links/:id — Delete live link */
  deleteLiveLink(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  public mapLiveLink(l: any): LiveLink {
    const meetingUrl = l?.meetingUrl || l?.liveUrl || '';
    return {
      id: l?.id || l?._id || '',
      courseId: l?.courseId || l?.course?.id || '',
      createdById: l?.createdById ?? null,
      title: l?.title || 'Live Session',
      description: l?.description ?? null,
      meetingUrl,
      liveUrl: l?.liveUrl || meetingUrl,
      platform: (l?.platform || 'ZOOM').toUpperCase(),
      meetingId: l?.meetingId ?? null,
      passcode: l?.passcode ?? null,
      scheduledAt: l?.scheduledAt ?? null,
      durationMinutes: l?.durationMinutes !== undefined && l?.durationMinutes !== null ? Number(l.durationMinutes) : null,
      isActive: l?.isActive !== false,
      createdAt: l?.createdAt || '',
      updatedAt: l?.updatedAt || '',
      course: l?.course
        ? {
            id: l.course.id,
            title: l.course.title,
            slug: l.course.slug,
            courseType: (l.course.courseType || 'RECORDED').toUpperCase() === 'LIVE' ? 'LIVE' : 'RECORDED',
            trainerId: l.course.trainerId ?? null
          }
        : undefined
    };
  }

  private normalizePayload(payload: CreateLiveLinkPayload | UpdateLiveLinkPayload): any {
    const body: any = { ...payload };
    if (body.title !== undefined) body.title = body.title.trim();
    if (body.meetingUrl !== undefined) body.meetingUrl = body.meetingUrl.trim();
    if (body.description !== undefined) {
      body.description = body.description && body.description.trim() ? body.description.trim() : null;
    }
    if (body.meetingId !== undefined) {
      body.meetingId = body.meetingId && body.meetingId.trim() ? body.meetingId.trim() : null;
    }
    if (body.passcode !== undefined) {
      body.passcode = body.passcode && body.passcode.trim() ? body.passcode.trim() : null;
    }
    if (body.durationMinutes !== undefined && body.durationMinutes !== null && body.durationMinutes !== '') {
      body.durationMinutes = Number(body.durationMinutes);
    } else if (body.durationMinutes === '') {
      body.durationMinutes = null;
    }
    return body;
  }

  private extractPaginatedResponse(res: any, fallbackPage: number, fallbackLimit: number): LiveLinksPaginatedResponse {
    const dataNode = res?.data;
    const rawList =
      res?.liveLinks ||
      dataNode?.liveLinks ||
      (Array.isArray(dataNode) ? dataNode : []) ||
      (Array.isArray(res) ? res : []);
    const liveLinks = (Array.isArray(rawList) ? rawList : []).map((l: any) => this.mapLiveLink(l));
    const pag = res?.pagination || dataNode?.pagination || {};
    return {
      liveLinks,
      pagination: {
        page: Number(pag.page) || fallbackPage,
        limit: Number(pag.limit) || fallbackLimit,
        total: pag.total !== undefined ? Number(pag.total) : liveLinks.length,
        totalPages: Number(pag.totalPages) || 1,
        hasMore: Boolean(pag.hasMore)
      }
    };
  }

  formatPlatformLabel(platform?: string): string {
    const found = LIVE_LINK_PLATFORMS.find(p => p.value === (platform || '').toUpperCase());
    if (found) return found.label;
    return (platform || 'Live Class').replace(/_/g, ' ');
  }

  getPlatformIcon(platform?: string): string {
    const found = LIVE_LINK_PLATFORMS.find(p => p.value === (platform || '').toUpperCase());
    return found ? found.icon : 'video_camera_front';
  }

  getPlatformBadgeClass(platform?: string): string {
    switch ((platform || '').toUpperCase()) {
      case 'ZOOM':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'GOOGLE_MEET':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'MICROSOFT_TEAMS':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'YOUTUBE_LIVE':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-200';
    }
  }

  isValidHttpUrl(url: string): boolean {
    if (!url || !url.trim()) return false;
    try {
      const parsed = new URL(url.trim());
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }
}
