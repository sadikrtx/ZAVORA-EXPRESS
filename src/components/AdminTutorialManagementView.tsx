import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Video,
  Trash2,
  Edit3,
  Search,
  CheckCircle2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  X,
  Upload,
  Link2,
  AlertCircle,
  Globe,
  Lock,
  Clock,
  BookOpen,
  ShoppingBag,
} from 'lucide-react';
import {
  TutorialItem,
  TutorialVisibilityTarget,
  DEFAULT_DEMO_TUTORIALS,
  validateTutorialInput,
} from '../utils/businessRules';
import { CleanBrandingVideoPlayer } from './CleanBrandingVideoPlayer';
import { mapTutorialItemToSeriesLesson } from './ResellerTutorialsView';

interface AdminTutorialManagementViewProps {
  lang: 'bn' | 'en';
  tutorials: TutorialItem[];
  resellersList?: Array<{ uid: string; fullName: string; email: string; planId?: string }>;
  onSaveTutorial: (tutorial: TutorialItem) => void;
  onDeleteTutorial: (id: string) => void;
}

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const AdminTutorialManagementView: React.FC<AdminTutorialManagementViewProps> = ({
  lang,
  tutorials = DEFAULT_DEMO_TUTORIALS,
  resellersList = [
    { uid: 'usr_reseller_1', fullName: 'করিম ইলেকট্রনিক্স', email: 'karim@store.com', planId: 'plan_pro' },
    { uid: 'usr_reseller_2', fullName: 'রহিম ফ্যাশন হাউস', email: 'rahim@store.com', planId: 'plan_vip' },
    { uid: 'usr_vip_reseller', fullName: 'সোনিয়া গ্যালারি VIP', email: 'sonia@vip.com', planId: 'plan_vip' },
    { uid: 'usr_reseller_3', fullName: 'ঢাকা ডিজিটাল শপ', email: 'dhaka@store.com', planId: 'plan_basic' },
  ],
  onSaveTutorial,
  onDeleteTutorial,
}) => {
  const isBn = lang === 'bn';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('ALL');
  const [activeLessonIndex, setActiveLessonIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentSeconds, setCurrentSeconds] = useState(0);

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTutorial, setEditingTutorial] = useState<TutorialItem | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitleEn, setFormSubtitleEn] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCategory, setFormCategory] = useState('Getting Started');
  const [formUploadMode, setFormUploadMode] = useState<'URL' | 'FILE'>('URL');
  const [formVideoUrl, setFormVideoUrl] = useState('');
  const [formDurationText, setFormDurationText] = useState('03:30');
  const [formTakeawaysText, setFormTakeawaysText] = useState('');
  const [formVisibilityTarget, setFormVisibilityTarget] =
    useState<TutorialVisibilityTarget>('ALL_RESELLERS');
  const [formTargetResellerIds, setFormTargetResellerIds] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const categoriesList = useMemo(
    () =>
      Array.from(
        new Set([
          'Getting Started',
          'Landing Page',
          'Supply Chain',
          'Order Management',
          'VIP Growth',
          ...tutorials.map((t) => t.category).filter(Boolean),
        ])
      ),
    [tutorials]
  );

  const filteredTutorials = useMemo(() => {
    return tutorials.filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.subtitleEn || '').toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);

      const matchesCategory =
        selectedCategoryFilter === 'ALL' || item.category === selectedCategoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [tutorials, searchQuery, selectedCategoryFilter]);

  const lessons = useMemo(
    () => filteredTutorials.map(mapTutorialItemToSeriesLesson),
    [filteredTutorials]
  );

  const safeIndex = Math.min(activeLessonIndex, Math.max(0, lessons.length - 1));
  const activeLesson = lessons[safeIndex] || null;
  const activeTutorialItem = filteredTutorials[safeIndex] || null;
  const totalLessons = lessons.length;

  useEffect(() => {
    if (!isPlaying || !activeLesson) return;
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
  }, [isPlaying, activeLesson]);

  const handleSelectLesson = (index: number) => {
    setActiveLessonIndex(index);
    setCurrentSeconds(0);
    setIsPlaying(false);
  };

  const handleTogglePlay = () => {
    if (!activeLesson) return;
    if (currentSeconds >= activeLesson.durationSeconds) {
      setCurrentSeconds(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleOpenAddModal = () => {
    setEditingTutorial(null);
    setFormTitle('');
    setFormSubtitleEn('');
    setFormDescription('');
    setFormCategory('Getting Started');
    setFormUploadMode('URL');
    setFormVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    setFormDurationText('03:30');
    setFormTakeawaysText('');
    setFormVisibilityTarget('ALL_RESELLERS');
    setFormTargetResellerIds([]);
    setFormError(null);
    setUploadProgress(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: TutorialItem) => {
    setEditingTutorial(item);
    setFormTitle(item.title);
    setFormSubtitleEn(item.subtitleEn || '');
    setFormDescription(item.description);
    setFormCategory(item.category);
    setFormUploadMode(
      item.videoUrl?.startsWith('blob:') || item.videoUrl?.startsWith('data:video') ? 'FILE' : 'URL'
    );
    setFormVideoUrl(item.videoUrl);
    setFormDurationText(item.durationText || '03:30');
    setFormTakeawaysText((item.keyTakeawaysBn || []).join('\n'));
    setFormVisibilityTarget(item.visibilityTarget);
    setFormTargetResellerIds(item.targetResellerIds || []);
    setFormError(null);
    setUploadProgress(null);
    setIsModalOpen(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setFormError(
        isBn ? 'শুধুমাত্র ভিডিও ফাইল আপলোড করুন (MP4, WebM)' : 'Only video files are allowed.'
      );
      return;
    }

    setUploadProgress(25);
    setTimeout(() => setUploadProgress(65), 250);

    const videoObjectUrl = URL.createObjectURL(file);
    setTimeout(() => {
      setFormVideoUrl(videoObjectUrl);
      setUploadProgress(100);
      setTimeout(() => setUploadProgress(null), 350);
    }, 500);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validation = validateTutorialInput({
      id: editingTutorial?.id,
      title: formTitle,
      subtitleEn: formSubtitleEn || formCategory,
      bannerTitleBn: formTitle,
      bannerSubtitleEn: formSubtitleEn || formCategory,
      description: formDescription,
      category: formCategory,
      videoUrl: formVideoUrl,
      visibilityTarget: formVisibilityTarget,
      targetResellerIds: formTargetResellerIds,
      durationText: formDurationText,
      keyTakeawaysText: formTakeawaysText,
      createdAt: editingTutorial?.createdAt,
      isPublished: editingTutorial ? editingTutorial.isPublished : true,
    });

    if (!validation.isValid || !validation.sanitized) {
      const firstErr = Object.values(validation.errors)[0] || 'অবৈধ তথ্য প্রদান করা হয়েছে।';
      setFormError(firstErr);
      return;
    }

    onSaveTutorial(validation.sanitized);
    setIsModalOpen(false);
    if (!editingTutorial) {
      setActiveLessonIndex(0);
    }
  };

  const toggleResellerSelection = (uid: string) => {
    if (formTargetResellerIds.includes(uid)) {
      setFormTargetResellerIds(formTargetResellerIds.filter((id) => id !== uid));
    } else {
      setFormTargetResellerIds([...formTargetResellerIds, uid]);
    }
  };

  const progressPercent = activeLesson
    ? Math.min(100, Math.round((currentSeconds / Math.max(1, activeLesson.durationSeconds)) * 100))
    : 0;

  const isDirectVideo =
    activeLesson &&
    (activeLesson.videoUrl.startsWith('blob:') || activeLesson.videoUrl.startsWith('data:video'));

  return (
    <div data-testid="admin-tutorials-view" className="max-w-[1380px] mx-auto pb-10">
      {/* Main Outer Card Container — Cohesive with Seller Dashboard Tutorials UI */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Top Header Row — Clean "Tutorials" Title without Subtitle + Add Tutorial Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <h1
              data-testid="tutorials-page-heading"
              className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight"
            >
              Tutorials
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeLesson && (
              <div className="hidden xl:flex items-center gap-1.5 mr-1">
                <button
                  type="button"
                  disabled={safeIndex <= 0}
                  onClick={() => handleSelectLesson(Math.max(0, safeIndex - 1))}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-slate-700 inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{isBn ? 'পূর্ববর্তী' : 'Previous'}</span>
                </button>
                <button
                  type="button"
                  disabled={safeIndex >= totalLessons - 1}
                  onClick={() => handleSelectLesson(Math.min(totalLessons - 1, safeIndex + 1))}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-slate-700 inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>{isBn ? 'পরবর্তী' : 'Next'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              data-testid="add-tutorial-btn"
              onClick={handleOpenAddModal}
              className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-[#FBBF24]" />
              <span>Add Tutorial</span>
            </button>
          </div>
        </div>

        {/* Clean Filter & Search Toolbar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveLessonIndex(0);
              }}
              placeholder={isBn ? 'টিউটোরিয়াল খুঁজুন...' : 'Search tutorials...'}
              className="w-full h-9 pl-9 pr-3 text-xs border border-slate-200 rounded-xl bg-slate-50/60 focus:bg-white focus:outline-none focus:border-slate-400 transition-colors"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryFilter('ALL');
                setActiveLessonIndex(0);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
                selectedCategoryFilter === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
              }`}
            >
              {isBn ? 'সব ক্যাটাগরি' : 'All'} ({tutorials.length})
            </button>
            {categoriesList.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategoryFilter(cat);
                  setActiveLessonIndex(0);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
                  selectedCategoryFilter === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Empty State */}
        {!activeLesson || !activeTutorialItem ? (
          <div className="rounded-2xl p-12 text-center border border-dashed border-slate-200 bg-slate-50/50">
            <Video className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
            <h3 className="text-sm font-bold text-slate-800">
              {isBn ? 'কোনো টিউটোরিয়াল পাওয়া যায়নি' : 'No Tutorials Found'}
            </h3>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="mt-4 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition cursor-pointer"
            >
              Add Tutorial
            </button>
          </div>
        ) : (
          /* 2-Column Synced Academy Layout matching Seller Dashboard */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* LEFT COLUMN: Main Video Player + Active Lesson Info & Admin Controls */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-4 lg:space-y-6">
              {isDirectVideo ? (
                <div data-testid="admin-tutorials-main-video-player">
                  <CleanBrandingVideoPlayer
                    videoUrl={activeLesson.videoUrl}
                    videoSource="DIRECT"
                    title={activeLesson.titleBn}
                    aspectRatio="video"
                  />
                </div>
              ) : (
                <div
                  data-testid="admin-tutorials-main-video-player"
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
                        <span>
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

              {/* Active Lesson Caption Block + Admin Edit/Delete Controls */}
              <div className="pt-1 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-[#B4831E]">
                    <span>
                      Lesson {activeLesson.number} of {totalLessons}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeLesson.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                      {activeTutorialItem.visibilityTarget === 'ALL_RESELLERS' ? (
                        <>
                          <Globe className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{isBn ? 'সকল সেলার' : 'All Sellers'}</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-amber-600" />
                          <span>
                            {isBn
                              ? `নির্দিষ্ট ${activeTutorialItem.targetResellerIds?.length || 0} জন সেলার`
                              : `Selected (${activeTutorialItem.targetResellerIds?.length || 0})`}
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                  <h2
                    data-testid="admin-tutorials-active-lesson-title"
                    className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 leading-snug"
                  >
                    {activeLesson.titleBn}
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">{activeLesson.subtitleEn}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="edit-active-tutorial-btn"
                    onClick={() => handleOpenEditModal(activeTutorialItem)}
                    className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                    <span>{isBn ? 'এডিট' : 'Edit'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="delete-active-tutorial-btn"
                    onClick={() => {
                      onDeleteTutorial(activeTutorialItem.id);
                      setActiveLessonIndex(0);
                    }}
                    className="h-9 px-3.5 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-xs font-semibold text-rose-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isBn ? 'মুছে ফেলুন' : 'Delete'}</span>
                  </button>
                </div>
              </div>

              {/* Lesson Overview & Takeaways Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-5 space-y-4">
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

                {activeTutorialItem.visibilityTarget === 'SELECTED_RESELLERS' &&
                  activeTutorialItem.targetResellerIds?.length > 0 && (
                    <div className="rounded-xl bg-white border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">
                        {isBn ? 'নির্বাচিত সেলারগণ:' : 'Targeted Sellers:'}
                      </span>{' '}
                      {activeTutorialItem.targetResellerIds
                        .map((id) => resellersList.find((r) => r.uid === id)?.fullName || id)
                        .join(' · ')}
                    </div>
                  )}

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

            {/* RIGHT COLUMN: Synced Lesson Playlist Stack */}
            <div className="lg:col-span-5 xl:col-span-4">
              <div className="flex items-center justify-between mb-3 px-1">
                <h3 className="text-sm font-bold text-slate-900">
                  {isBn ? 'WinDeal শেখার সিরিজ প্লেলিস্ট' : 'Series Lesson Playlist'}
                </h3>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold font-mono tabular-nums">
                  {totalLessons} {isBn ? 'টি পর্ব' : 'Lessons'}
                </span>
              </div>

              <div data-testid="admin-tutorials-lesson-list" className="space-y-3">
                {lessons.map((lesson, idx) => {
                  const isSelected = idx === safeIndex;
                  const rawItem = filteredTutorials[idx];
                  return (
                    <div
                      key={lesson.id}
                      data-testid={`admin-tutorial-lesson-card-${lesson.number}`}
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

                      {/* Right Lesson Title & Quick Actions */}
                      <div className="min-w-0 flex-1">
                        <div className="text-sm sm:text-[15px] font-bold text-slate-900 leading-snug truncate">
                          {lesson.number}. {lesson.titleBn}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center justify-between gap-2">
                          <span
                            className={`truncate ${
                              isSelected ? 'font-medium text-[#B4831E]' : 'text-slate-500'
                            }`}
                          >
                            {isSelected ? 'Playing' : lesson.subtitleEn}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 shrink-0">
                            {lesson.duration}
                          </span>
                        </div>

                        {rawItem && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="mt-2 pt-1.5 border-t border-slate-100/90 flex items-center justify-between gap-2 text-[11px]"
                          >
                            <span className="text-slate-500 truncate">
                              {rawItem.visibilityTarget === 'ALL_RESELLERS'
                                ? isBn
                                  ? 'সকল সেলার'
                                  : 'All Sellers'
                                : isBn
                                ? `নির্দিষ্ট (${rawItem.targetResellerIds?.length || 0})`
                                : `Selected (${rawItem.targetResellerIds?.length || 0})`}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(rawItem)}
                                className="px-2 py-0.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium transition cursor-pointer"
                              >
                                {isBn ? 'এডিট' : 'Edit'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteTutorial(rawItem.id)}
                                className="px-2 py-0.5 rounded-md text-rose-600 hover:bg-rose-50 font-medium transition cursor-pointer"
                              >
                                {isBn ? 'ডিলিট' : 'Delete'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ====================================================================
          REDESIGNED CLEAN "ADD TUTORIAL" / "EDIT TUTORIAL" POPUP MODAL
      ==================================================================== */}
      {isModalOpen && (
        <div
          data-testid="add-tutorial-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs animate-fade-in"
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/80 text-[#B4831E] flex items-center justify-center shrink-0">
                  <BookOpen className="w-4.5 h-4.5" />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  {editingTutorial ? 'Edit Tutorial' : 'Add Tutorial'}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form
              onSubmit={handleFormSubmit}
              className="p-6 space-y-5 overflow-y-auto flex-1 text-xs sm:text-sm"
            >
              {formError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Section 1: Basic Lesson Information */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isBn ? 'টিউটোরিয়াল শিরোনাম (Title) *' : 'Tutorial Title *'}
                  </label>
                  <input
                    type="text"
                    required
                    data-testid="tutorial-title-input"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder={
                      isBn
                        ? 'যেমন: অর্ডার প্রসেসিং ও কুরিয়ার বুকিং গাইড'
                        : 'e.g. Order Processing & Courier Booking Guide'
                    }
                    className="w-full h-10 px-3.5 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isBn ? 'ইংরেজি সাবটাইটেল / টপিক' : 'Subtitle / Short Topic'}
                  </label>
                  <input
                    type="text"
                    data-testid="tutorial-subtitle-input"
                    value={formSubtitleEn}
                    onChange={(e) => setFormSubtitleEn(e.target.value)}
                    placeholder="e.g. Order and courier workflow"
                    className="w-full h-10 px-3.5 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isBn ? 'ক্যাটাগরি' : 'Category'}
                    </label>
                    <select
                      data-testid="tutorial-category-select"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full h-10 px-3 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                    >
                      <option value="Getting Started">Getting Started</option>
                      <option value="Landing Page">Landing Page</option>
                      <option value="Supply Chain">Supply Chain</option>
                      <option value="Order Management">Order Management</option>
                      <option value="Marketing">Marketing</option>
                      <option value="VIP Growth">VIP Growth</option>
                      <option value="General">General</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isBn ? 'সময়কাল (mm:ss)' : 'Duration'}
                    </label>
                    <input
                      type="text"
                      data-testid="tutorial-duration-input"
                      value={formDurationText}
                      onChange={(e) => setFormDurationText(e.target.value)}
                      placeholder="03:30"
                      className="w-full h-10 px-3.5 text-xs sm:text-sm font-mono tabular-nums border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Video Source & Upload */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800">
                    {isBn ? 'ভিডিও সোর্স *' : 'Video Source *'}
                  </label>
                  <div className="inline-flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 text-xs">
                    <button
                      type="button"
                      onClick={() => setFormUploadMode('URL')}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                        formUploadMode === 'URL'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{isBn ? 'ভিডিও লিংক' : 'Video URL'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormUploadMode('FILE')}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                        formUploadMode === 'FILE'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isBn ? 'ফাইল আপলোড' : 'Direct Upload'}</span>
                    </button>
                  </div>
                </div>

                {formUploadMode === 'URL' ? (
                  <div>
                    <input
                      type="url"
                      required
                      data-testid="tutorial-video-url-input"
                      value={formVideoUrl}
                      onChange={(e) => setFormVideoUrl(e.target.value)}
                      placeholder={
                        isBn
                          ? 'ইউটিউব, গুগল ড্রাইভ, ফেসবুক, টিকটক বা MP4 লিংক দিন...'
                          : 'Paste YouTube, Google Drive, Facebook, TikTok, or MP4 URL...'
                      }
                      className="w-full h-10 px-3.5 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                    />
                  </div>
                ) : (
                  <div>
                    <div className="border border-dashed border-slate-300 hover:border-slate-500 bg-white rounded-xl p-5 text-center transition">
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleFileUpload}
                        className="hidden"
                        id="video-file-upload-input"
                      />
                      <label htmlFor="video-file-upload-input" className="cursor-pointer space-y-1.5 block">
                        <Upload className="w-6 h-6 text-slate-500 mx-auto" />
                        <div className="text-xs font-semibold text-slate-800">
                          {isBn ? 'ভিডিও ফাইল সিলেক্ট করুন (MP4, WebM)' : 'Click to choose video file (MP4, WebM)'}
                        </div>
                      </label>
                    </div>

                    {uploadProgress !== null && (
                      <div className="mt-2.5">
                        <div className="flex justify-between text-[11px] font-mono text-slate-600 mb-1">
                          <span>{isBn ? 'আপলোড হচ্ছে...' : 'Uploading...'}</span>
                          <span>{uploadProgress}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-slate-900 transition-all duration-300"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Section 3: Description & Key Learning Points */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isBn ? 'সংক্ষিপ্ত বিবরণ (Description) *' : 'Description *'}
                  </label>
                  <textarea
                    rows={3}
                    required
                    data-testid="tutorial-description-input"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder={
                      isBn
                        ? 'এই পর্বে কী কী শেখানো হয়েছে তার সংক্ষিপ্ত বিবরণ লিখুন...'
                        : 'Write a concise summary of this tutorial lesson...'
                    }
                    className="w-full p-3 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isBn
                      ? 'মূল শিক্ষণীয় পয়েন্ট (প্রতি লাইনে একটি)'
                      : 'Key Learning Points (One per line)'}
                  </label>
                  <textarea
                    rows={3}
                    data-testid="tutorial-takeaways-input"
                    value={formTakeawaysText}
                    onChange={(e) => setFormTakeawaysText(e.target.value)}
                    placeholder={
                      isBn
                        ? 'শপের নাম ও লিংক নির্ধারণ\nডেলিভারি জোন কনফিগারেশন\nলাইভ অর্ডার ট্র্যাকিং'
                        : 'Store name & slug setup\nDelivery zone configuration\nLive order tracking'
                    }
                    className="w-full p-3 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                  />
                </div>
              </div>

              {/* Section 4: Seller Visibility & Sync Control */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                <label className="block text-xs font-bold text-slate-800">
                  {isBn
                    ? 'সেলার ড্যাশবোর্ড অ্যাক্সেস ও সিঙ্ক (Seller Visibility)'
                    : 'Seller Dashboard Visibility'}
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-colors ${
                      formVisibilityTarget === 'ALL_RESELLERS'
                        ? 'bg-white border-slate-900 shadow-2xs'
                        : 'bg-white/70 border-slate-200 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="visibilityTarget"
                      checked={formVisibilityTarget === 'ALL_RESELLERS'}
                      onChange={() => setFormVisibilityTarget('ALL_RESELLERS')}
                      className="text-slate-900 focus:ring-slate-900"
                    />
                    <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-xs font-semibold text-slate-800">
                      {isBn ? 'সকল সেলার (All Sellers)' : 'All Sellers'}
                    </span>
                  </label>

                  <label
                    className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-colors ${
                      formVisibilityTarget === 'SELECTED_RESELLERS'
                        ? 'bg-white border-slate-900 shadow-2xs'
                        : 'bg-white/70 border-slate-200 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="visibilityTarget"
                      checked={formVisibilityTarget === 'SELECTED_RESELLERS'}
                      onChange={() => setFormVisibilityTarget('SELECTED_RESELLERS')}
                      className="text-slate-900 focus:ring-slate-900"
                    />
                    <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="text-xs font-semibold text-slate-800">
                      {isBn ? 'নির্দিষ্ট সেলার (Selected Only)' : 'Selected Sellers Only'}
                    </span>
                  </label>
                </div>

                {formVisibilityTarget === 'SELECTED_RESELLERS' && (
                  <div className="pt-2 space-y-2">
                    <div className="text-[11px] font-semibold text-slate-600">
                      {isBn ? 'সেলার নির্বাচন করুন:' : 'Choose Sellers:'}
                    </div>
                    <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-2.5 rounded-xl border border-slate-200">
                      {resellersList.map((reseller) => (
                        <label
                          key={reseller.uid}
                          className="flex items-center justify-between p-2 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={formTargetResellerIds.includes(reseller.uid)}
                              onChange={() => toggleResellerSelection(reseller.uid)}
                              className="rounded text-slate-900 focus:ring-slate-900"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-800 truncate">
                                {reseller.fullName}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {reseller.email}
                              </div>
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer Buttons */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="h-10 px-4 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  data-testid="save-tutorial-submit-btn"
                  className="h-10 px-5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-2xs transition cursor-pointer"
                >
                  {editingTutorial
                    ? isBn
                      ? 'আপডেট ও সিঙ্ক করুন'
                      : 'Update & Sync'
                    : isBn
                    ? 'সেভ ও সিঙ্ক করুন'
                    : 'Save & Sync Tutorial'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
