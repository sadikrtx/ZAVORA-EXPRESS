import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  BookOpen,
  ShoppingBag,
} from 'lucide-react';
import {
  TutorialItem,
  DEFAULT_DEMO_TUTORIALS,
  loadSyncedTutorials,
  getTutorialsForReseller,
  parseTutorialDurationSeconds,
} from '../utils/businessRules';
import { CleanBrandingVideoPlayer } from './CleanBrandingVideoPlayer';

interface ResellerTutorialsViewProps {
  lang: 'bn' | 'en';
  tutorials?: TutorialItem[];
  currentResellerUid?: string;
}

export interface SeriesLesson {
  id: string;
  number: number;
  titleBn: string;
  subtitleEn: string;
  bannerTitleBn: string;
  bannerSubtitleEn: string;
  footerMicroTextBn: string;
  duration: string;
  durationSeconds: number;
  descriptionBn: string;
  descriptionEn: string;
  category: string;
  videoUrl: string;
  embedUrl: string;
  videoSource: string;
  keyTakeawaysBn: string[];
  keyTakeawaysEn: string[];
}

export function mapTutorialItemToSeriesLesson(item: TutorialItem, index: number): SeriesLesson {
  const duration = item.durationText || '03:00';
  const durationSeconds =
    Number(item.durationSeconds) > 0
      ? Number(item.durationSeconds)
      : parseTutorialDurationSeconds(duration);
  const subtitleEn = item.subtitleEn || item.category || 'Video guide';
  const takeawaysBn =
    Array.isArray(item.keyTakeawaysBn) && item.keyTakeawaysBn.length > 0
      ? item.keyTakeawaysBn
      : [
          `${item.title} — ধাপে ধাপে ব্যবহারিক গাইড`,
          `${item.category || 'General'} সেকশনের মূল সেটিংস ও কনফিগারেশন`,
          'দ্রুত অর্ডার ও স্টোর অপারেশন অপ্টিমাইজেশন',
        ];
  const takeawaysEn =
    Array.isArray(item.keyTakeawaysEn) && item.keyTakeawaysEn.length > 0
      ? item.keyTakeawaysEn
      : takeawaysBn;

  return {
    id: item.id || `lesson_${index + 1}`,
    number: index + 1,
    titleBn: item.title,
    subtitleEn,
    bannerTitleBn: item.bannerTitleBn || item.title,
    bannerSubtitleEn: item.bannerSubtitleEn || subtitleEn,
    footerMicroTextBn:
      item.footerMicroTextBn ||
      item.description?.slice(0, 68) ||
      'সহজে অনলাইন শপ তৈরি ও পরিচালনার পূর্ণাঙ্গ গাইড',
    duration,
    durationSeconds,
    descriptionBn: item.description,
    descriptionEn: item.descriptionEn || item.description,
    category: item.category || 'Getting Started',
    videoUrl: item.videoUrl || '',
    embedUrl: item.embedUrl || item.videoUrl || '',
    videoSource: item.videoSource || 'YOUTUBE',
    keyTakeawaysBn: takeawaysBn,
    keyTakeawaysEn: takeawaysEn,
  };
}

export const WINDEAL_SERIES_LESSONS: SeriesLesson[] = DEFAULT_DEMO_TUTORIALS.map(
  mapTutorialItemToSeriesLesson
);

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const ResellerTutorialsView: React.FC<ResellerTutorialsViewProps> = ({
  lang,
  tutorials: propTutorials,
  currentResellerUid = 'usr_reseller_1',
}) => {
  const isBn = lang === 'bn';
  const [syncedTutorials, setSyncedTutorials] = useState<TutorialItem[]>(() =>
    Array.isArray(propTutorials) && propTutorials.length > 0
      ? propTutorials
      : loadSyncedTutorials()
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [activeLessonIndex, setActiveLessonIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentSeconds, setCurrentSeconds] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('kenax_completed_tutorial_lessons');
      return saved ? JSON.parse(saved) : ['lesson_1'];
    } catch {
      return ['lesson_1'];
    }
  });

  // Keep synced with Super Admin changes in real time
  useEffect(() => {
    if (Array.isArray(propTutorials) && propTutorials.length > 0) {
      setSyncedTutorials(propTutorials);
    }
  }, [propTutorials]);

  useEffect(() => {
    const syncFromStorage = () => {
      setSyncedTutorials(loadSyncedTutorials());
    };
    const handleCustomSync = (e: Event) => {
      const detail = (e as CustomEvent<TutorialItem[]>).detail;
      if (Array.isArray(detail) && detail.length > 0) {
        setSyncedTutorials(detail);
      } else {
        syncFromStorage();
      }
    };
    window.addEventListener('kenax_tutorials_updated', handleCustomSync);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener('kenax_tutorials_updated', handleCustomSync);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  const visibleTutorials = useMemo(() => {
    const visible = getTutorialsForReseller(syncedTutorials, currentResellerUid);
    return visible.length > 0 ? visible : syncedTutorials;
  }, [syncedTutorials, currentResellerUid]);

  const categories = useMemo(
    () => Array.from(new Set(visibleTutorials.map((t) => t.category).filter(Boolean))),
    [visibleTutorials]
  );

  const lessons = useMemo(() => {
    const filtered =
      selectedCategory === 'ALL'
        ? visibleTutorials
        : visibleTutorials.filter((t) => t.category === selectedCategory);
    const list = filtered.length > 0 ? filtered : visibleTutorials;
    return list.map(mapTutorialItemToSeriesLesson);
  }, [visibleTutorials, selectedCategory]);

  const safeIndex = Math.min(activeLessonIndex, Math.max(0, lessons.length - 1));
  const activeLesson = lessons[safeIndex] || WINDEAL_SERIES_LESSONS[0];
  const totalLessons = lessons.length;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setCurrentSeconds((prev) => {
        if (prev + 1 >= activeLesson.durationSeconds) {
          setIsPlaying(false);
          return activeLesson.durationSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeLesson.durationSeconds]);

  const handleSelectLesson = (index: number) => {
    setActiveLessonIndex(index);
    setCurrentSeconds(0);
    setIsPlaying(false);
  };

  const handleTogglePlay = () => {
    if (currentSeconds >= activeLesson.durationSeconds) {
      setCurrentSeconds(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleToggleComplete = (lessonId: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(lessonId)
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId];
      try {
        localStorage.setItem('kenax_completed_tutorial_lessons', JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  const progressPercent = Math.min(
    100,
    Math.round((currentSeconds / Math.max(1, activeLesson.durationSeconds)) * 100)
  );

  const isDirectVideo =
    activeLesson.videoUrl.startsWith('blob:') || activeLesson.videoUrl.startsWith('data:video');

  return (
    <div data-testid="reseller-tutorials-view" className="max-w-[1380px] mx-auto pb-10">
      {/* Main Outer Card Container */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-4 sm:p-6 lg:p-8">
        {/* Top Header Row — Clean "Tutorials" Title without Subtitle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 lg:mb-6 lg:pb-4 lg:border-b lg:border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            <h1
              data-testid="tutorials-page-heading"
              className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight"
            >
              Tutorials
            </h1>

            {categories.length > 1 && (
              <div className="hidden xl:flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('ALL');
                    setActiveLessonIndex(0);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCategory === 'ALL'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isBn ? 'সব পর্বে' : 'All'} ({visibleTutorials.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setActiveLessonIndex(0);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selectedCategory === cat
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Desktop Progress & Quick Prev/Next Controls */}
          <div className="hidden lg:flex items-center gap-3">
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-50/90 border border-amber-200/80 text-xs font-semibold text-[#9A6B13] flex items-center gap-2 font-mono tabular-nums">
              <BookOpen className="w-3.5 h-3.5 text-[#B4831E]" />
              <span className="font-sans">
                Lesson {activeLesson.number} of {totalLessons}
              </span>
              <span className="text-amber-300">|</span>
              <span className="text-slate-600 font-sans">
                {completedIds.length}/{totalLessons} {isBn ? 'সম্পন্ন' : 'Completed'}
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                data-testid="tutorial-prev-lesson-btn"
                disabled={safeIndex <= 0}
                onClick={() => handleSelectLesson(Math.max(0, safeIndex - 1))}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-slate-700 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{isBn ? 'পূর্ববর্তী' : 'Previous'}</span>
              </button>
              <button
                type="button"
                data-testid="tutorial-next-lesson-btn"
                disabled={safeIndex >= totalLessons - 1}
                onClick={() => handleSelectLesson(Math.min(totalLessons - 1, safeIndex + 1))}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-slate-700 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>{isBn ? 'পরবর্তী' : 'Next'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Responsive 2-Column Academy Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT COLUMN: Main Video Player + Active Lesson Info + Takeaways */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4 lg:space-y-6">
            {isDirectVideo ? (
              <div data-testid="tutorials-main-video-player">
                <CleanBrandingVideoPlayer
                  videoUrl={activeLesson.videoUrl}
                  videoSource="DIRECT"
                  title={activeLesson.titleBn}
                  aspectRatio="video"
                />
              </div>
            ) : (
              <div
                data-testid="tutorials-main-video-player"
                onClick={handleTogglePlay}
                className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#120F09] border border-slate-900/80 shadow-md select-none cursor-pointer"
                style={{
                  backgroundImage:
                    'radial-gradient(ellipse at 50% 24%, rgba(198, 146, 20, 0.32) 0%, rgba(28, 22, 12, 0.95) 58%, #090806 100%)',
                }}
              >
                {/* Poster Artwork & Centered Play Button in non-overlapping vertical stack */}
                <div className="absolute inset-0 flex flex-col items-center justify-center px-4 pb-10 sm:pb-12 text-center z-20">
                  <div className="px-2.5 sm:px-3.5 py-0.5 rounded-full border border-[#D4AF37]/50 bg-[#2A200D]/80 text-[#FBBF24] text-[10px] sm:text-xs font-semibold tracking-wide mb-2 sm:mb-3 pointer-events-none">
                    WinDeal শেখার সিরিজ · {activeLesson.category}
                  </div>

                  <h2
                    data-testid="tutorials-player-banner-title"
                    className="text-base sm:text-2xl md:text-[26px] font-extrabold text-white tracking-tight leading-snug drop-shadow-sm max-w-xl pointer-events-none"
                  >
                    {activeLesson.bannerTitleBn}
                  </h2>

                  <p className="text-[11px] sm:text-sm text-slate-300/90 font-medium mt-0.5 sm:mt-1 pointer-events-none">
                    {activeLesson.bannerSubtitleEn}
                  </p>

                  <div className="w-10 sm:w-16 h-0.5 rounded-full bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mt-2 mb-3 sm:mb-4 pointer-events-none" />

                  <button
                    type="button"
                    data-testid="tutorials-main-play-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTogglePlay();
                    }}
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
                    className="pointer-events-auto w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-white/95 hover:bg-white text-slate-950 shadow-xl flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5 sm:w-6 sm:h-6 fill-slate-950 text-slate-950" />
                    ) : (
                      <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-slate-950 text-slate-950 ml-0.5" />
                    )}
                  </button>
                </div>

                {/* Bottom Player Controls Bar */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/80 to-transparent px-3 sm:px-5 pt-4 pb-2.5 sm:pb-3.5 space-y-2 z-30"
                >
                  <div className="flex items-center justify-between text-white text-xs sm:text-sm font-medium">
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span data-testid="tutorials-player-time">
                        {formatSeconds(currentSeconds)} / {activeLesson.duration}
                      </span>
                      {isPlaying && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-sans font-semibold">
                          Playing
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-4 text-white/95">
                      <button
                        type="button"
                        onClick={() => setIsMuted((m) => !m)}
                        aria-label={isMuted ? 'Unmute' : 'Mute'}
                        className="p-1 hover:text-white transition-colors cursor-pointer"
                      >
                        {isMuted ? (
                          <VolumeX className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                        ) : (
                          <Volume2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label="Fullscreen"
                        onClick={handleTogglePlay}
                        className="p-1 hover:text-white transition-colors cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="More options"
                        className="p-1 hover:text-white transition-colors cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                      </button>
                    </div>
                  </div>

                  {/* Interactive Scrubber Bar */}
                  <div
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                      setCurrentSeconds(Math.round(ratio * activeLesson.durationSeconds));
                    }}
                    className="relative h-1 sm:h-1.5 w-full rounded-full bg-white/25 cursor-pointer flex items-center"
                  >
                    <div className="absolute left-0 top-0 bottom-0 w-3/5 rounded-full bg-white/45 pointer-events-none" />
                    <div
                      className="absolute left-0 top-0 bottom-0 rounded-full bg-white pointer-events-none transition-all"
                      style={{ width: `${progressPercent}%` }}
                    />
                    <div
                      className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-white shadow-md border border-slate-300 -ml-1.5 relative z-10 pointer-events-none transition-all"
                      style={{ left: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Active Lesson Caption Block */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div
                  data-testid="tutorials-active-lesson-counter"
                  className="text-xs sm:text-sm font-semibold text-[#B4831E]"
                >
                  Lesson {activeLesson.number} of {totalLessons} · {activeLesson.category}
                </div>
                <h2
                  data-testid="tutorials-active-lesson-title"
                  className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 leading-snug"
                >
                  {activeLesson.titleBn}
                </h2>
                <p
                  data-testid="tutorials-active-lesson-subtitle"
                  className="text-sm text-slate-500 mt-0.5"
                >
                  {activeLesson.subtitleEn}
                </p>
              </div>

              {/* Action Buttons: Mark Complete & Next Lesson */}
              <div className="hidden sm:flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleComplete(activeLesson.id)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    completedIds.includes(activeLesson.id)
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {completedIds.includes(activeLesson.id)
                      ? isBn
                        ? 'সম্পন্ন হয়েছে'
                        : 'Completed'
                      : isBn
                      ? 'সম্পন্ন মার্ক করুন'
                      : 'Mark Complete'}
                  </span>
                </button>

                {safeIndex < totalLessons - 1 && (
                  <button
                    type="button"
                    onClick={() => handleSelectLesson(safeIndex + 1)}
                    className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>{isBn ? 'পরবর্তী লেসন' : 'Next Lesson'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Lesson Overview & Takeaways Card */}
            <div className="hidden lg:block rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {isBn ? 'এই পর্বে যা যা শিখবেন' : 'What You Will Learn in This Lesson'}
                </h3>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 font-mono tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#B4831E]" />
                  <span>
                    {isBn ? 'ভিডিও ব্যাপ্তি:' : 'Duration:'} {activeLesson.duration}
                  </span>
                </span>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {isBn ? activeLesson.descriptionBn : activeLesson.descriptionEn}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                {(isBn ? activeLesson.keyTakeawaysBn : activeLesson.keyTakeawaysEn).map(
                  (point, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-white border border-slate-200/80 p-3 flex items-start gap-2.5 shadow-2xs"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#B4831E] shrink-0 mt-0.5" />
                      <span className="text-xs font-medium text-slate-700 leading-snug">
                        {point}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Lesson Cards Playlist */}
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="hidden lg:flex items-center justify-between mb-3 px-1">
              <h3 className="text-sm font-bold text-slate-900">
                {isBn ? 'WinDeal শেখার সিরিজ প্লেলিস্ট' : 'Series Lesson Playlist'}
              </h3>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold font-mono tabular-nums">
                {totalLessons} {isBn ? 'টি পর্ব' : 'Lessons'}
              </span>
            </div>

            <div data-testid="tutorials-lesson-list" className="space-y-3">
              {lessons.map((lesson, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    data-testid={`tutorial-lesson-card-${lesson.number}`}
                    onClick={() => handleSelectLesson(idx)}
                    className={`w-full text-left p-3 sm:p-3.5 rounded-2xl border transition-all flex items-center gap-3.5 cursor-pointer group ${
                      isSelected
                        ? 'bg-[#FDF9EE] border-[#D4AF37] shadow-2xs'
                        : 'bg-white border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    {/* Left Mini Dark-Gold Video Thumbnail */}
                    <div
                      className="w-28 sm:w-32 aspect-video rounded-xl bg-[#141109] relative overflow-hidden shrink-0 flex flex-col items-center justify-between p-2 text-center border border-amber-900/30"
                      style={{
                        backgroundImage:
                          'radial-gradient(ellipse at 50% 20%, rgba(198, 146, 20, 0.30) 0%, rgba(20, 16, 10, 0.96) 65%, #090806 100%)',
                      }}
                    >
                      <div className="w-full flex items-center justify-between text-[8px] font-mono text-[#FBBF24]/90">
                        <span>#{lesson.number}</span>
                        <span>{lesson.duration}</span>
                      </div>

                      <div className="w-7 h-7 rounded-full border border-white/85 bg-black/50 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                        <Play className="w-3 h-3 fill-white text-white ml-0.5" />
                      </div>

                      <span className="text-[8px] font-semibold text-white/90 leading-tight line-clamp-1 w-full px-0.5">
                        {lesson.bannerTitleBn}
                      </span>
                    </div>

                    {/* Right Lesson Title & Subtitle / "Playing" Indicator */}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm sm:text-[15px] font-bold text-slate-900 leading-snug truncate">
                        {lesson.number}. {lesson.titleBn}
                      </div>
                      {isSelected ? (
                        <div
                          data-testid={`tutorial-lesson-playing-${lesson.number}`}
                          className="text-xs sm:text-[13px] font-medium text-[#B4831E] mt-0.5 flex items-center justify-between"
                        >
                          <span>Playing</span>
                          <span className="text-[11px] font-mono text-slate-400">{lesson.duration}</span>
                        </div>
                      ) : (
                        <div className="text-xs sm:text-[13px] text-slate-500 mt-0.5 flex items-center justify-between gap-2">
                          <span className="truncate">{lesson.subtitleEn}</span>
                          <span className="text-[11px] font-mono text-slate-400 shrink-0">{lesson.duration}</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
