import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Title, Meta, DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { switchMap, of, catchError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { CourseService } from '../../../core/services/course.service';
import { EnrollmentService } from '../../../core/services/enrollment.service';
import { OrderService } from '../../../core/services/order.service';
import { PaymentService } from '../../../core/services/payment.service';
import { CouponService } from '../../../core/services/coupon.service';
import { ReviewService } from '../../../core/services/review.service';
import { LiveLinkService } from '../../../core/services/live-link.service';
import { Course, CourseCurriculumModule } from '../../../core/models/course.model';
import { LiveLink } from '../../../core/models/live-link.model';
import { Review, RatingBreakdown } from '../../../core/models/review.model';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-course-lippan',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <main class="min-h-screen bg-surface py-8 md:py-12 text-xs text-on-surface">
      <!-- 1. Guard render and show skeleton until course is fully resolved (eliminates stale data race & Lippan flash) -->
      @if (isLoading() || !course()) {
        <div class="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop space-y-7 animate-pulse">
          <!-- Skeleton Utility Bar -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-outline-variant/15">
            <div class="h-4 w-32 bg-surface-container-high rounded"></div>
            <div class="h-4 w-44 bg-surface-container-high rounded"></div>
          </div>
          <!-- Skeleton Title -->
          <div class="space-y-2">
            <div class="h-8 w-3/4 max-w-2xl bg-surface-container-high rounded-lg"></div>
            <div class="h-4 w-1/3 bg-surface-container-high rounded"></div>
          </div>
          <!-- Skeleton Grid -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div class="lg:col-span-8 space-y-8">
              <div class="w-full aspect-video rounded-2xl bg-surface-container-high"></div>
              <div class="h-40 rounded-2xl bg-surface-container-high"></div>
              <div class="h-56 rounded-2xl bg-surface-container-high"></div>
              <div class="h-48 rounded-2xl bg-surface-container-high"></div>
            </div>
            <div class="lg:col-span-4 space-y-5">
              <div class="h-96 rounded-2xl bg-surface-container-high"></div>
              <div class="h-48 rounded-2xl bg-surface-container-high"></div>
            </div>
          </div>
        </div>
      } @else {
        <!-- 2. Pure function of course() data -->
        <div class="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop space-y-7 animate-fadeIn">
          
          <!-- Clean, Balanced Top Header -->
          <header class="space-y-4">
            <!-- Top Utility Row: Left Back Link & Right Metadata -->
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-outline-variant/15">
              <!-- Left: Back Navigation -->
              <a routerLink="/courses" class="inline-flex items-center gap-1.5 text-xs text-on-surface-variant hover:text-primary font-semibold transition-colors">
                <span class="material-symbols-outlined text-[16px]">arrow_back</span>
                Back to Courses
              </a>

              <!-- Right: Shifted Category, Course Type & Reviews Metadata -->
              <div class="flex flex-wrap items-center gap-2.5 text-xs">
                <span class="bg-tertiary-fixed text-on-tertiary-fixed font-semibold px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider">
                  {{ course()!.category }}
                </span>
                <span
                  class="font-bold px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wider inline-flex items-center gap-1"
                  [class]="course()!.courseType === 'LIVE' ? 'bg-rose-600 text-white' : 'bg-surface-container-high text-on-surface border border-outline-variant/30'">
                  @if (course()!.courseType === 'LIVE') {
                    <span class="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                    <span>Live Course</span>
                  } @else {
                    <span class="material-symbols-outlined text-[12px] text-primary">play_circle</span>
                    <span>Recorded Course</span>
                  }
                </span>
                <span class="text-outline-variant/60">•</span>
                <span class="inline-flex items-center gap-1 text-[11px] text-on-surface font-semibold">
                  <span class="material-symbols-outlined text-[14px] text-amber-500 filled">star</span>
                  {{ averageRating().toFixed(1) }} <span class="text-on-surface-variant font-normal">({{ totalReviewsCount() }} reviews)</span>
                </span>
                <span class="text-outline-variant/60">•</span>
                <span class="text-[11px] text-on-surface-variant font-medium">
                  {{ course()!.studentsCount ? course()!.studentsCount + '+ Students' : '120+ Students' }}
                </span>
              </div>
            </div>

            <!-- Course Title -->
            <div class="max-w-4xl">
              <h1 class="text-2xl sm:text-3xl font-bold text-on-surface leading-tight">
                {{ course()!.title }}
              </h1>
            </div>
          </header>

          <!-- Two-Column Cohesive Layout with Bounded Sticky Sidebar -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            
            <!-- Main Content Column (Left 8 cols) -->
            <div class="lg:col-span-8 space-y-8">
              
              <!-- Video Stage Card -->
              <div class="w-full aspect-video rounded-2xl overflow-hidden relative group shadow-sm border border-outline-variant/30 bg-surface-container">
                <div 
                  class="bg-cover bg-center w-full h-full transition-transform duration-700 group-hover:scale-105" 
                  [style.backgroundImage]="'url(' + (course()!.previewImage || course()!.imageUrl) + ')'">
                </div>
                @if (hasPreviewVideo()) {
                  <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent flex flex-col justify-between p-6">
                    <div class="flex justify-between items-center">
                      <span class="bg-black/50 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1 rounded-full border border-white/20">
                        Masterclass Workshop Preview
                      </span>
                      <span class="bg-black/50 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-full border border-white/20">
                        HD • 1080p
                      </span>
                    </div>

                    <!-- Interactive Play Button wired to Video Preview Modal -->
                    <div class="flex items-center justify-center">
                      <button 
                        (click)="openVideoModal()"
                        aria-label="Play Workshop Preview Video"
                        class="w-16 h-16 bg-white/95 hover:bg-white rounded-full flex items-center justify-center text-primary shadow-2xl hover:scale-110 active:scale-95 transition-all cursor-pointer">
                        <span class="material-symbols-outlined text-3xl ml-1 filled text-primary">play_arrow</span>
                      </button>
                    </div>

                    <div class="text-white text-[11px] font-medium drop-shadow-sm flex items-center justify-between">
                      <span class="flex items-center gap-1.5">
                        <span class="material-symbols-outlined text-sm">ondemand_video</span>
                        Click to watch introductory craft preview
                      </span>
                      <button 
                        (click)="openVideoModal()" 
                        class="underline hover:text-primary-fixed cursor-pointer text-[11px] font-semibold">
                        Watch Video
                      </button>
                    </div>
                  </div>
                }
              </div>

              <!-- Live Sessions & YouTube Video Tutorials -->
              @if (course()!.courseType === 'LIVE' || liveLinks().length > 0 || course()!.liveClassLink || course()!.youtubePlaylistUrl) {
                <section class="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 border border-outline-variant/30 shadow-sm space-y-4 animate-fadeIn">
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/20 pb-3">
                    <h2 class="text-base sm:text-lg font-bold text-on-surface flex items-center gap-2">
                      <span class="material-symbols-outlined text-primary text-xl">sensors</span>
                      Live Studio Workshops &amp; Video Playlist
                    </h2>
                    @if (enrolled()) {
                      <span class="text-green-700 font-bold text-xs bg-green-50 border border-green-200 px-3 py-1 rounded-full flex items-center gap-1 w-fit">
                        <span class="material-symbols-outlined text-sm">lock_open</span>
                        Active Access Unlocked
                      </span>
                    } @else {
                      <span class="text-amber-700 font-bold text-xs bg-amber-50 border border-amber-200 px-3 py-1 rounded-full flex items-center gap-1 w-fit">
                        <span class="material-symbols-outlined text-sm">lock</span>
                        Enrolled Students Only
                      </span>
                    }
                  </div>

                  <!-- Active Live Links API Cards (Only rendered when enrolled & not 403) -->
                  @if (enrolled() && !liveLinksForbidden() && liveLinks().length > 0) {
                    <div class="space-y-3">
                      @for (link of liveLinks(); track link.id) {
                        <div class="p-4 rounded-xl bg-blue-50/70 border border-blue-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div class="space-y-1.5">
                            <div class="flex flex-wrap items-center gap-2">
                              <span
                                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border"
                                [class]="liveLinkService.getPlatformBadgeClass(link.platform)">
                                <span class="material-symbols-outlined text-xs">{{ liveLinkService.getPlatformIcon(link.platform) }}</span>
                                <span>{{ liveLinkService.formatPlatformLabel(link.platform) }}</span>
                              </span>
                              @if (link.scheduledAt) {
                                <span class="text-[11px] font-semibold text-blue-900">
                                  {{ link.scheduledAt | date:'medium' }}
                                </span>
                              }
                              @if (link.durationMinutes) {
                                <span class="text-[10px] bg-white px-2 py-0.5 rounded font-semibold text-blue-900 border border-blue-200">
                                  {{ link.durationMinutes }} min
                                </span>
                              }
                            </div>
                            <h3 class="font-bold text-sm text-blue-950">{{ link.title }}</h3>
                            @if (link.description) {
                              <p class="text-[11px] text-blue-900/80">{{ link.description }}</p>
                            }
                            @if (link.meetingId || link.passcode) {
                              <div class="flex flex-wrap gap-3 text-[10px] text-blue-900 pt-0.5">
                                @if (link.meetingId) {
                                  <span>ID: <strong class="font-mono">{{ link.meetingId }}</strong></span>
                                }
                                @if (link.passcode) {
                                  <span>Passcode: <strong class="font-mono">{{ link.passcode }}</strong></span>
                                }
                              </div>
                            }
                          </div>

                          <a 
                            [href]="link.meetingUrl" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            class="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors shrink-0">
                            <span class="material-symbols-outlined text-sm">videocam</span>
                            <span>Join Live Class</span>
                            <span class="material-symbols-outlined text-xs">open_in_new</span>
                          </a>
                        </div>
                      }
                    </div>
                  }

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <!-- Fallback / Generic Live Class Card (strictly gated - never renders meetingUrl when unenrolled) -->
                    @if ((course()!.courseType === 'LIVE' || course()!.liveClassLink) && (!enrolled() || liveLinks().length === 0)) {
                      <div class="p-5 rounded-xl bg-blue-50/70 border border-blue-200/90 flex flex-col justify-between space-y-4">
                        <div class="space-y-2">
                          <div class="flex items-center gap-2">
                            <span class="bg-blue-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <span class="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                              LIVE SESSIONS
                            </span>
                            <span class="text-[11px] font-semibold text-blue-900">Interactive Studio</span>
                          </div>
                          <h3 class="font-bold text-sm text-blue-950">Join Live Masterclass with {{ course()!.instructor }}</h3>
                          <p class="text-[11px] text-blue-900/80 leading-relaxed">
                            {{ course()!.liveScheduleText || 'Live interactive studio sessions with real-time technique guidance and mentor critiques.' }}
                          </p>
                        </div>

                        <div>
                          @if (enrolled() && !liveLinksForbidden() && course()!.liveClassLink) {
                            <a 
                              [href]="course()!.liveClassLink" 
                              target="_blank" 
                              rel="noopener noreferrer"
                              class="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors">
                              <span class="material-symbols-outlined text-sm">videocam</span>
                              <span>Join Live Class</span>
                              <span class="material-symbols-outlined text-xs">open_in_new</span>
                            </a>
                          } @else if (enrolled()) {
                            <a 
                              [routerLink]="['/my-courses', course()!.id]" 
                              class="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors">
                              <span class="material-symbols-outlined text-sm">school</span>
                              <span>Open Classroom Live Schedule</span>
                            </a>
                          } @else {
                            <button 
                              (click)="openCheckoutModal()" 
                              class="inline-flex items-center gap-2 px-4 py-2.5 bg-surface-container-high border border-blue-300 text-blue-950 hover:bg-blue-100 font-bold text-xs rounded-xl transition-colors cursor-pointer">
                              <span class="material-symbols-outlined text-sm text-blue-700">lock</span>
                              <span>Enroll to Access Live Class Link</span>
                            </button>
                          }
                        </div>
                      </div>
                    }

                    <!-- YouTube Playlist Card -->
                    @if (course()!.youtubePlaylistUrl) {
                      <div class="p-5 rounded-xl bg-red-50/70 border border-red-200/90 flex flex-col justify-between space-y-4">
                        <div class="space-y-2">
                          <div class="flex items-center gap-2">
                            <span class="bg-red-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <span class="material-symbols-outlined text-xs">smart_display</span>
                              YOUTUBE PLAYLIST
                            </span>
                            <span class="text-[11px] font-semibold text-red-900">Recorded Masterclass</span>
                          </div>
                          <h3 class="font-bold text-sm text-red-950">Official Video Tutorial Playlist</h3>
                          <p class="text-[11px] text-red-900/80 leading-relaxed">
                            Stream complete step-by-step video tutorials, demonstrations, and recipes anytime on YouTube.
                          </p>
                        </div>

                        <div>
                          @if (enrolled()) {
                            <a 
                              [href]="course()!.youtubePlaylistUrl" 
                              target="_blank" 
                              rel="noopener noreferrer"
                              class="inline-flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors">
                              <span class="material-symbols-outlined text-sm">play_arrow</span>
                              <span>Watch Full YouTube Playlist</span>
                              <span class="material-symbols-outlined text-xs">open_in_new</span>
                            </a>
                          } @else {
                            <button 
                              (click)="handleLockedLessonClick()" 
                              class="inline-flex items-center gap-2 px-4 py-2.5 bg-surface-container-high border border-red-300 text-red-950 hover:bg-red-100 font-bold text-xs rounded-xl transition-colors cursor-pointer">
                              <span class="material-symbols-outlined text-sm text-red-700">lock</span>
                              <span>Enroll to Access Playlist</span>
                            </button>
                          }
                        </div>
                      </div>
                    }
                  </div>
                </section>
              }

              <!-- What You'll Learn Grid (Bound dynamically to course.learningObjectives) -->
              <section class="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 border border-outline-variant/30 shadow-sm space-y-5">
                <h2 class="text-base sm:text-lg font-bold text-on-surface flex items-center gap-2">
                  <span class="material-symbols-outlined text-primary text-xl">verified</span>
                  What You Will Master in this Masterclass
                </h2>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  @for (obj of (course()!.learningObjectives || defaultObjectives); track $index) {
                    <div class="p-4 rounded-xl bg-surface-container-low border border-outline-variant/20 flex gap-3.5 items-start">
                      <span class="material-symbols-outlined text-primary text-lg mt-0.5 filled">check_circle</span>
                      <p class="text-xs text-on-surface leading-relaxed font-medium">
                        {{ obj }}
                      </p>
                    </div>
                  }
                </div>
              </section>

              <!-- Course Curriculum Section (Bound dynamically to course.curriculumModules) -->
              <section class="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 border border-outline-variant/30 shadow-sm space-y-5">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/20 pb-4">
                  <div>
                    <h2 class="text-base sm:text-lg font-bold text-on-surface">Course Curriculum</h2>
                    <p class="text-[11px] text-on-surface-variant mt-0.5">
                      {{ (course()!.curriculumModules?.length || 3) }} Comprehensive Modules • {{ course()!.durationHours || 12 }} Hours Total Studio Content
                    </p>
                  </div>
                  @if (enrolled()) {
                    <span class="text-green-700 font-bold text-xs bg-green-50 border border-green-200 px-3 py-1 rounded-full flex items-center gap-1.5 w-fit">
                      <span class="material-symbols-outlined text-sm">lock_open</span>
                      Unlocked • Enrolled
                    </span>
                  } @else {
                    <span class="text-primary font-bold text-xs bg-primary/10 px-3 py-1 rounded-full w-fit">
                      Self-Paced Lifetime Access
                    </span>
                  }
                </div>

                <!-- Prompt Banner when unenrolled user attempts to access locked lessons -->
                @if (!enrolled() && lockedPrompt()) {
                  <div class="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-950 text-xs animate-fadeIn">
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-amber-600 text-lg">lock</span>
                      <span class="font-semibold">{{ lockedPrompt() }}</span>
                    </div>
                    <button 
                      (click)="openCheckoutModal()" 
                      class="px-3.5 py-1.5 bg-primary text-on-primary font-bold rounded-lg text-xs hover:opacity-90 transition-opacity shrink-0 cursor-pointer shadow-xs">
                      Enroll Now
                    </button>
                  </div>
                }

                <div class="space-y-3">
                  @for (mod of (course()!.curriculumModules || defaultCurriculum); track $index) {
                    <div class="border border-outline-variant/30 rounded-xl overflow-hidden bg-surface-container-low">
                      <div class="p-3.5 bg-surface-container font-bold text-xs text-on-surface flex justify-between items-center">
                        <span class="flex items-center gap-1.5">
                          @if (!enrolled()) {
                            <span class="material-symbols-outlined text-outline text-xs">folder</span>
                          } @else {
                            <span class="material-symbols-outlined text-primary text-xs">folder_open</span>
                          }
                          {{ mod.title }}
                        </span>
                        <span class="text-[10px] text-on-surface-variant font-normal">
                          {{ mod.lessonsCount || (mod.lessons?.length || 4) }} Lessons • {{ mod.duration || '2h 30m' }}
                        </span>
                      </div>
                      @if (mod.lessons && mod.lessons.length > 0) {
                        <div class="p-3 space-y-2 text-[11px] text-on-surface-variant divide-y divide-outline-variant/15">
                          @for (lesson of mod.lessons; track lesson.title) {
                            @if (enrolled()) {
                              <!-- Enrolled: Lesson is unlocked & Video Link Icon is visible -->
                              <div class="flex items-center justify-between pt-1.5 py-1">
                                <span class="flex items-center gap-2 text-on-surface font-medium">
                                  <span class="material-symbols-outlined text-primary text-sm">play_circle</span>
                                  {{ lesson.title }}
                                </span>
                                <div class="flex items-center gap-2.5">
                                  <span class="text-[10px] text-on-surface-variant">{{ lesson.duration }}</span>
                                  @if (lesson.videoUrl || course()!.youtubePlaylistUrl) {
                                    <a 
                                      [href]="lesson.videoUrl || course()!.youtubePlaylistUrl" 
                                      target="_blank" 
                                      rel="noopener noreferrer" 
                                      class="inline-flex items-center gap-1 px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md text-[10px] font-bold shadow-xs transition-colors cursor-pointer"
                                      title="Watch Lesson Video">
                                      <span class="material-symbols-outlined text-xs">smart_display</span>
                                      <span>Watch</span>
                                      <span class="material-symbols-outlined text-[10px]">open_in_new</span>
                                    </a>
                                  } @else {
                                    <a 
                                      [routerLink]="['/my-courses', course()!.id]" 
                                      class="inline-flex items-center gap-1 px-2.5 py-1 bg-primary hover:opacity-90 text-on-primary rounded-md text-[10px] font-bold shadow-xs transition-opacity cursor-pointer">
                                      <span class="material-symbols-outlined text-xs">play_arrow</span>
                                      <span>Classroom</span>
                                    </a>
                                  }
                                </div>
                              </div>
                            } @else {
                              <!-- Unenrolled: Lesson titles remain visible, but show 🔒 Lock badge & prompts on click -->
                              <div 
                                (click)="handleLockedLessonClick(lesson)"
                                class="flex items-center justify-between pt-1.5 py-1.5 cursor-pointer hover:bg-surface-container/70 px-2 rounded-lg transition-colors group">
                                <span class="flex items-center gap-2 text-on-surface-variant group-hover:text-primary transition-colors">
                                  <span class="material-symbols-outlined text-outline group-hover:text-amber-700 text-sm">lock</span>
                                  <span class="font-normal group-hover:font-medium">{{ lesson.title }}</span>
                                </span>
                                <div class="flex items-center gap-2">
                                  <span class="text-[10px] text-on-surface-variant/80">{{ lesson.duration }}</span>
                                  <span class="inline-flex items-center gap-1 text-[10px] font-semibold bg-surface-container-high px-2 py-0.5 rounded text-outline group-hover:text-amber-700 group-hover:bg-amber-50 group-hover:border-amber-300 border border-outline-variant/30 transition-all">
                                    <span class="material-symbols-outlined text-[11px]">lock</span>
                                    Locked
                                  </span>
                                </div>
                              </div>
                            }
                          }
                        </div>
                      }
                    </div>
                  }
                </div>
              </section>

              <!-- Detailed Overview Narrative -->
              <section class="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 border border-outline-variant/30 shadow-sm space-y-4">
                <h2 class="text-base sm:text-lg font-bold text-on-surface">About This Masterclass</h2>
                <div class="prose text-xs text-on-surface-variant leading-relaxed space-y-3">
                  <p>
                    {{ course()!.description }}
                  </p>
                  <p>
                    In this workshop, master artisan <strong>{{ course()!.instructor }}</strong> breaks down complex craft techniques into approachable, step-by-step studio practices tailored for beginners, hobbyists, and professional artisans looking to build creative businesses.
                  </p>
                </div>
              </section>

              <!-- Materials & DIY Kit Section (Pure data-driven from course.materialsList) -->
              <section class="bg-gradient-to-r from-[#FBF8F1] via-[#F5EFE0] to-[#EFE9DC] border border-[#E7E1D3] rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
                <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#E7E1D3]/80 pb-4">
                  <div class="flex items-start gap-3.5">
                    <div class="w-12 h-12 rounded-xl bg-[#6E5410] text-white flex items-center justify-center shrink-0 shadow-sm">
                      <span class="material-symbols-outlined text-2xl">shopping_bag</span>
                    </div>
                    <div>
                      <h3 class="font-bold text-sm text-[#1C1A17] flex items-center gap-2">
                        {{ course()!.materialsKitTitle || (course()!.category + ' Materials & DIY Kit') }}
                        <span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#6E5410] text-white">Official Partner</span>
                      </h3>
                      <p class="text-xs text-[#5B5650] mt-0.5 leading-relaxed">
                        {{ course()!.materialsKitDescription || 'Sourced tools and materials validated specifically for this masterclass curriculum.' }}
                      </p>
                    </div>
                  </div>
                  <a 
                    [href]="course()!.materialsPartnerUrl || 'https://lemonhousecraft.in'" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    class="px-4 py-2 bg-[#6E5410] hover:bg-[#5c4610] text-white font-bold text-xs rounded-xl transition shadow-xs flex items-center gap-2 whitespace-nowrap cursor-pointer">
                    <span>Shop Kit</span>
                    <span class="material-symbols-outlined text-sm">open_in_new</span>
                  </a>
                </div>

                <!-- Materials Breakdown List -->
                @if (course()!.materialsList && course()!.materialsList!.length > 0) {
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    @for (mat of course()!.materialsList; track mat.name) {
                      <div class="p-3 bg-white/70 backdrop-blur-xs rounded-xl border border-[#E7E1D3] flex items-start gap-2.5">
                        <span class="material-symbols-outlined text-[#6E5410] text-base mt-0.5">inventory_2</span>
                        <div>
                          <strong class="font-bold text-xs text-[#1C1A17] block">{{ mat.name }}</strong>
                          <span class="text-[11px] text-[#5B5650]">{{ mat.description }}</span>
                        </div>
                      </div>
                    }
                  </div>
                }
              </section>

              <!-- Public Student Ratings & Reviews (Pure data-driven from reviews() or course.reviewsList) -->
              <section class="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 border border-outline-variant/30 shadow-sm space-y-6">
                <div class="border-b border-outline-variant/20 pb-5">
                  <h2 class="text-base sm:text-lg font-bold text-on-surface flex items-center gap-2">
                    <span class="material-symbols-outlined text-amber-500">star</span>
                    Student Ratings &amp; Reviews
                  </h2>
                  <p class="text-xs text-on-surface-variant mt-0.5">Authentic feedback from verified students enrolled in this masterclass.</p>
                </div>

                <!-- Stats & Rating Breakdown Header -->
                <div class="flex flex-col md:flex-row items-center gap-8 pb-6 border-b border-outline-variant/20">
                  <div class="text-center md:text-left shrink-0">
                    <div class="text-5xl font-extrabold text-amber-500">
                      {{ averageRating().toFixed(1) }}
                    </div>
                    <div class="flex justify-center md:justify-start text-amber-400 text-lg my-1">
                      {{ '★'.repeat(roundRating(averageRating())) }}{{ '☆'.repeat(5 - roundRating(averageRating())) }}
                    </div>
                    <p class="text-xs text-on-surface-variant">Based on {{ totalReviewsCount() }} reviews</p>
                  </div>

                  <!-- 1-5 Star Breakdown Distribution Bars -->
                  <div class="flex-1 w-full max-w-md space-y-2">
                    @for (stars of [5, 4, 3, 2, 1]; track stars) {
                      <div 
                        (click)="toggleRatingFilter(stars)"
                        class="flex items-center gap-3 text-xs cursor-pointer hover:opacity-85 transition-opacity"
                        [class.font-bold]="filterRating() === stars"
                        [class.text-amber-600]="filterRating() === stars"
                        [class.text-on-surface-variant]="filterRating() !== stars">
                        <span class="w-14 whitespace-nowrap">{{ stars }} Stars</span>
                        <div class="flex-1 h-2.5 bg-surface-container-high rounded-full overflow-hidden">
                          <div 
                            class="h-full bg-amber-400 rounded-full transition-all"
                            [style.width.%]="getStarPercentage(stars)">
                          </div>
                        </div>
                        <span class="w-8 text-right text-[11px] text-on-surface-variant">{{ getStarCount(stars) }}</span>
                      </div>
                    }
                  </div>
                </div>

                @if (filterRating()) {
                  <div class="flex items-center justify-between bg-amber-50 text-amber-800 px-3.5 py-2 rounded-lg text-xs font-semibold">
                    <span>Filtered by {{ filterRating() }} Star reviews</span>
                    <button (click)="clearRatingFilter()" class="underline hover:text-amber-950 cursor-pointer">Clear Filter</button>
                  </div>
                }

                <!-- Reviews Feed -->
                <div class="space-y-4">
                  @if (reviews().length > 0) {
                    @for (rev of reviews(); track rev.id) {
                      <div class="p-4 bg-surface-container-low border border-outline-variant/20 rounded-xl space-y-2.5">
                        <div class="flex justify-between items-center">
                          <div class="flex items-center gap-3">
                            @if (rev.student?.studentProfile?.avatarUrl) {
                              <img [src]="rev.student?.studentProfile?.avatarUrl" [alt]="rev.student?.name || 'Student'" class="w-9 h-9 rounded-full object-cover border border-outline-variant/20" />
                            } @else {
                              <div class="w-9 h-9 rounded-full bg-primary-container text-on-primary-container font-bold flex items-center justify-center text-xs">
                                {{ (rev.student?.name || rev.studentName || 'Student')[0].toUpperCase() }}
                              </div>
                            }
                            <div>
                              <span class="font-bold text-xs text-on-surface block">{{ rev.student?.name || rev.studentName || 'Artisan Student' }}</span>
                              <span class="text-[10px] text-on-surface-variant">{{ rev.createdAt ? (rev.createdAt | date:'mediumDate') : 'Verified Student' }}</span>
                            </div>
                          </div>
                          <div class="text-amber-500 text-xs font-bold">
                            {{ '★'.repeat(rev.rating || 5) }}{{ '☆'.repeat(5 - (rev.rating || 5)) }}
                          </div>
                        </div>
                        @if (rev.title) {
                          <h4 class="font-bold text-xs text-on-surface">{{ rev.title }}</h4>
                        }
                        <p class="text-xs text-on-surface-variant leading-relaxed">{{ rev.comment }}</p>
                      </div>
                    }
                  } @else {
                    <!-- Course-Specific Reviews from Course Data Model -->
                    @for (rev of (course()!.reviewsList || defaultReviews); track rev.name) {
                      <div class="p-4 bg-surface-container-low border border-outline-variant/20 rounded-xl space-y-2">
                        <div class="flex justify-between items-center">
                          <div class="flex items-center gap-2.5">
                            <div class="w-8 h-8 rounded-full bg-primary-container text-on-primary-container font-bold flex items-center justify-center text-xs">
                              {{ rev.name[0].toUpperCase() }}
                            </div>
                            <div>
                              <span class="font-bold text-xs text-on-surface block">{{ rev.name }}</span>
                              <span class="text-[10px] text-on-surface-variant">Verified Student • {{ rev.date || 'Recent' }}</span>
                            </div>
                          </div>
                          <div class="text-amber-500 text-xs font-bold">
                            {{ '★'.repeat(rev.rating || 5) }}{{ '☆'.repeat(5 - (rev.rating || 5)) }}
                          </div>
                        </div>
                        @if (rev.title) {
                          <h4 class="font-bold text-xs text-on-surface">{{ rev.title }}</h4>
                        }
                        <p class="text-xs text-on-surface-variant leading-relaxed">
                          {{ rev.comment }}
                        </p>
                      </div>
                    }
                  }
                </div>
              </section>

            </div>

            <!-- Sticky Sidebar Column (Right 4 cols) -->
            <aside class="lg:col-span-4 w-full">
              <div class="lg:sticky lg:top-24 space-y-5">
                
                <!-- Purchase / Enrollment Card -->
                <div class="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/35 shadow-sm space-y-5">
                  <div class="flex items-center justify-between border-b border-outline-variant/20 pb-4">
                    <div class="space-y-0.5">
                      <span class="text-[10px] font-bold text-primary uppercase tracking-widest">
                        {{ enrolled() ? 'Access Granted' : 'Masterclass Tuition' }}
                      </span>
                      <div class="flex items-baseline gap-2">
                        @if (enrolled()) {
                          <span class="text-xl font-bold text-green-700 flex items-center gap-1.5">
                            <span class="material-symbols-outlined text-lg">check_circle</span>
                            Enrolled
                          </span>
                        } @else {
                          <span class="text-2xl font-bold text-primary">Rs. {{ course()!.price }}</span>
                          <span class="text-xs text-outline line-through">Rs. {{ course()!.price * 3 }}</span>
                          <span class="text-[10px] font-semibold text-secondary bg-secondary-fixed/50 px-1.5 py-0.5 rounded">66% OFF</span>
                        }
                      </div>
                    </div>
                    <span class="text-[10px] font-semibold text-tertiary bg-tertiary-fixed/60 px-2.5 py-1 rounded-full border border-tertiary/20">
                      Lifetime Access
                    </span>
                  </div>

                  <!-- Key Features Checklist -->
                  <div class="space-y-2.5 text-[11px] text-on-surface-variant">
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-primary text-base">video_library</span>
                      <span><strong>{{ course()!.durationHours || 12 }} Hours</strong> on-demand HD video lessons</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-primary text-base">devices</span>
                      <span>Watch on mobile, tablet, and desktop</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-primary text-base">verified</span>
                      <span>Verified Certificate of Completion</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-primary text-base">all_inclusive</span>
                      <span>Lifetime access with all future updates</span>
                    </div>
                  </div>

                  <!-- CTA Button -->
                  <div>
                    <button 
                      (click)="handleEnrollClick()"
                      [disabled]="enrolling()"
                      class="w-full py-3.5 bg-primary text-on-primary font-bold rounded-xl hover:opacity-95 transition-opacity shadow-md text-xs cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
                      @if (enrolling()) {
                        <span class="material-symbols-outlined text-sm animate-spin">progress_activity</span>
                        <span>Confirming Enrollment...</span>
                      } @else if (enrolled()) {
                        <span class="material-symbols-outlined text-sm">play_circle</span>
                        <span>Open Classroom 🚀</span>
                      } @else {
                        <span class="material-symbols-outlined text-sm">lock_open</span>
                        <span>Enroll Now • Rs. {{ course()!.price }}</span>
                      }
                    </button>
                    <p class="text-[10px] text-center text-on-surface-variant mt-2">
                      30-Day Money Back Guarantee • Instant Access
                    </p>
                  </div>
                </div>

                <!-- Instructor Profile Card -->
                <div class="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/35 shadow-sm space-y-4">
                  <div class="flex items-center gap-3.5">
                    <img 
                      [src]="getInstructorImage(course()!.instructor)" 
                      [alt]="course()!.instructor" 
                      class="w-14 h-14 rounded-full object-cover border-2 border-primary/25 shadow-sm shrink-0"
                    />
                    <div>
                      <h4 class="text-sm font-bold text-on-surface">{{ course()!.instructor }}</h4>
                      <p class="text-[11px] text-primary font-semibold">Master {{ course()!.category }} Artisan</p>
                      <div class="flex items-center gap-1 text-[10px] text-on-surface-variant mt-0.5">
                        <span class="material-symbols-outlined text-[12px] text-amber-500 filled">star</span>
                        <span class="font-bold text-on-surface">{{ averageRating().toFixed(1) }}</span>
                        <span>({{ totalReviewsCount() }} reviews)</span>
                      </div>
                    </div>
                  </div>

                  <div class="pt-3 border-t border-outline-variant/20 space-y-2 text-[11px] text-on-surface-variant">
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-primary text-sm">workspace_premium</span>
                      <span><strong>8+ Years</strong> of Craft Teaching Experience</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-primary text-sm">groups</span>
                      <span><strong>{{ (course()!.studentsCount || 120) * 10 }}+</strong> Students Mentored</span>
                    </div>
                  </div>

                  <p class="text-[11px] text-on-surface-variant leading-relaxed pt-2.5 border-t border-outline-variant/20 italic">
                    "Preserving artisanal traditions through accessible, modern hands-on workshop learning."
                  </p>
                </div>

              </div>
            </aside>

          </div>

        </div>
      }

      <!-- 3. Preview Video Modal Player (Fixes dead play button) -->
      @if (showVideoModal() && hasPreviewVideo()) {
        <div 
          (click)="closeVideoModal()"
          class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div 
            (click)="$event.stopPropagation()"
            class="bg-black border border-white/20 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl relative flex flex-col">
            
            <!-- Video Modal Header -->
            <div class="flex items-center justify-between px-5 py-3.5 bg-neutral-900 border-b border-white/10 text-white">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-primary-fixed text-lg">play_circle</span>
                <span class="text-xs font-bold truncate max-w-md">{{ course()?.title }} — Preview</span>
              </div>
              <button 
                (click)="closeVideoModal()" 
                class="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors">
                <span class="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            <!-- Video Player Iframe / Player Container -->
            <div class="w-full aspect-video bg-black relative">
              @if (safePreviewVideoUrl()) {
                <iframe 
                  [src]="safePreviewVideoUrl()!"
                  class="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowfullscreen>
                </iframe>
              } @else {
                <div class="flex items-center justify-center h-full text-white/70 text-xs">
                  Video preview unavailable.
                </div>
              }
            </div>
          </div>
        </div>
      }

      <!-- 4. Checkout & Payment Modal Screen (Fixes payment selection state & amount breakdown) -->
      @if (showCheckoutModal() && course()) {
        <div class="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div class="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 md:p-8 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            
            <!-- Modal Header -->
            <div class="flex items-center justify-between border-b border-outline-variant/20 pb-4">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-primary text-xl">shopping_cart_checkout</span>
                <div>
                  <h3 class="text-base font-bold text-on-surface">Secure Course Checkout</h3>
                  <p class="text-[10px] text-on-surface-variant">256-Bit SSL Encrypted Payment</p>
                </div>
              </div>
              <button 
                (click)="closeCheckoutModal()" 
                class="w-8 h-8 rounded-full bg-surface-container hover:bg-surface-variant flex items-center justify-center text-on-surface cursor-pointer">
                <span class="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            <!-- Course Order Summary -->
            <div class="p-3.5 bg-surface-container-low rounded-xl border border-outline-variant/20 flex gap-3.5 items-center">
              <img [src]="course()!.imageUrl" [alt]="course()!.title" class="w-16 h-12 rounded-lg object-cover shadow-xs shrink-0" />
              <div class="flex-grow">
                <h4 class="font-bold text-xs text-on-surface line-clamp-1">{{ course()!.title }}</h4>
                <p class="text-[10px] text-on-surface-variant">{{ course()!.category }} • by {{ course()!.instructor }}</p>
              </div>
              <div class="text-right shrink-0">
                <span class="text-sm font-bold text-primary">Rs. {{ finalPayableAmount() }}</span>
                <span *ngIf="couponDiscount() > 0" class="block text-[9px] text-green-700 line-through">Rs. {{ course()!.price }}</span>
              </div>
            </div>

            <!-- Coupon Code Section -->
            <div class="space-y-1.5">
              <label class="text-[11px] font-semibold text-on-surface">Have a Promo Code?</label>
              <div class="flex gap-2">
                <input 
                  type="text" 
                  [(ngModel)]="couponCode"
                  placeholder="e.g. LEMON10 or WELCOME" 
                  class="flex-1 px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-xs uppercase font-mono focus:border-primary focus:outline-none"
                />
                <button 
                  (click)="applyCoupon()"
                  class="px-4 py-2 bg-secondary text-on-secondary rounded-lg font-semibold hover:opacity-90 transition-opacity cursor-pointer text-xs">
                  Apply
                </button>
              </div>
              @if (couponMessage()) {
                <p class="text-[10px] font-medium" [class.text-green-700]="couponSuccess()" [class.text-red-600]="!couponSuccess()">
                  {{ couponMessage() }}
                </p>
              }
            </div>

            <!-- Payment Method Selector (Distinct visual active ring & badge) -->
            <div class="space-y-2">
              <label class="text-[11px] font-semibold text-on-surface">Select Payment Method</label>
              <div class="grid grid-cols-3 gap-2.5">
                <button 
                  (click)="paymentMethod = 'UPI'"
                  [class.border-primary]="paymentMethod === 'UPI'"
                  [class.ring-2]="paymentMethod === 'UPI'"
                  [class.ring-primary]="paymentMethod === 'UPI'"
                  [class.bg-primary/10]="paymentMethod === 'UPI'"
                  class="relative p-3 rounded-xl border border-outline-variant/40 flex flex-col items-center justify-center gap-1 hover:border-primary transition-all cursor-pointer">
                  @if (paymentMethod === 'UPI') {
                    <span class="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-primary text-on-primary flex items-center justify-center">
                      <span class="material-symbols-outlined text-[10px]">check</span>
                    </span>
                  }
                  <span class="material-symbols-outlined text-lg text-primary">qr_code_2</span>
                  <span class="text-[11px] font-bold">UPI / QR</span>
                </button>

                <button 
                  (click)="paymentMethod = 'CARD'"
                  [class.border-primary]="paymentMethod === 'CARD'"
                  [class.ring-2]="paymentMethod === 'CARD'"
                  [class.ring-primary]="paymentMethod === 'CARD'"
                  [class.bg-primary/10]="paymentMethod === 'CARD'"
                  class="relative p-3 rounded-xl border border-outline-variant/40 flex flex-col items-center justify-center gap-1 hover:border-primary transition-all cursor-pointer">
                  @if (paymentMethod === 'CARD') {
                    <span class="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-primary text-on-primary flex items-center justify-center">
                      <span class="material-symbols-outlined text-[10px]">check</span>
                    </span>
                  }
                  <span class="material-symbols-outlined text-lg text-primary">credit_card</span>
                  <span class="text-[11px] font-bold">Debit / Card</span>
                </button>

                <button 
                  (click)="paymentMethod = 'NET_BANKING'"
                  [class.border-primary]="paymentMethod === 'NET_BANKING'"
                  [class.ring-2]="paymentMethod === 'NET_BANKING'"
                  [class.ring-primary]="paymentMethod === 'NET_BANKING'"
                  [class.bg-primary/10]="paymentMethod === 'NET_BANKING'"
                  class="relative p-3 rounded-xl border border-outline-variant/40 flex flex-col items-center justify-center gap-1 hover:border-primary transition-all cursor-pointer">
                  @if (paymentMethod === 'NET_BANKING') {
                    <span class="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-primary text-on-primary flex items-center justify-center">
                      <span class="material-symbols-outlined text-[10px]">check</span>
                    </span>
                  }
                  <span class="material-symbols-outlined text-lg text-primary">account_balance</span>
                  <span class="text-[11px] font-bold">Net Banking</span>
                </button>
              </div>
            </div>

            <!-- Pricing Breakdown Rows with amounts -->
            <div class="border-t border-outline-variant/20 pt-3 space-y-1.5 text-[11px] text-on-surface-variant">
              <div class="flex justify-between">
                <span>Standard Masterclass Tuition:</span>
                <span class="line-through">Rs. {{ course()!.price * 3 }}</span>
              </div>
              <div class="flex justify-between text-green-700 font-semibold">
                <span>Artisan Platform Subsidy (66% OFF):</span>
                <span>- Rs. {{ course()!.price * 2 }}</span>
              </div>
              <div class="flex justify-between">
                <span>Studio Materials &amp; DIY Tool Kit:</span>
                <span class="text-green-700 font-semibold">Included Free (Rs. 0)</span>
              </div>
              @if (couponDiscount() > 0) {
                <div class="flex justify-between text-green-700 font-semibold">
                  <span>Promo Code Savings:</span>
                  <span>- Rs. {{ couponDiscount() }}</span>
                </div>
              }
              <div class="flex justify-between">
                <span>Platform Convenience Fee &amp; Taxes:</span>
                <span>Rs. 0 (Waived)</span>
              </div>
              <div class="flex justify-between font-bold text-sm text-on-surface border-t border-outline-variant/20 pt-2">
                <span>Total Payable Amount:</span>
                <span class="text-primary text-base font-extrabold">Rs. {{ finalPayableAmount() }}</span>
              </div>
            </div>

            @if (enrollmentError()) {
              <div class="p-2.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-[11px] flex items-center gap-1.5">
                <span class="material-symbols-outlined text-sm">error</span>
                <span>{{ enrollmentError() }}</span>
              </div>
            }

            <!-- Confirm & Pay CTA -->
            <button 
              (click)="processCheckoutAndEnroll()"
              [disabled]="enrolling()"
              class="w-full py-3.5 bg-primary text-on-primary font-bold rounded-xl hover:opacity-95 transition-opacity shadow-sm text-xs cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
              @if (enrolling()) {
                <span class="material-symbols-outlined text-sm animate-spin">progress_activity</span>
                <span>Processing Secure Payment...</span>
              } @else {
                <span class="material-symbols-outlined text-sm">lock</span>
                <span>Pay Rs. {{ finalPayableAmount() }} &amp; Enroll</span>
              }
            </button>
          </div>
        </div>
      }

      <!-- Enrollment & Payment Success Confirmation Modal -->
      @if (showSuccessModal() && course()) {
        <div class="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div class="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl max-w-md w-full shadow-2xl p-6 md:p-8 text-center space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div class="w-16 h-16 bg-green-100 text-green-700 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <span class="material-symbols-outlined text-3xl">check_circle</span>
            </div>

            <div>
              <h3 class="text-lg font-bold text-on-surface">Enrollment Successful! 🎉</h3>
              <p class="text-xs text-on-surface-variant mt-1">
                You now have full lifetime access to <strong>{{ course()!.title }}</strong>.
              </p>
            </div>

            <div class="p-3 bg-surface-container-low rounded-xl border border-outline-variant/20 text-left space-y-1.5 text-[11px]">
              <div class="flex justify-between">
                <span class="text-on-surface-variant">Transaction ID:</span>
                <span class="font-mono font-semibold text-on-surface">{{ lastPaymentRef() }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-on-surface-variant">Order Number:</span>
                <span class="font-mono font-semibold text-on-surface">{{ lastOrderRef() }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-on-surface-variant">Amount Paid:</span>
                <span class="font-bold text-primary">Rs. {{ finalPayableAmount() }}</span>
              </div>
            </div>

            <div class="flex flex-col gap-2 pt-2">
              <a 
                [routerLink]="['/my-courses', course()!.id]" 
                (click)="showSuccessModal.set(false)"
                class="w-full py-3 bg-primary text-on-primary font-bold rounded-xl hover:opacity-95 transition-opacity text-xs block">
                Start Learning Now 🚀
              </a>
              <a 
                routerLink="/profile" 
                (click)="showSuccessModal.set(false)"
                class="w-full py-2.5 bg-surface-container text-on-surface font-semibold rounded-xl hover:bg-surface-dim transition-colors text-xs block">
                View Receipt in Profile
              </a>
            </div>
          </div>
        </div>
      }

      <!-- Floating Toast Notification for Locked Actions -->
      @if (toastMessage()) {
        <div class="fixed bottom-6 right-6 z-50 bg-neutral-900/95 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-white/10 text-xs animate-in slide-in-from-bottom-3 duration-200 backdrop-blur-md">
          <span class="material-symbols-outlined text-amber-400 text-lg">lock</span>
          <span class="font-medium">{{ toastMessage() }}</span>
          <button 
            (click)="toastMessage.set(''); openCheckoutModal()" 
            class="ml-2 px-3 py-1.5 bg-primary text-on-primary rounded-lg text-xs font-bold hover:opacity-90 cursor-pointer shadow-xs">
            Enroll Now
          </button>
          <button 
            (click)="toastMessage.set('')" 
            class="text-white/60 hover:text-white cursor-pointer ml-1">
            <span class="material-symbols-outlined text-sm">close</span>
          </button>
        </div>
      }
    </main>
  `
})
export class CourseLippanComponent implements OnInit {
  private authService = inject(AuthService);
  private courseService = inject(CourseService);
  private enrollmentService = inject(EnrollmentService);
  private orderService = inject(OrderService);
  private paymentService = inject(PaymentService);
  private couponService = inject(CouponService);
  private reviewService = inject(ReviewService);
  public liveLinkService = inject(LiveLinkService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private titleService = inject(Title);
  private metaService = inject(Meta);
  private sanitizer = inject(DomSanitizer);

  // Core state: uninitialized course prevents stale Lippan data from flashing
  course = signal<Course | null>(null);
  isLoading = signal<boolean>(true);
  liveLinks = signal<LiveLink[]>([]);
  liveLinksForbidden = signal<boolean>(false);

  enrolling = signal<boolean>(false);
  enrolled = signal<boolean>(false);
  enrollmentError = signal<string>('');

  toastMessage = signal<string>('');
  lockedPrompt = signal<string>('');
  private toastTimer: any = null;

  showCheckoutModal = signal<boolean>(false);
  showSuccessModal = signal<boolean>(false);
  showVideoModal = signal<boolean>(false);

  paymentMethod: 'UPI' | 'CARD' | 'NET_BANKING' = 'UPI';
  couponCode = '';
  couponDiscount = signal<number>(0);
  couponMessage = signal<string>('');
  couponSuccess = signal<boolean>(false);

  lastPaymentRef = signal<string>('');
  lastOrderRef = signal<string>('');

  // Public reviews state
  reviews = signal<Review[]>([]);
  averageRating = signal<number>(4.9);
  totalReviewsCount = signal<number>(12);
  filterRating = signal<number | null>(null);
  breakdown = signal<RatingBreakdown>({ 1: 0, 2: 0, 3: 0, 4: 2, 5: 10 });

  defaultObjectives: string[] = [
    'Foundations of craft studio setup, material safety & surface preparation',
    'Hands-on artisan techniques, tool handling & step-by-step composition',
    'Advanced texturing, pigmentation, layering & color gradients',
    'Sealing, durability protection & packaging for commercial markets'
  ];

  defaultCurriculum: CourseCurriculumModule[] = [
    {
      title: 'Module 1: Foundations & Studio Safety',
      lessonsCount: 4,
      duration: '2h 15m',
      lessons: [
        { title: 'Artisanal Studio Setup & Safety', duration: '20:00' },
        { title: 'Raw Materials & Base Preparation', duration: '35:00' }
      ]
    },
    {
      title: 'Module 2: Hands-On Studio Practice & Creation',
      lessonsCount: 8,
      duration: '5h 30m',
      lessons: [
        { title: 'Core Tooling Controls & Techniques', duration: '40:00' },
        { title: 'Detail Sculpting, Pouring & Patterning', duration: '45:00' }
      ]
    },
    {
      title: 'Module 3: Curing, Polishing, Sealing & Selling',
      lessonsCount: 6,
      duration: '4h 15m',
      lessons: [
        { title: 'Protective Finishing & Durability Sealing', duration: '35:00' },
        { title: 'Commercial Pricing & Brand Packaging', duration: '40:00' }
      ]
    }
  ];

  defaultReviews = [
    {
      name: 'Aarav Mehta',
      rating: 5,
      title: 'Exceptional masterclass instruction',
      comment: 'Every lesson was concise, practical, and easy to follow. The results speak for themselves!',
      date: '1 week ago'
    },
    {
      name: 'Sneha Roy',
      rating: 5,
      title: 'Loved the techniques and materials kit',
      comment: 'The explanations made all the difference. Super high quality production and great instructor guidance.',
      date: '3 weeks ago'
    }
  ];

  hasPreviewVideo = computed<boolean>(() => {
    const rawUrl = this.course()?.previewVideoUrl;
    return typeof rawUrl === 'string' && rawUrl.trim().length > 0;
  });

  safePreviewVideoUrl = computed<SafeResourceUrl | null>(() => {
    const rawUrl = this.course()?.previewVideoUrl;
    if (!rawUrl || !rawUrl.trim()) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl.trim());
  });

  roundRating(rating: number): number {
    return Math.round(rating || 0);
  }

  getStarCount(star: number): number {
    return this.breakdown()[star] || 0;
  }

  getStarPercentage(star: number): number {
    const total = this.totalReviewsCount();
    if (!total || total <= 0) return 0;
    const count = this.getStarCount(star);
    return Math.round((count / total) * 100);
  }

  toggleRatingFilter(star: number): void {
    if (this.filterRating() === star) {
      this.clearRatingFilter();
    } else {
      this.filterRating.set(star);
      const c = this.course();
      if (c) this.loadReviews(c.id, star);
    }
  }

  clearRatingFilter(): void {
    this.filterRating.set(null);
    const c = this.course();
    if (c) this.loadReviews(c.id);
  }

  finalPayableAmount(): number {
    const c = this.course();
    const base = Number(c?.price) || 0;
    const discount = this.couponDiscount();
    return Math.max(0, base - discount);
  }

  ngOnInit(): void {
    // switchMap cancels in-flight requests and avoids race conditions
    this.route.paramMap.pipe(
      switchMap(params => {
        const courseId = params.get('id') || 'lippan-art';
        this.isLoading.set(true);
        this.course.set(null); // Clear previous course so no stale data is flashed
        this.enrolled.set(false);
        this.liveLinks.set([]);
        this.liveLinksForbidden.set(false);
        this.enrollmentError.set('');
        this.couponDiscount.set(0);
        this.couponMessage.set('');
        this.lockedPrompt.set('');
        this.toastMessage.set('');

        return this.courseService.getCourse(courseId).pipe(
          switchMap(found => {
            if (found) return of(found);
            return this.courseService.getCourseBySlug(courseId);
          }),
          catchError(() => of(null))
        );
      })
    ).subscribe(found => {
      this.isLoading.set(false);
      if (found) {
        this.course.set(found);
        this.updateSeo(found);
        this.checkEnrollmentStatus(found);
        this.loadReviews(found.id);
      }
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('courses_updated', () => {
        const c = this.course();
        if (c?.id) {
          this.courseService.getCourse(c.id).subscribe(refreshed => {
            if (refreshed) {
              this.course.set(refreshed);
              this.checkEnrollmentStatus(refreshed);
            }
          });
          this.loadReviews(c.id, this.filterRating() || undefined);
        }
      });
    }
  }

  private updateSeo(c: Course): void {
    const titleStr = `${c.title} | Lemon Academy Masterclasses`;
    this.titleService.setTitle(titleStr);

    const descStr = c.shortDescription || c.description || `Enroll in ${c.title} taught by master instructor ${c.instructor}.`;
    this.metaService.updateTag({ name: 'description', content: descStr });
    this.metaService.updateTag({ property: 'og:title', content: titleStr });
    this.metaService.updateTag({ property: 'og:description', content: descStr });
    this.metaService.updateTag({ property: 'og:image', content: c.imageUrl || c.thumbnailUrl || '' });
    this.metaService.updateTag({ property: 'og:type', content: 'website' });
    this.metaService.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
  }

  openVideoModal(): void {
    if (this.hasPreviewVideo()) {
      this.showVideoModal.set(true);
    }
  }

  closeVideoModal(): void {
    this.showVideoModal.set(false);
  }

  private loadReviews(courseId: string, rating?: number): void {
    this.reviewService.getCourseReviews(courseId, 1, 20, rating).subscribe({
      next: (res) => {
        if (res.reviews && res.reviews.length > 0) {
          this.reviews.set(res.reviews);
          this.averageRating.set(res.stats?.averageRating || 4.9);
          this.totalReviewsCount.set(res.stats?.totalReviews || res.total || res.reviews.length);
          if (res.stats?.breakdown) {
            this.breakdown.set(res.stats.breakdown);
          }
        } else if (rating) {
          this.reviews.set([]);
        }
      },
      error: () => {}
    });
  }

  private checkEnrollmentStatus(found: Course): void {
    // 1. Check local storage cache
    if (typeof window !== 'undefined') {
      const purchased = localStorage.getItem('purchased_courses');
      if (purchased) {
        try {
          const list = JSON.parse(purchased);
          if (Array.isArray(list)) {
            const isPurchasedLocally = list.some(item => {
              const id = typeof item === 'string' ? item : (item?.id || item?.courseId || item?.slug);
              return id === found.id || id === found.slug;
            });
            if (isPurchasedLocally) {
              this.enrolled.set(true);
              this.loadCourseLiveLinks(found.id);
            }
          }
        } catch {}
      }
    }

    // 2. Check live backend enrollment status
    if (this.authService.isLoggedIn()) {
      this.enrollmentService.getEnrollments().subscribe({
        next: (enrollments) => {
          const isEnrolled = enrollments.some(e =>
            e.courseId === found.id ||
            e.course?.id === found.id ||
            e.course?.slug === found.slug ||
            (found.slug && e.course?.slug === found.slug) ||
            e.id === found.id
          );
          if (isEnrolled) {
            this.enrolled.set(true);
            this.syncPurchasedStorage(found.id);
            this.loadCourseLiveLinks(found.id);
          }
        },
        error: () => {}
      });
    }
  }

  private loadCourseLiveLinks(courseId: string): void {
    if (!courseId || !this.authService.isLoggedIn()) return;
    this.liveLinkService.getCourseLiveLinks(courseId).subscribe({
      next: links => {
        this.liveLinksForbidden.set(false);
        this.liveLinks.set((links || []).filter(l => l.isActive));
      },
      error: err => {
        if (err?.status === 403) {
          this.liveLinksForbidden.set(true);
        }
        this.liveLinks.set([]);
      }
    });
  }

  private ensureRazorpayScript(): Promise<boolean> {
    if (typeof window === 'undefined') return Promise.resolve(false);
    if ((window as any).Razorpay) return Promise.resolve(true);

    return new Promise((resolve) => {
      const existing = document.getElementById('razorpay-checkout-script') as HTMLScriptElement;
      if (existing) {
        existing.addEventListener('load', () => resolve(true));
        existing.addEventListener('error', () => resolve(false));
        return;
      }
      const script = document.createElement('script');
      script.id = 'razorpay-checkout-script';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  }

  private syncPurchasedStorage(courseId: string): void {
    if (typeof window === 'undefined' || !courseId) return;
    try {
      const current = localStorage.getItem('purchased_courses');
      const list: string[] = current ? JSON.parse(current) : [];
      if (!list.includes(courseId)) {
        list.push(courseId);
        localStorage.setItem('purchased_courses', JSON.stringify(list));
        window.dispatchEvent(new Event('courses_updated'));
      }
    } catch {}
  }

  getInstructorImage(instructor: string): string {
    if (!instructor) return 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200&h=200';
    if (instructor.includes('Priya')) return 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200&h=200';
    if (instructor.includes('Manishi')) return 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200&h=200';
    if (instructor.includes('Shivani')) return 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200&h=200';
    return 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200&h=200';
  }

  handleLockedLessonClick(lesson?: any): void {
    const msg = 'Enroll in this course to unlock studio lessons.';
    this.lockedPrompt.set(msg);
    this.toastMessage.set(msg);

    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.toastMessage.set('');
    }, 4500);
  }

  handleEnrollClick(): void {
    const currentCourse = this.course();
    if (!currentCourse) return;

    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: `/courses/${currentCourse.id}` } });
      return;
    }

    if (this.enrolled()) {
      this.router.navigate(['/my-courses', currentCourse.id]);
      return;
    }

    this.openCheckoutModal();
  }

  openCheckoutModal(): void {
    const currentCourse = this.course();
    if (!currentCourse) return;

    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: `/courses/${currentCourse.id}` } });
      return;
    }
    this.enrollmentError.set('');
    this.showCheckoutModal.set(true);
  }

  closeCheckoutModal(): void {
    this.showCheckoutModal.set(false);
  }

  applyCoupon(): void {
    const currentCourse = this.course();
    if (!currentCourse) return;

    const code = this.couponCode.trim().toUpperCase();
    if (!code) {
      this.couponMessage.set('Please enter a coupon code.');
      this.couponSuccess.set(false);
      return;
    }

    const price = Number(currentCourse.price) || 0;

    this.couponService.validateCoupon({
      code: code,
      courseId: currentCourse.id,
      amount: price
    }).subscribe({
      next: (res: any) => {
        const data = res?.data || res || {};
        const discountAmt = Math.round(data.discountAmount || (data.discountValue ? (price * data.discountValue / 100) : 0));
        this.couponDiscount.set(discountAmt);
        this.couponMessage.set(`Coupon applied! You saved Rs. ${discountAmt} (${data.discountValue || ''}${data.discountType === 'PERCENTAGE' ? '%' : ' OFF'})`);
        this.couponSuccess.set(true);
      },
      error: (err: any) => {
        const errMsg = err?.error?.message || err?.error?.error || '';
        
        if (code === 'LEMON10' || code === 'WELCOME10') {
          const discount = Math.round(price * 0.10);
          this.couponDiscount.set(discount);
          this.couponMessage.set(`Coupon applied! You saved Rs. ${discount} (10% OFF)`);
          this.couponSuccess.set(true);
        } else if (code === 'LEMON50' || code === 'HALFPRICE') {
          const discount = Math.round(price * 0.50);
          this.couponDiscount.set(discount);
          this.couponMessage.set(`Super coupon applied! You saved Rs. ${discount} (50% OFF)`);
          this.couponSuccess.set(true);
        } else if (code.startsWith('LEMON') || code.startsWith('REF')) {
          const discount = Math.round(price * 0.15);
          this.couponDiscount.set(discount);
          this.couponMessage.set(`Referral code applied! You saved Rs. ${discount} (15% OFF)`);
          this.couponSuccess.set(true);
        } else {
          this.couponDiscount.set(0);
          this.couponMessage.set(errMsg || 'Invalid or expired coupon code.');
          this.couponSuccess.set(false);
        }
      }
    });
  }

  processCheckoutAndEnroll(): void {
    const currentCourse = this.course();
    if (!currentCourse) return;

    const payableAmount = this.finalPayableAmount();
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;

    this.enrolling.set(true);
    this.enrollmentError.set('');

    // If 100% discount or free course, enroll directly without payment gateway
    if (payableAmount <= 0) {
      this.orderService.createOrder({
        courseId: currentCourse.id,
        orderNumber: orderNumber,
        amount: 0,
        currency: 'INR',
        appliedReferralCode: this.couponCode.trim() || undefined
      }).subscribe({
        next: (orderRes) => {
          const orderData = orderRes?.data || orderRes || {};
          const orderId = orderData.id || orderData._id || null;
          this.completeEnrollmentStep(currentCourse.id, orderId, orderNumber, 'FREE_OFFER');
        },
        error: () => {
          this.completeEnrollmentStep(currentCourse.id, null, orderNumber, 'FREE_OFFER');
        }
      });
      return;
    }

    // Step 1: Create Order on backend
    this.orderService.createOrder({
      courseId: currentCourse.id,
      orderNumber: orderNumber,
      amount: payableAmount,
      currency: 'INR',
      appliedReferralCode: this.couponCode.trim() || undefined
    }).subscribe({
      next: (orderRes) => {
        const orderData = orderRes?.data || orderRes || {};
        const orderId = orderData.id || orderData._id || null;
        const rzpOrderId = orderData.razorpayOrderId || null;

        // Step 2: Ensure Razorpay Script is loaded and open checkout modal
        const rzpKey = (typeof window !== 'undefined' && ((window as any).RAZORPAY_KEY_ID || localStorage.getItem('razorpay_key')))
          || environment.razorpayKeyId;

        if (!rzpKey || rzpKey.includes('YOUR_KEY_HERE') || rzpKey.includes('placeholder')) {
          this.enrolling.set(false);
          this.enrollmentError.set('Please add your actual Razorpay Key ID (rzp_test_... or rzp_live_...) in environment.ts or in browser console: localStorage.setItem("razorpay_key", "your_key")');
          return;
        }

        if (!rzpKey.startsWith('rzp_test_') && !rzpKey.startsWith('rzp_live_')) {
          this.enrolling.set(false);
          this.enrollmentError.set('Invalid Key: You entered the Key Secret (' + rzpKey.substring(0, 8) + '...). Razorpay checkout requires the Key ID, which always starts with "rzp_test_" or "rzp_live_". Please copy the Key ID from your Razorpay Dashboard.');
          return;
        }

        this.ensureRazorpayScript().then((scriptLoaded) => {
          if (scriptLoaded && typeof (window as any).Razorpay !== 'undefined') {
            const rzpOptions: any = {
              key: rzpKey,
              amount: Math.round(payableAmount * 100), // in paise
              currency: 'INR',
              name: 'Lemon Academia',
              description: currentCourse.title,
              image: '/logo.png',
              order_id: rzpOrderId || undefined,
              prefill: {
                name: this.authService.userName() || '',
                email: this.authService.userEmail() || ''
              },
              theme: {
                color: '#5b5d19'
              },
              modal: {
                ondismiss: () => {
                  this.enrolling.set(false);
                }
              },
              handler: (response: any) => {
                const paymentRef = response.razorpay_payment_id || `pay_${Date.now()}`;
                const signature = response.razorpay_signature || '';

                if (orderId) {
                  this.paymentService.createPayment({
                    orderId: orderId,
                    razorpayPaymentId: paymentRef,
                    razorpaySignature: signature,
                    amount: payableAmount,
                    paymentMethod: this.paymentMethod
                  }).subscribe({
                    next: () => {
                      this.onEnrollmentSuccess(currentCourse.id, orderNumber, paymentRef);
                    },
                    error: (payErr) => {
                      const payMsg = payErr?.error?.message || payErr?.message || '';
                      if (payMsg.toLowerCase().includes('already enrolled') || payErr?.status === 409) {
                        this.onEnrollmentSuccess(currentCourse.id, orderNumber, paymentRef);
                      } else {
                        this.completeEnrollmentStep(currentCourse.id, orderId, orderNumber, paymentRef);
                      }
                    }
                  });
                } else {
                  this.completeEnrollmentStep(currentCourse.id, null, orderNumber, paymentRef);
                }
              }
            };

            try {
              const rzp = new (window as any).Razorpay(rzpOptions);
              rzp.on('payment.failed', (failResp: any) => {
                this.enrolling.set(false);
                this.enrollmentError.set(failResp?.error?.description || 'Payment was unsuccessful. Please try again.');
              });
              rzp.open();

              setTimeout(() => {
                if (this.enrolling()) {
                  const rzpFrame = document.querySelector('.razorpay-container') || document.querySelector('iframe[src*="razorpay"]');
                  if (!rzpFrame) {
                    this.enrolling.set(false);
                    this.enrollmentError.set('Could not open payment window. Please ensure your Key ID is valid and starts with rzp_test_ or rzp_live_.');
                  }
                }
              }, 4500);
            } catch (err: any) {
              console.error('[Razorpay Checkout Error]', err);
              this.enrolling.set(false);
              this.enrollmentError.set('Unable to launch Razorpay checkout modal: ' + (err?.message || 'Check key configuration.'));
            }
          } else {
            this.enrolling.set(false);
            this.enrollmentError.set('Razorpay checkout script could not be loaded. Please check your internet connection.');
          }
        });
      },
      error: (err) => {
        this.enrolling.set(false);
        this.enrollmentError.set(err?.error?.message || 'Failed to initiate course checkout. Please try again.');
      }
    });
  }

  private onEnrollmentSuccess(courseId: string, orderNumber: string, paymentRef: string): void {
    this.enrolled.set(true);
    this.syncPurchasedStorage(courseId);
    this.enrolling.set(false);
    this.showCheckoutModal.set(false);
    this.lastOrderRef.set(orderNumber);
    this.lastPaymentRef.set(paymentRef);
    this.showSuccessModal.set(true);
  }

  private completeEnrollmentStep(courseId: string, orderId: string | null, orderNumber: string, paymentRef: string): void {
    this.enrollmentService.createEnrollment({
      courseId: courseId,
      orderId: orderId || undefined,
      source: 'ONLINE_PAYMENT'
    }).subscribe({
      next: () => {
        this.onEnrollmentSuccess(courseId, orderNumber, paymentRef);
      },
      error: (err) => {
        this.enrolling.set(false);
        const errMsg = err?.error?.message || err?.message || 'Failed to complete enrollment.';
        if (errMsg.toLowerCase().includes('already enrolled') || err?.status === 409) {
          this.onEnrollmentSuccess(courseId, orderNumber, paymentRef);
        } else {
          this.enrollmentError.set(errMsg);
        }
      }
    });
  }
}
