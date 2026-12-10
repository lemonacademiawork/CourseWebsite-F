import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { EnrollmentService } from '../../../core/services/enrollment.service';
import { CourseService } from '../../../core/services/course.service';
import { StudentService } from '../../../core/services/student.service';
import { ClassProgressService } from '../../../core/services/class-progress.service';
import { LiveLinkService } from '../../../core/services/live-link.service';
import { Course } from '../../../core/models/course.model';
import { Enrollment } from '../../../core/models/enrollment.model';
import { LiveLink } from '../../../core/models/live-link.model';

@Component({
  selector: 'app-my-courses',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <main class="flex-grow w-full max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-12 text-xs min-h-screen">
      <div class="space-y-8">
        <!-- Upcoming Live Classes Section (GET /api/v1/live-links/my) -->
        <section class="bg-surface-container-lowest rounded-2xl border border-outline-variant/35 shadow-sm p-5 md:p-6 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20 pb-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-rose-600 text-lg">sensors</span>
                <h2 class="text-base md:text-lg font-bold text-on-surface">Upcoming Live Classes</h2>
              </div>
              <p class="text-[11px] text-on-surface-variant mt-0.5">Active workshop links for your enrolled courses.</p>
            </div>

            <div class="flex items-center gap-1.5 bg-surface-container-low p-1 rounded-xl border border-outline-variant/30 self-start sm:self-auto">
              <button
                type="button"
                (click)="toggleUpcomingFilter(true)"
                class="px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer"
                [class]="upcomingOnly() ? 'bg-primary text-on-primary shadow-2xs' : 'text-on-surface-variant hover:text-on-surface'">
                Upcoming
              </button>
              <button
                type="button"
                (click)="toggleUpcomingFilter(false)"
                class="px-3 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer"
                [class]="!upcomingOnly() ? 'bg-primary text-on-primary shadow-2xs' : 'text-on-surface-variant hover:text-on-surface'">
                All Live Links
              </button>
            </div>
          </div>

          @if (liveLinksLoading()) {
            <div class="py-6 flex items-center justify-center gap-2 text-on-surface-variant text-xs">
              <span class="material-symbols-outlined text-primary animate-spin text-base">progress_activity</span>
              <span>Checking your live class schedule...</span>
            </div>
          } @else if (myLiveLinks().length === 0) {
            <div class="py-6 text-center bg-surface-container-low/60 rounded-xl border border-outline-variant/20 text-on-surface-variant text-xs space-y-1">
              <span class="material-symbols-outlined text-2xl text-outline">event_available</span>
              <p class="font-semibold text-on-surface">
                {{ upcomingOnly() ? 'No upcoming live workshops scheduled right now.' : 'No active live class links available for your enrolled courses.' }}
              </p>
              @if (upcomingOnly()) {
                <button (click)="toggleUpcomingFilter(false)" class="text-primary font-bold hover:underline cursor-pointer">
                  View all active live links
                </button>
              }
            </div>
          } @else {
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              @for (link of myLiveLinks(); track link.id) {
                <div class="p-4 bg-surface-container-low border border-outline-variant/30 rounded-xl flex flex-col justify-between gap-3 hover:border-primary/40 transition-colors">
                  <div class="space-y-2">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span
                        class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border"
                        [class]="liveLinkService.getPlatformBadgeClass(link.platform)">
                        <span class="material-symbols-outlined text-xs">{{ liveLinkService.getPlatformIcon(link.platform) }}</span>
                        <span>{{ liveLinkService.formatPlatformLabel(link.platform) }}</span>
                      </span>
                      @if (link.durationMinutes) {
                        <span class="text-[10px] font-semibold bg-surface-container-lowest px-2 py-0.5 rounded border border-outline-variant/25 text-on-surface-variant">
                          {{ link.durationMinutes }} min
                        </span>
                      }
                    </div>

                    <div>
                      <h3 class="font-bold text-sm text-on-surface">{{ link.title }}</h3>
                      @if (link.course?.title) {
                        <a [routerLink]="['/my-courses', link.courseId]" class="text-[11px] font-semibold text-primary hover:underline block mt-0.5">
                          {{ link.course?.title }}
                        </a>
                      }
                      @if (link.description) {
                        <p class="text-[11px] text-on-surface-variant mt-1 line-clamp-2">{{ link.description }}</p>
                      }
                    </div>

                    <div class="text-[11px] text-on-surface-variant flex items-center gap-1.5">
                      <span class="material-symbols-outlined text-primary text-sm">schedule</span>
                      <span>{{ link.scheduledAt ? (link.scheduledAt | date:'medium') : 'Active Live Room' }}</span>
                    </div>

                    @if (link.meetingId || link.passcode) {
                      <div class="flex flex-wrap items-center gap-2 pt-1 text-[10px]">
                        @if (link.meetingId) {
                          <button
                            type="button"
                            (click)="copyCredential(link.meetingId!, 'id-' + link.id)"
                            class="px-2 py-0.5 bg-surface-container-lowest rounded border border-outline-variant/30 font-mono text-on-surface hover:border-primary cursor-pointer flex items-center gap-1">
                            <span>ID: {{ link.meetingId }}</span>
                            <span class="material-symbols-outlined text-[11px] text-primary">{{ copiedKey() === 'id-' + link.id ? 'check' : 'content_copy' }}</span>
                          </button>
                        }
                        @if (link.passcode) {
                          <button
                            type="button"
                            (click)="copyCredential(link.passcode!, 'pw-' + link.id)"
                            class="px-2 py-0.5 bg-surface-container-lowest rounded border border-outline-variant/30 font-mono text-on-surface hover:border-primary cursor-pointer flex items-center gap-1">
                            <span>Pass: {{ link.passcode }}</span>
                            <span class="material-symbols-outlined text-[11px] text-primary">{{ copiedKey() === 'pw-' + link.id ? 'check' : 'content_copy' }}</span>
                          </button>
                        }
                      </div>
                    }
                  </div>

                  <a
                    [href]="link.meetingUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors">
                    <span class="material-symbols-outlined text-sm">videocam</span>
                    <span>Join Live Class</span>
                    <span class="material-symbols-outlined text-xs">open_in_new</span>
                  </a>
                </div>
              }
            </div>
          }
        </section>

        <div>
          <h2 class="text-xl font-bold text-on-surface">My Courses</h2>
          <p class="text-xs text-on-surface-variant mt-1">Access your purchased workshops, tutorials, and certificates.</p>
        </div>

        <!-- Loading State -->
        @if (isLoading()) {
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            @for (i of [1,2]; track i) {
              <div class="bg-surface-container-lowest rounded-xl overflow-hidden border border-outline-variant/35 shadow-sm animate-pulse">
                <div class="h-40 bg-surface-container-high"></div>
                <div class="p-4 space-y-3">
                  <div class="h-4 bg-surface-container-high rounded w-3/4"></div>
                  <div class="h-3 bg-surface-container-high rounded w-1/2"></div>
                  <div class="h-2 bg-surface-container-high rounded w-full mt-4"></div>
                </div>
              </div>
            }
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            @for (course of courses(); track course.id) {
              <div class="bg-surface-container-lowest rounded-xl overflow-hidden border border-outline-variant/35 shadow-sm flex flex-col h-full hover:shadow-md transition-all">
                <a [routerLink]="['/my-courses', course.id]" class="block relative h-40 w-full bg-surface-container overflow-hidden group cursor-pointer">
                  <img 
                    [alt]="course.title" 
                    class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                    [src]="course.imageUrl" 
                  />
                  <div class="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                    <span class="bg-primary/20 backdrop-blur-md border border-white/20 px-2.5 py-0.5 rounded-full text-[10px] text-white font-bold uppercase tracking-wider">
                      {{ course.category }}
                    </span>
                    <span
                      class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-xs"
                      [class]="course.courseType === 'LIVE' ? 'bg-rose-600 text-white' : 'bg-white/90 text-slate-800'">
                      {{ course.courseType === 'LIVE' ? 'Live' : 'Recorded' }}
                    </span>
                  </div>
                </a>
                <div class="p-4 flex flex-col flex-grow">
                  <h3 class="text-sm font-bold text-on-surface leading-snug hover:text-primary transition-colors cursor-pointer">
                    <a [routerLink]="['/my-courses', course.id]">{{ course.title }}</a>
                  </h3>
                  <div class="flex items-center justify-between gap-2 mt-1">
                    <p class="text-[10px] text-on-surface-variant">Instructor: {{ course.instructor }}</p>
                    @if (course.startDate || course.endDate) {
                      <span class="text-[9px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                        📅 {{ formatDateRange(course.startDate, course.endDate) }}
                      </span>
                    }
                  </div>
                  
                  <div class="mt-4 space-y-1.5">
                    <div class="flex justify-between text-[10px] text-on-surface-variant">
                      <span>Progress: {{ course.lessonsCompleted || 0 }}/{{ course.totalLessons || 0 }} Lessons</span>
                      <span class="font-bold text-primary">{{ course.progress || 0 }}%</span>
                    </div>
                    <div class="w-full bg-surface-variant h-2 rounded-full overflow-hidden">
                      <div class="bg-primary h-full rounded-full transition-all duration-500" [style.width.%]="course.progress || 0"></div>
                    </div>
                  </div>

                  <div class="mt-4 pt-3 border-t border-outline-variant/20 flex gap-2">
                    <a 
                      [routerLink]="['/my-courses', course.id]"
                      class="flex-1 text-center bg-primary text-on-primary font-semibold text-xs py-2.5 rounded-lg hover:opacity-95 transition-opacity shadow-xs">
                      Resume Course
                    </a>
                  </div>
                </div>
              </div>
            }

            @if (courses().length === 0) {
              <div class="col-span-2 py-12 text-center text-on-surface-variant bg-surface-container-low rounded-xl">
                <p class="mb-4">You are not enrolled in any courses yet.</p>
                <a routerLink="/courses" class="bg-primary text-on-primary px-6 py-2.5 rounded-lg font-semibold shadow-sm hover:opacity-90 transition-opacity inline-block">
                  Explore Courses
                </a>
              </div>
            }
          </div>
        }
      </div>
    </main>
  `
})
export class MyCoursesComponent implements OnInit, OnDestroy {
  private enrollmentService = inject(EnrollmentService);
  private courseService = inject(CourseService);
  private studentService = inject(StudentService);
  private classProgressService = inject(ClassProgressService);
  public liveLinkService = inject(LiveLinkService);

  courses = signal<Course[]>([]);
  isLoading = signal<boolean>(true);

  myLiveLinks = signal<LiveLink[]>([]);
  liveLinksLoading = signal<boolean>(true);
  upcomingOnly = signal<boolean>(true);
  copiedKey = signal<string>('');

  private syncListener = () => this.loadEnrolledCourses();

  ngOnInit(): void {
    this.loadEnrolledCourses();
    this.loadMyLiveLinks();
    if (typeof window !== 'undefined') {
      window.addEventListener('class_completion_updated', this.syncListener);
    }
  }

  loadMyLiveLinks(): void {
    this.liveLinksLoading.set(true);
    this.liveLinkService
      .getMyLiveLinks({
        upcoming: this.upcomingOnly() ? 'true' : undefined,
        limit: 20
      })
      .subscribe({
        next: res => {
          this.myLiveLinks.set(res.liveLinks || []);
          this.liveLinksLoading.set(false);
        },
        error: () => {
          this.myLiveLinks.set([]);
          this.liveLinksLoading.set(false);
        }
      });
  }

  toggleUpcomingFilter(upcoming: boolean): void {
    this.upcomingOnly.set(upcoming);
    this.loadMyLiveLinks();
  }

  copyCredential(val: string, key: string): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard && val) {
      navigator.clipboard.writeText(val).then(() => {
        this.copiedKey.set(key);
        setTimeout(() => this.copiedKey.set(''), 2000);
      }).catch(() => {});
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('class_completion_updated', this.syncListener);
    }
  }

  loadEnrolledCourses(): void {
    this.isLoading.set(true);
    this.enrollmentService.getEnrollments().subscribe({
      next: (enrollments: Enrollment[]) => {
        const mappedCourses: Course[] = enrollments
          .filter(e => e.course || e.courseId)
          .map(e => {
            const c = e.course;
            if (c) {
              const category = typeof c.category === 'string' ? c.category : c.category?.name || 'General Craft';
              const instructor = typeof c.trainer === 'string' ? c.trainer : c.trainer?.name || 'Instructor';
              const totalLessons = (c as any).totalLessons || ((c as any).modules ? (c as any).modules.length : 0);
              const authCompleted = this.classProgressService.getCompletedClassIds(c.id).length;
              const backendCompleted = (c as any).lessonsCompleted || 0;
              const completed = Math.max(backendCompleted, authCompleted);
              const progress = this.classProgressService.calculateProgress(totalLessons, completed);

              return {
                id: c.id,
                title: c.title || 'Untitled Course',
                slug: c.slug || '',
                category,
                instructor,
                description: c.description || '',
                imageUrl: c.thumbnailUrl || 'https://images.unsplash.com/photo-1584992236310-6edddc08acff',
                thumbnailUrl: c.thumbnailUrl || '',
                price: c.price || 0,
                discountedPrice: c.discountedPrice || 0,
                startDate: c.startDate || c.start_date || null,
                endDate: c.endDate || c.end_date || null,
                courseType: ((c as any).courseType || 'RECORDED').toUpperCase() === 'LIVE' ? 'LIVE' : 'RECORDED',
                totalLessons,
                lessonsCompleted: completed,
                progress
              } as Course;
            }
            return { id: e.courseId, title: 'Loading...', category: '', instructor: '', description: '', imageUrl: '', price: 0 } as Course;
          });
        this.courses.set(mappedCourses);
        this.isLoading.set(false);

        // Fetch student progress to update dynamic percentages
        this.studentService.getStudentProgress().subscribe({
          next: (progressList) => {
            if (progressList && Array.isArray(progressList)) {
              this.courses.update(list => list.map(c => {
                const total = c.totalLessons || 0;
                const studentServiceDone = progressList.filter(p => p.isCompleted).length;
                const authDone = this.classProgressService.getCompletedClassIds(c.id).length;
                const completed = Math.min(Math.max(studentServiceDone, authDone, c.lessonsCompleted || 0), total);
                const progress = this.classProgressService.calculateProgress(total, completed);
                return {
                  ...c,
                  lessonsCompleted: completed,
                  progress
                };
              }));
            }
          },
          error: () => {}
        });

        // For enrollments that only have courseId (no nested course), fetch course details
        mappedCourses.forEach((course, index) => {
          if (course.title === 'Loading...' && course.id) {
            this.courseService.getCourse(course.id).subscribe(found => {
              if (found) {
                this.courses.update(list => {
                  const copy = [...list];
                  copy[index] = found;
                  return copy;
                });
              }
            });
          }
        });
      },
      error: () => {
        this.courses.set([]);
        this.isLoading.set(false);
      }
    });
  }

  formatDateRange(start?: string | null, end?: string | null): string {
    if (!start && !end) return '';
    if (start && end) {
      const s = new Date(start);
      const e = new Date(end);
      const sStr = s.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
      const eStr = e.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
      const diffDays = Math.max(1, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1);
      return `${sStr} – ${eStr} (${diffDays} Days)`;
    }
    if (end) {
      return `Ends ${new Date(end).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}`;
    }
    return `Starts ${new Date(start!).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}`;
  }
}

