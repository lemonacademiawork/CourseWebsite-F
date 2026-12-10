import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { LiveLinkService, LIVE_LINK_PLATFORMS } from '../../../core/services/live-link.service';
import { CourseService } from '../../../core/services/course.service';
import { AuthService } from '../../../core/services/auth.service';
import { Course } from '../../../core/models/course.model';
import {
  LiveLink,
  LiveLinkPlatform,
  CreateLiveLinkPayload,
  UpdateLiveLinkPayload
} from '../../../core/models/live-link.model';

@Component({
  selector: 'app-live-links-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 space-y-6 text-xs text-on-surface max-w-container-max mx-auto">
      <!-- Header -->
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-outline-variant/20 pb-4">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wider flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">sensors</span>
              Live Sessions API
            </span>
            @if (authService.userRole()) {
              <span class="text-[11px] text-on-surface-variant uppercase font-semibold">{{ authService.userRole() }} Portal</span>
            }
          </div>
          <h1 class="text-xl font-bold text-on-surface">Live Class Links Management</h1>
          <p class="text-xs text-on-surface-variant mt-0.5">
            Schedule and manage Zoom, Google Meet, Microsoft Teams, or YouTube Live workshop links for enrolled students.
          </p>
        </div>

        <button
          type="button"
          (click)="openCreateModal()"
          class="bg-primary text-on-primary font-bold px-4 py-2.5 rounded-xl hover:opacity-90 flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0">
          <span class="material-symbols-outlined text-sm">add_link</span>
          <span>Create Live Link</span>
        </button>
      </div>

      <!-- Banners -->
      @if (successMessage()) {
        <div class="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 flex items-center justify-between gap-2 animate-fadeIn">
          <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
            <span class="font-medium">{{ successMessage() }}</span>
          </div>
          <button (click)="successMessage.set('')" class="text-emerald-700 hover:text-emerald-900 cursor-pointer">
            <span class="material-symbols-outlined text-sm">close</span>
          </button>
        </div>
      }

      @if (errorMessage()) {
        <div class="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 flex items-center justify-between gap-2 animate-fadeIn">
          <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-rose-600 text-base">error</span>
            <span class="font-medium">{{ errorMessage() }}</span>
          </div>
          <button (click)="errorMessage.set('')" class="text-rose-700 hover:text-rose-900 cursor-pointer">
            <span class="material-symbols-outlined text-sm">close</span>
          </button>
        </div>
      }

      <!-- Filters Bar -->
      <div class="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div class="lg:col-span-4">
          <label class="block text-[10px] font-bold uppercase text-on-surface-variant mb-1">Filter by Course</label>
          <select
            [ngModel]="filterCourseId()"
            (ngModelChange)="onFilterCourseChange($event)"
            class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-primary focus:outline-none">
            <option value="">All Courses</option>
            @for (c of courses(); track c.id) {
              <option [value]="c.id">{{ c.title }} ({{ c.courseType || 'RECORDED' }})</option>
            }
          </select>
        </div>

        <div class="lg:col-span-4">
          <label class="block text-[10px] font-bold uppercase text-on-surface-variant mb-1">Search</label>
          <div class="relative">
            <span class="material-symbols-outlined absolute left-2.5 top-2 text-on-surface-variant text-sm">search</span>
            <input
              type="text"
              [ngModel]="searchQuery()"
              (ngModelChange)="onSearchChange($event)"
              placeholder="Search session title, description..."
              class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg pl-8 pr-3 py-2 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>

        <div class="lg:col-span-2">
          <label class="block text-[10px] font-bold uppercase text-on-surface-variant mb-1">Status</label>
          <select
            [ngModel]="filterIsActive()"
            (ngModelChange)="onFilterActiveChange($event)"
            class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-primary focus:outline-none">
            <option value="all">All Statuses</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
          </select>
        </div>

        <div class="lg:col-span-2 flex items-center justify-between sm:justify-start gap-2 pb-1.5">
          <label class="inline-flex items-center gap-2 cursor-pointer select-none font-semibold text-xs text-on-surface">
            <input
              type="checkbox"
              [checked]="filterUpcoming()"
              (change)="onFilterUpcomingChange($any($event.target).checked)"
              class="rounded border-outline-variant text-primary focus:ring-primary h-4 w-4"
            />
            <span>Upcoming Only</span>
          </label>
        </div>
      </div>

      <!-- Loading State -->
      @if (loading()) {
        <div class="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 p-12 text-center space-y-2">
          <span class="material-symbols-outlined text-primary text-3xl animate-spin">progress_activity</span>
          <p class="text-xs text-on-surface-variant font-medium">Loading live class links...</p>
        </div>
      } @else if (liveLinks().length === 0) {
        <!-- Empty State -->
        <div class="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 p-12 text-center space-y-3">
          <div class="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <span class="material-symbols-outlined text-2xl">video_camera_front</span>
          </div>
          <h3 class="font-bold text-sm text-on-surface">No Live Class Links Found</h3>
          <p class="text-xs text-on-surface-variant max-w-md mx-auto">
            Create a live session link for a course so enrolled students can see upcoming schedules and join directly from their classroom.
          </p>
          <button
            type="button"
            (click)="openCreateModal()"
            class="px-4 py-2 bg-primary text-on-primary font-bold rounded-xl text-xs hover:opacity-90 cursor-pointer inline-flex items-center gap-1.5">
            <span class="material-symbols-outlined text-sm">add_link</span>
            <span>Add First Live Link</span>
          </button>
        </div>
      } @else {
        <!-- Live Links Cards Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          @for (link of liveLinks(); track link.id) {
            <div
              class="bg-surface-container-lowest rounded-2xl border p-5 shadow-xs transition-all flex flex-col justify-between gap-4"
              [class]="link.isActive ? 'border-outline-variant/35 hover:border-primary/40' : 'border-outline-variant/25 opacity-75 bg-surface-container-low/40'">
              <div class="space-y-3">
                <!-- Badges Row -->
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span
                      class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border"
                      [class]="liveLinkService.getPlatformBadgeClass(link.platform)">
                      <span class="material-symbols-outlined text-xs">{{ liveLinkService.getPlatformIcon(link.platform) }}</span>
                      <span>{{ liveLinkService.formatPlatformLabel(link.platform) }}</span>
                    </span>

                    @if (link.course?.courseType === 'LIVE') {
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                        <span class="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
                        LIVE COURSE
                      </span>
                    }
                  </div>

                  <span
                    class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                    [class]="link.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-700'">
                    <span class="w-1.5 h-1.5 rounded-full" [class]="link.isActive ? 'bg-emerald-600' : 'bg-neutral-500'"></span>
                    {{ link.isActive ? 'Active' : 'Inactive' }}
                  </span>
                </div>

                <!-- Title & Course -->
                <div>
                  <h3 class="font-bold text-sm text-on-surface">{{ link.title }}</h3>
                  <p class="text-[11px] font-semibold text-primary mt-0.5">
                    {{ link.course?.title || getCourseTitle(link.courseId) }}
                  </p>
                  @if (link.description) {
                    <p class="text-xs text-on-surface-variant mt-1.5 leading-relaxed">{{ link.description }}</p>
                  }
                </div>

                <!-- Schedule & Credentials -->
                <div class="p-3 bg-surface-container-low rounded-xl border border-outline-variant/20 space-y-1.5 text-[11px]">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="flex items-center gap-1.5 text-on-surface font-medium">
                      <span class="material-symbols-outlined text-primary text-sm">calendar_clock</span>
                      @if (link.scheduledAt) {
                        <span>{{ link.scheduledAt | date:'medium' }}</span>
                      } @else {
                        <span>Flexible / Anytime Live Link</span>
                      }
                    </span>
                    @if (link.durationMinutes) {
                      <span class="px-2 py-0.5 bg-surface-container-lowest rounded-md border border-outline-variant/20 font-semibold text-on-surface-variant">
                        {{ link.durationMinutes }} min
                      </span>
                    }
                  </div>

                  <div class="flex items-center justify-between gap-2 pt-1 border-t border-outline-variant/15">
                    <span class="font-mono text-[10px] text-on-surface-variant truncate">{{ link.meetingUrl }}</span>
                    <button
                      type="button"
                      (click)="copyText(link.meetingUrl, 'url-' + link.id)"
                      class="text-[10px] font-bold text-primary hover:underline shrink-0 cursor-pointer flex items-center gap-0.5">
                      <span class="material-symbols-outlined text-xs">{{ copiedKey() === 'url-' + link.id ? 'check' : 'content_copy' }}</span>
                      <span>{{ copiedKey() === 'url-' + link.id ? 'Copied' : 'Copy URL' }}</span>
                    </button>
                  </div>

                  @if (link.meetingId || link.passcode) {
                    <div class="flex flex-wrap items-center gap-3 pt-1 text-[10px] text-on-surface-variant">
                      @if (link.meetingId) {
                        <span>Meeting ID: <strong class="font-mono text-on-surface">{{ link.meetingId }}</strong></span>
                      }
                      @if (link.passcode) {
                        <span>Passcode: <strong class="font-mono text-on-surface">{{ link.passcode }}</strong></span>
                      }
                    </div>
                  }
                </div>
              </div>

              <!-- Actions Footer -->
              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant/20">
                <a
                  [href]="link.meetingUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs inline-flex items-center gap-1 transition-colors shadow-2xs">
                  <span class="material-symbols-outlined text-sm">open_in_new</span>
                  <span>Open Meeting</span>
                </a>

                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    (click)="toggleActiveStatus(link)"
                    [disabled]="togglingId() === link.id"
                    class="px-2.5 py-1.5 rounded-lg font-semibold text-xs border transition-colors cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                    [class]="link.isActive ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'">
                    <span class="material-symbols-outlined text-xs">{{ link.isActive ? 'pause_circle' : 'play_circle' }}</span>
                    <span>{{ togglingId() === link.id ? 'Updating...' : (link.isActive ? 'Deactivate' : 'Activate') }}</span>
                  </button>

                  <button
                    type="button"
                    (click)="openEditModal(link)"
                    class="px-2.5 py-1.5 bg-surface-container-high hover:bg-surface-dim text-on-surface rounded-lg font-semibold text-xs cursor-pointer inline-flex items-center gap-1">
                    <span class="material-symbols-outlined text-xs">edit</span>
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    (click)="confirmDeleteTarget.set(link)"
                    class="px-2 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg font-semibold text-xs cursor-pointer inline-flex items-center">
                    <span class="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Pagination -->
      @if (pagination().totalPages > 1) {
        <div class="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            (click)="goToPage(currentPage() - 1)"
            [disabled]="currentPage() <= 1 || loading()"
            class="px-3 py-1.5 rounded-lg border border-outline-variant/40 text-xs font-semibold disabled:opacity-40 cursor-pointer">
            Previous
          </button>
          <span class="text-xs text-on-surface-variant font-medium">
            Page {{ pagination().page }} of {{ pagination().totalPages }} ({{ pagination().total }} total)
          </span>
          <button
            type="button"
            (click)="goToPage(currentPage() + 1)"
            [disabled]="currentPage() >= pagination().totalPages || loading()"
            class="px-3 py-1.5 rounded-lg border border-outline-variant/40 text-xs font-semibold disabled:opacity-40 cursor-pointer">
            Next
          </button>
        </div>
      }

      <!-- Create / Edit Live Link Modal -->
      @if (isFormModalOpen()) {
        <div class="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div class="bg-surface-container-lowest rounded-2xl p-6 max-w-xl w-full border border-outline-variant/30 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <div>
                <h2 class="font-bold text-base text-on-surface flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-primary">{{ editingLinkId() ? 'edit' : 'add_link' }}</span>
                  <span>{{ editingLinkId() ? 'Edit Live Class Link' : 'Create New Live Class Link' }}</span>
                </h2>
                <p class="text-[11px] text-on-surface-variant">Enrolled students can join active links directly from their dashboard &amp; course player.</p>
              </div>
              <button (click)="closeFormModal()" class="text-on-surface-variant hover:text-on-surface cursor-pointer">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>

            @if (formError()) {
              <div class="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs">
                {{ formError() }}
              </div>
            }

            <div class="space-y-3.5">
              <!-- Course Selector -->
              <div>
                <label class="block font-semibold mb-1 text-on-surface-variant">Course *</label>
                <select
                  [ngModel]="formCourseId()"
                  (ngModelChange)="formCourseId.set($event)"
                  class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-xs focus:ring-1 focus:ring-primary focus:outline-none">
                  <option value="" disabled>Select a course...</option>
                  @for (c of courses(); track c.id) {
                    <option [value]="c.id">{{ c.title }} ({{ c.courseType || 'RECORDED' }})</option>
                  }
                </select>
              </div>

              <!-- Title -->
              <div>
                <label class="block font-semibold mb-1 text-on-surface-variant">Session Title *</label>
                <input
                  type="text"
                  [ngModel]="formTitle()"
                  (ngModelChange)="formTitle.set($event)"
                  placeholder="e.g. Week 1 Live Workshop"
                  class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <!-- Platform & Duration -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold mb-1 text-on-surface-variant">Platform</label>
                  <select
                    [ngModel]="formPlatform()"
                    (ngModelChange)="formPlatform.set($event)"
                    class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-xs focus:ring-1 focus:ring-primary focus:outline-none">
                    @for (p of platforms; track p.value) {
                      <option [value]="p.value">{{ p.label }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label class="block font-semibold mb-1 text-on-surface-variant">Duration (Minutes)</label>
                  <input
                    type="number"
                    min="5"
                    [ngModel]="formDurationMinutes()"
                    (ngModelChange)="formDurationMinutes.set($event)"
                    placeholder="60"
                    class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>

              <!-- Meeting URL -->
              <div>
                <label class="block font-semibold mb-1 text-on-surface-variant">Meeting URL (http:// or https://) *</label>
                <input
                  type="url"
                  [ngModel]="formMeetingUrl()"
                  (ngModelChange)="formMeetingUrl.set($event)"
                  placeholder="https://zoom.us/j/1234567890"
                  class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-xs font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <!-- Scheduled Date/Time -->
              <div>
                <label class="block font-semibold mb-1 text-on-surface-variant">Scheduled Date &amp; Time (Optional)</label>
                <input
                  type="datetime-local"
                  [ngModel]="formScheduledAtLocal()"
                  (ngModelChange)="formScheduledAtLocal.set($event)"
                  class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <!-- Meeting ID & Passcode -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold mb-1 text-on-surface-variant">Meeting ID (Optional)</label>
                  <input
                    type="text"
                    [ngModel]="formMeetingId()"
                    (ngModelChange)="formMeetingId.set($event)"
                    placeholder="e.g. 123 456 7890"
                    class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-xs font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label class="block font-semibold mb-1 text-on-surface-variant">Passcode (Optional)</label>
                  <input
                    type="text"
                    [ngModel]="formPasscode()"
                    (ngModelChange)="formPasscode.set($event)"
                    placeholder="e.g. lemon2026"
                    class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-xs font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>

              <!-- Description -->
              <div>
                <label class="block font-semibold mb-1 text-on-surface-variant">Session Notes / Description (Optional)</label>
                <textarea
                  rows="2"
                  [ngModel]="formDescription()"
                  (ngModelChange)="formDescription.set($event)"
                  placeholder="Optional instructions, prep materials needed before joining..."
                  class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-xs focus:ring-1 focus:ring-primary focus:outline-none resize-none"
                ></textarea>
              </div>

              <!-- Active Toggle -->
              <label class="flex items-center gap-2 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  [checked]="formIsActive()"
                  (change)="formIsActive.set($any($event.target).checked)"
                  class="rounded border-outline-variant text-primary focus:ring-primary h-4 w-4"
                />
                <span class="font-semibold text-xs text-on-surface">Active (visible to enrolled students)</span>
              </label>
            </div>

            <div class="flex justify-end gap-2 pt-3 border-t border-outline-variant/20">
              <button
                type="button"
                (click)="closeFormModal()"
                class="px-4 py-2 rounded-lg bg-surface-container text-on-surface font-semibold hover:bg-surface-dim cursor-pointer text-xs">
                Cancel
              </button>
              <button
                type="button"
                (click)="saveLiveLink()"
                [disabled]="isSaving()"
                class="px-5 py-2 bg-primary text-on-primary font-bold rounded-lg hover:opacity-90 cursor-pointer text-xs shadow-sm disabled:opacity-50 flex items-center gap-1.5">
                @if (isSaving()) {
                  <span class="material-symbols-outlined text-sm animate-spin">progress_activity</span>
                  <span>Saving...</span>
                } @else {
                  <span class="material-symbols-outlined text-sm">save</span>
                  <span>{{ editingLinkId() ? 'Save Changes' : 'Create Live Link' }}</span>
                }
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Delete Confirmation Modal -->
      @if (confirmDeleteTarget()) {
        <div class="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div class="bg-surface-container-lowest rounded-2xl p-6 max-w-md w-full border border-outline-variant/30 shadow-2xl space-y-4">
            <div class="flex items-start gap-3">
              <div class="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined">delete_forever</span>
              </div>
              <div>
                <h3 class="font-bold text-sm text-on-surface">Delete Live Link?</h3>
                <p class="text-xs text-on-surface-variant mt-1">
                  Are you sure you want to delete <strong>"{{ confirmDeleteTarget()?.title }}"</strong>? Enrolled students will no longer see this link.
                </p>
              </div>
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button
                type="button"
                (click)="confirmDeleteTarget.set(null)"
                [disabled]="isDeleting()"
                class="px-4 py-2 bg-surface-container text-on-surface font-semibold rounded-lg text-xs cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                (click)="executeDelete()"
                [disabled]="isDeleting()"
                class="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs cursor-pointer disabled:opacity-50">
                {{ isDeleting() ? 'Deleting...' : 'Delete Live Link' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class LiveLinksManagerComponent implements OnInit {
  @Input() preselectedCourseId?: string;

  public liveLinkService = inject(LiveLinkService);
  private courseService = inject(CourseService);
  public authService = inject(AuthService);
  private route = inject(ActivatedRoute);

  platforms = LIVE_LINK_PLATFORMS;

  courses = signal<Course[]>([]);
  liveLinks = signal<LiveLink[]>([]);
  loading = signal<boolean>(true);
  successMessage = signal<string>('');
  errorMessage = signal<string>('');
  copiedKey = signal<string>('');

  // Filters & Pagination
  filterCourseId = signal<string>('');
  filterIsActive = signal<string>('all');
  filterUpcoming = signal<boolean>(false);
  searchQuery = signal<string>('');
  currentPage = signal<number>(1);
  pagination = signal<{ page: number; limit: number; total: number; totalPages: number }>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1
  });

  // Modal Form state
  isFormModalOpen = signal<boolean>(false);
  editingLinkId = signal<string | null>(null);
  formCourseId = signal<string>('');
  formTitle = signal<string>('');
  formDescription = signal<string>('');
  formPlatform = signal<LiveLinkPlatform>('ZOOM');
  formMeetingUrl = signal<string>('');
  formMeetingId = signal<string>('');
  formPasscode = signal<string>('');
  formScheduledAtLocal = signal<string>('');
  formDurationMinutes = signal<number | null>(60);
  formIsActive = signal<boolean>(true);
  formError = signal<string>('');
  isSaving = signal<boolean>(false);

  // Toggle & Delete states
  togglingId = signal<string | null>(null);
  confirmDeleteTarget = signal<LiveLink | null>(null);
  isDeleting = signal<boolean>(false);

  private searchTimer: any;

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const cid = params['courseId'] || this.preselectedCourseId || '';
      if (cid) {
        this.filterCourseId.set(cid);
      }
      this.fetchLiveLinks();
    });
    this.loadCourses();
  }

  loadCourses(): void {
    this.courseService.getCourses({ limit: 100 }).subscribe({
      next: list => {
        this.courses.set(list || []);
        if (!this.formCourseId() && list.length > 0) {
          this.formCourseId.set(this.filterCourseId() || list[0].id);
        }
      },
      error: () => this.courses.set([])
    });
  }

  fetchLiveLinks(): void {
    this.loading.set(true);
    this.liveLinkService
      .getLiveLinks({
        courseId: this.filterCourseId() || undefined,
        isActive: this.filterIsActive(),
        upcoming: this.filterUpcoming() ? 'true' : undefined,
        search: this.searchQuery() || undefined,
        page: this.currentPage(),
        limit: 20
      })
      .subscribe({
        next: res => {
          this.liveLinks.set(res.liveLinks || []);
          this.pagination.set(res.pagination);
          this.loading.set(false);
        },
        error: err => {
          this.loading.set(false);
          this.errorMessage.set(err?.error?.message || 'Unable to load live links.');
        }
      });
  }

  onFilterCourseChange(courseId: string): void {
    this.filterCourseId.set(courseId);
    this.currentPage.set(1);
    this.fetchLiveLinks();
  }

  onFilterActiveChange(val: string): void {
    this.filterIsActive.set(val);
    this.currentPage.set(1);
    this.fetchLiveLinks();
  }

  onFilterUpcomingChange(checked: boolean): void {
    this.filterUpcoming.set(checked);
    this.currentPage.set(1);
    this.fetchLiveLinks();
  }

  onSearchChange(q: string): void {
    this.searchQuery.set(q);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.currentPage.set(1);
      this.fetchLiveLinks();
    }, 300);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.pagination().totalPages) return;
    this.currentPage.set(page);
    this.fetchLiveLinks();
  }

  getCourseTitle(courseId: string): string {
    return this.courses().find(c => c.id === courseId)?.title || 'Workshop Course';
  }

  openCreateModal(): void {
    this.editingLinkId.set(null);
    this.formError.set('');
    this.formCourseId.set(this.filterCourseId() || this.courses()[0]?.id || '');
    this.formTitle.set('');
    this.formDescription.set('');
    this.formPlatform.set('ZOOM');
    this.formMeetingUrl.set('');
    this.formMeetingId.set('');
    this.formPasscode.set('');
    this.formScheduledAtLocal.set('');
    this.formDurationMinutes.set(60);
    this.formIsActive.set(true);
    this.isFormModalOpen.set(true);
  }

  openEditModal(link: LiveLink): void {
    this.editingLinkId.set(link.id);
    this.formError.set('');
    this.formCourseId.set(link.courseId || this.courses()[0]?.id || '');
    this.formTitle.set(link.title || '');
    this.formDescription.set(link.description || '');
    this.formPlatform.set(link.platform || 'ZOOM');
    this.formMeetingUrl.set(link.meetingUrl || link.liveUrl || '');
    this.formMeetingId.set(link.meetingId || '');
    this.formPasscode.set(link.passcode || '');
    this.formScheduledAtLocal.set(this.isoToLocalInput(link.scheduledAt));
    this.formDurationMinutes.set(link.durationMinutes ?? 60);
    this.formIsActive.set(link.isActive !== false);
    this.isFormModalOpen.set(true);
  }

  closeFormModal(): void {
    this.isFormModalOpen.set(false);
    this.editingLinkId.set(null);
    this.formError.set('');
  }

  saveLiveLink(): void {
    this.formError.set('');
    if (!this.formCourseId()) {
      this.formError.set('Please select a course.');
      return;
    }
    if (!this.formTitle().trim()) {
      this.formError.set('Session title is required.');
      return;
    }
    if (!this.liveLinkService.isValidHttpUrl(this.formMeetingUrl())) {
      this.formError.set('Please enter a valid Meeting URL starting with http:// or https://.');
      return;
    }

    const scheduledIso = this.formScheduledAtLocal().trim()
      ? new Date(this.formScheduledAtLocal().trim()).toISOString()
      : null;

    this.isSaving.set(true);
    const editId = this.editingLinkId();

    if (editId) {
      const payload: UpdateLiveLinkPayload = {
        courseId: this.formCourseId(),
        title: this.formTitle().trim(),
        description: this.formDescription().trim() || null,
        meetingUrl: this.formMeetingUrl().trim(),
        platform: this.formPlatform(),
        meetingId: this.formMeetingId().trim() || null,
        passcode: this.formPasscode().trim() || null,
        scheduledAt: scheduledIso,
        durationMinutes: this.formDurationMinutes() ? Number(this.formDurationMinutes()) : null,
        isActive: this.formIsActive()
      };
      this.liveLinkService.updateLiveLink(editId, payload).subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeFormModal();
          this.successMessage.set('Live class link updated successfully.');
          this.fetchLiveLinks();
          setTimeout(() => this.successMessage.set(''), 3500);
        },
        error: err => {
          this.isSaving.set(false);
          this.formError.set(err?.error?.message || 'Failed to update live link.');
        }
      });
    } else {
      const payload: CreateLiveLinkPayload = {
        courseId: this.formCourseId(),
        title: this.formTitle().trim(),
        description: this.formDescription().trim() || null,
        meetingUrl: this.formMeetingUrl().trim(),
        platform: this.formPlatform(),
        meetingId: this.formMeetingId().trim() || null,
        passcode: this.formPasscode().trim() || null,
        scheduledAt: scheduledIso,
        durationMinutes: this.formDurationMinutes() ? Number(this.formDurationMinutes()) : null,
        isActive: this.formIsActive()
      };
      this.liveLinkService.createLiveLink(payload).subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeFormModal();
          this.successMessage.set('Live class link created successfully.');
          this.fetchLiveLinks();
          setTimeout(() => this.successMessage.set(''), 3500);
        },
        error: err => {
          this.isSaving.set(false);
          this.formError.set(err?.error?.message || 'Failed to create live link.');
        }
      });
    }
  }

  toggleActiveStatus(link: LiveLink): void {
    this.togglingId.set(link.id);
    this.liveLinkService.toggleLiveLink(link.id).subscribe({
      next: updated => {
        this.togglingId.set(null);
        this.liveLinks.update(list =>
          list.map(item => (item.id === link.id ? { ...item, isActive: updated.isActive } : item))
        );
        this.successMessage.set(`Live link "${link.title}" ${updated.isActive ? 'activated' : 'deactivated'}.`);
        setTimeout(() => this.successMessage.set(''), 3000);
      },
      error: err => {
        this.togglingId.set(null);
        this.errorMessage.set(err?.error?.message || 'Failed to toggle live link status.');
      }
    });
  }

  executeDelete(): void {
    const target = this.confirmDeleteTarget();
    if (!target) return;
    this.isDeleting.set(true);
    this.liveLinkService.deleteLiveLink(target.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.confirmDeleteTarget.set(null);
        this.liveLinks.update(list => list.filter(l => l.id !== target.id));
        this.successMessage.set(`Deleted live link "${target.title}".`);
        setTimeout(() => this.successMessage.set(''), 3000);
      },
      error: err => {
        this.isDeleting.set(false);
        this.confirmDeleteTarget.set(null);
        this.errorMessage.set(err?.error?.message || 'Failed to delete live link.');
      }
    });
  }

  copyText(value: string, key: string): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard && value) {
      navigator.clipboard.writeText(value).then(() => {
        this.copiedKey.set(key);
        setTimeout(() => this.copiedKey.set(''), 2000);
      }).catch(() => {});
    }
  }

  private isoToLocalInput(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}
