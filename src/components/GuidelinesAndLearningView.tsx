import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  BookOpen,
  GraduationCap,
  Search,
  CheckCircle2,
  Circle,
  Play,
  FileText,
  Loader2,
  Clock,
} from 'lucide-react';
import {
  GUIDELINE_CATEGORIES,
  getGuidelineCategoryLabelBn,
} from '../utils/businessRules';
import { CleanBrandingVideoPlayer } from './CleanBrandingVideoPlayer';

interface GuidelinesAndLearningViewProps {
  apiPrefix: '/api/reseller' | '/api/seller';
  token: string;
  initialMode: 'guidelines' | 'learning';
}

interface GuidelineItem {
  id: number;
  titleBn: string;
  category: string;
  categoryLabelBn?: string;
  contentBn: string;
  videoUrl?: string | null;
}

interface LearningEntry {
  id: number;
  titleBn: string;
  category: string;
  itemType: 'VIDEO' | 'ARTICLE';
  descriptionBn: string;
  videoUrl?: string | null;
  durationText?: string | null;
  isWatched: boolean;
}

export const GuidelinesAndLearningView: React.FC<GuidelinesAndLearningViewProps> = ({
  apiPrefix,
  token,
  initialMode,
}) => {
  const [mode, setMode] = useState<'guidelines' | 'learning'>(initialMode);
  const [loading, setLoading] = useState(true);

  // Guidelines
  const [guidelines, setGuidelines] = useState<GuidelineItem[]>([]);
  const [guideSearch, setGuideSearch] = useState('');
  const [guideCat, setGuideCat] = useState('ALL');
  const [selectedGuide, setSelectedGuide] = useState<GuidelineItem | null>(null);

  // Learning
  const [learning, setLearning] = useState<LearningEntry[]>([]);
  const [learnCat, setLearnCat] = useState('ALL');
  const [selectedLesson, setSelectedLesson] = useState<LearningEntry | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [gRes, lRes] = await Promise.all([
        fetch(`${apiPrefix}/guidelines`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${apiPrefix}/learning`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const gJson = await gRes.json();
      const lJson = await lRes.json();
      if (gRes.ok) {
        const list = Array.isArray(gJson.guidelines) ? gJson.guidelines : [];
        setGuidelines(list);
        if (list.length > 0) setSelectedGuide((prev) => prev || list[0]);
      }
      if (lRes.ok) {
        const list = Array.isArray(lJson.items) ? lJson.items : [];
        setLearning(list);
        if (list.length > 0) setSelectedLesson((prev) => prev || list[0]);
      }
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredGuidelines = useMemo(() => {
    const q = guideSearch.trim().toLowerCase();
    return guidelines.filter((g) => {
      if (guideCat !== 'ALL' && g.category !== guideCat) return false;
      if (q) {
        const hay = `${g.titleBn} ${g.contentBn} ${getGuidelineCategoryLabelBn(g.category)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [guidelines, guideCat, guideSearch]);

  const learningCategories = useMemo(() => {
    const set = new Set<string>();
    for (const l of learning) set.add(l.category);
    return ['ALL', ...Array.from(set)];
  }, [learning]);

  const filteredLearning = useMemo(
    () => learning.filter((l) => learnCat === 'ALL' || l.category === learnCat),
    [learning, learnCat]
  );

  const watchedCount = useMemo(
    () => learning.filter((l) => l.isWatched).length,
    [learning]
  );

  const progressPct = learning.length > 0 ? Math.round((watchedCount / learning.length) * 100) : 0;

  const handleToggleWatched = async (item: LearningEntry) => {
    setTogglingId(item.id);
    try {
      const res = await fetch(`${apiPrefix}/learning/${item.id}/toggle-watched`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) return;
      setLearning((prev) =>
        prev.map((l) => (l.id === item.id ? { ...l, isWatched: Boolean(json.isWatched) } : l))
      );
      setSelectedLesson((prev) =>
        prev && prev.id === item.id ? { ...prev, isWatched: Boolean(json.isWatched) } : prev
      );
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div data-testid="guidelines-learning-view" className="space-y-4 sm:space-y-5">
      {/* Header + Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">
            {mode === 'guidelines' ? 'সেলস গাইডলাইন' : 'লার্নিং'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {mode === 'guidelines'
              ? 'কীভাবে বিক্রি করবেন, ডেলিভারি ও রিটার্ন নিয়ম এবং লাভ বাড়ানোর নির্দেশিকা।'
              : 'ভিডিও ও আর্টিকেল দেখে আপনার সেলস স্কিল উন্নত করুন ও প্রগ্রেস সংরক্ষণ করুন।'}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setMode('guidelines')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
              mode === 'guidelines'
                ? 'bg-white text-[#990000] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>সেলস গাইডলাইন</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('learning')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
              mode === 'learning'
                ? 'bg-white text-[#990000] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>লার্নিং</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>লোড হচ্ছে...</span>
        </div>
      ) : mode === 'guidelines' ? (
        <div className="space-y-4">
          {/* Search + Category filter */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid="guideline-search-input"
                value={guideSearch}
                onChange={(e) => setGuideSearch(e.target.value)}
                placeholder="গাইডলাইন খুঁজুন..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#990000]/20 focus:border-[#990000]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setGuideCat('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  guideCat === 'ALL'
                    ? 'bg-[#990000] text-white border-[#990000]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                সবগুলো
              </button>
              {GUIDELINE_CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setGuideCat(c.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    guideCat === c.key
                      ? 'bg-[#990000] text-white border-[#990000]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {c.labelBn}
                </button>
              ))}
            </div>
          </div>

          {filteredGuidelines.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-700">
                কোনো গাইডলাইন পাওয়া যায়নি
              </div>
              <p className="text-xs text-slate-500">
                অ্যাডমিন গাইডলাইন প্রকাশ করলে এখানে দেখা যাবে।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 space-y-2.5">
                {filteredGuidelines.map((g) => {
                  const isActive = selectedGuide?.id === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGuide(g)}
                      className={`w-full text-left p-4 rounded-xl border transition cursor-pointer space-y-1 ${
                        isActive
                          ? 'bg-rose-50/60 border-[#990000]/40'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-[11px] font-semibold text-[#990000]">
                        {g.categoryLabelBn || getGuidelineCategoryLabelBn(g.category)}
                      </div>
                      <div className="text-sm font-bold text-slate-900">{g.titleBn}</div>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                {selectedGuide ? (
                  <>
                    <div>
                      <span className="inline-block text-[11px] font-bold text-[#990000] bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
                        {selectedGuide.categoryLabelBn ||
                          getGuidelineCategoryLabelBn(selectedGuide.category)}
                      </span>
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-2">
                        {selectedGuide.titleBn}
                      </h2>
                    </div>
                    {selectedGuide.videoUrl && (
                      <CleanBrandingVideoPlayer
                        videoUrl={selectedGuide.videoUrl}
                        title={selectedGuide.titleBn}
                        aspectRatio="video"
                      />
                    )}
                    <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {selectedGuide.contentBn}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Progress Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-bold text-slate-800">আপনার শেখার অগ্রগতি</span>
              <span className="font-mono font-bold text-[#990000]">
                {watchedCount}/{learning.length} ({progressPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#990000] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Category filter */}
          {learningCategories.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {learningCategories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setLearnCat(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    learnCat === c
                      ? 'bg-[#990000] text-white border-[#990000]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {c === 'ALL' ? 'সবগুলো' : c}
                </button>
              ))}
            </div>
          )}

          {filteredLearning.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <GraduationCap className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-700">
                এখনো কোনো লার্নিং কনটেন্ট যুক্ত করা হয়নি
              </div>
              <p className="text-xs text-slate-500">
                অ্যাডমিন ভিডিও বা আর্টিকেল প্রকাশ করলে এখানে দেখা যাবে।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 space-y-2.5">
                {filteredLearning.map((item) => {
                  const isActive = selectedLesson?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedLesson(item)}
                      className={`w-full text-left p-4 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                        isActive
                          ? 'bg-rose-50/60 border-[#990000]/40'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                        {item.itemType === 'VIDEO' ? (
                          <Play className="w-4 h-4 text-[#990000]" />
                        ) : (
                          <FileText className="w-4 h-4 text-slate-600" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-slate-500">
                            {item.category}
                          </span>
                          {item.isWatched && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              <CheckCircle2 className="w-3 h-3" /> দেখা হয়েছে
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-bold text-slate-900 line-clamp-2">
                          {item.titleBn}
                        </div>
                        {item.durationText && (
                          <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {item.durationText}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                {selectedLesson ? (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-semibold text-[#990000]">
                          {selectedLesson.category}
                        </span>
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-1">
                          {selectedLesson.titleBn}
                        </h2>
                      </div>
                      <button
                        type="button"
                        data-testid="learning-toggle-watched-btn"
                        disabled={togglingId === selectedLesson.id}
                        onClick={() => handleToggleWatched(selectedLesson)}
                        className={`px-3.5 h-9 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                          selectedLesson.isWatched
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white border-slate-300 text-slate-700 hover:border-[#990000] hover:text-[#990000]'
                        }`}
                      >
                        {selectedLesson.isWatched ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                        <span>{selectedLesson.isWatched ? 'দেখা হয়েছে' : 'দেখা হয়েছে চিহ্ন দিন'}</span>
                      </button>
                    </div>

                    {selectedLesson.videoUrl && (
                      <CleanBrandingVideoPlayer
                        videoUrl={selectedLesson.videoUrl}
                        title={selectedLesson.titleBn}
                        aspectRatio="video"
                      />
                    )}

                    <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {selectedLesson.descriptionBn}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
