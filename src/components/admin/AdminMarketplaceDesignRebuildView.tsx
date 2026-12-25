import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Eye,
  Layout,
  Palette,
  Plus,
  Save,
  Settings2,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_MARKETPLACE_DESIGN,
  MarketplaceFooterCmsConfig,
  MarketplaceHeroSlideItem,
  sanitizeMarketplaceDesign,
} from '../../utils/businessRules';
import { AdminResellerHomeConfigPanel } from '../AdminResellerHomeConfigPanel';
import { AdminMarketplaceDesignView } from '../AdminMarketplaceDesignView';
import { MarketplaceModulePreviewRenderer } from '../MarketplaceModulePreviewRenderer';

interface AdminMarketplaceDesignRebuildViewProps {
  lang: 'en' | 'bn';
  token: string;
  footerCmsDraft: MarketplaceFooterCmsConfig;
  setFooterCmsDraft: React.Dispatch<React.SetStateAction<MarketplaceFooterCmsConfig>>;
  savingFooterCms: boolean;
  onSaveAndPublish: (customPayload?: MarketplaceFooterCmsConfig) => Promise<void>;
}

type DesignSubTab = 'HERO' | 'MODULES' | 'FOOTER' | 'RESELLER_HOME';

const SOCIAL_FIELDS: Array<{ key: keyof MarketplaceFooterCmsConfig['socialLinks']; label: string; placeholder: string }> = [
  { key: 'facebook', label: 'ফেসবুক পেজ লিংক', placeholder: 'https://facebook.com/yourpage' },
  { key: 'instagram', label: 'ইনস্টাগ্রাম লিংক', placeholder: 'https://instagram.com/yourpage' },
  { key: 'youtube', label: 'ইউটিউব চ্যানেল লিংক', placeholder: 'https://youtube.com/@yourchannel' },
  { key: 'whatsapp', label: 'হোয়াটসঅ্যাপ নম্বর বা লিংক', placeholder: 'https://wa.me/8801XXXXXXXXX' },
  { key: 'tiktok', label: 'টিকটক লিংক', placeholder: 'https://tiktok.com/@yourpage' },
  { key: 'linkedin', label: 'লিঙ্কডইন লিংক', placeholder: 'https://linkedin.com/company/yourpage' },
];

export const AdminMarketplaceDesignRebuildView: React.FC<AdminMarketplaceDesignRebuildViewProps> = ({
  lang,
  token,
  footerCmsDraft,
  setFooterCmsDraft,
  savingFooterCms,
  onSaveAndPublish,
}) => {
  const [subTab, setSubTab] = useState<DesignSubTab>('HERO');
  const [showAdvancedEditor, setShowAdvancedEditor] = useState(false);
  const [selectedSlideIdx, setSelectedSlideIdx] = useState(0);

  const design = useMemo(() => sanitizeMarketplaceDesign(footerCmsDraft.design || DEFAULT_MARKETPLACE_DESIGN), [footerCmsDraft.design]);

  const updateDesign = (updater: (prev: typeof design) => typeof design) => {
    setFooterCmsDraft((prev) => {
      const current = sanitizeMarketplaceDesign(prev.design || DEFAULT_MARKETPLACE_DESIGN);
      return { ...prev, design: updater(current) };
    });
  };

  const slides = design.hero.slides || [];
  const safeSlideIdx = Math.min(selectedSlideIdx, Math.max(0, slides.length - 1));
  const currentSlide = slides[safeSlideIdx];

  const handleUpdateSlide = (idx: number, patch: Partial<MarketplaceHeroSlideItem>) => {
    updateDesign((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        slides: prev.hero.slides.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
      },
    }));
  };

  const handleAddSlide = () => {
    const newSlide: MarketplaceHeroSlideItem = {
      id: `hero_slide_${Date.now()}`,
      enabled: true,
      badgeText: '',
      titleEn: 'New Campaign Banner',
      titleBn: 'নতুন ক্যাম্পেইন ব্যানার',
      subtitleEn: '',
      subtitleBn: '',
      buttonTextEn: 'Shop Now',
      buttonTextBn: 'এখনই দেখুন',
      buttonLink: '/marketplace',
      desktopImageUrl: '',
      mobileImageUrl: '',
      bgColor: '#990000',
      textColor: '#FFFFFF',
      textAlign: 'left',
      imagePosition: 'right',
      displayMode: 'TEXT_AND_IMAGE',
      order: slides.length + 1,
    };
    updateDesign((prev) => ({
      ...prev,
      hero: { ...prev.hero, slides: [...prev.hero.slides, newSlide] },
    }));
    setSelectedSlideIdx(slides.length);
  };

  const handleRemoveSlide = (idx: number) => {
    if (slides.length <= 1) return;
    updateDesign((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        slides: prev.hero.slides.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i + 1 })),
      },
    }));
    setSelectedSlideIdx(Math.max(0, idx - 1));
  };

  const handleMoveSection = (idx: number, dir: -1 | 1) => {
    updateDesign((prev) => {
      const next = [...prev.bodySections];
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return {
        ...prev,
        bodySections: next.map((sec, i) => ({ ...sec, order: i + 1 })),
      };
    });
  };

  const emptyContactWarnings = useMemo(() => {
    const missing: string[] = [];
    if (!footerCmsDraft.supportPhone?.trim()) missing.push('সাপোর্ট ফোন নম্বর');
    if (!footerCmsDraft.supportEmail?.trim()) missing.push('সাপোর্ট ইমেইল');
    if (!footerCmsDraft.headquartersAddressBn?.trim()) missing.push('অফিস ঠিকানা');
    return missing;
  }, [footerCmsDraft]);

  if (showAdvancedEditor) {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">উন্নত মার্কেটপ্লেস ডিজাইন এডিটর</h2>
            <p className="text-xs text-slate-500">পণ্য কার্ড, টাইপোগ্রাফি, পলিসি ডকুমেন্ট ও গভীর সেটিংস এখান থেকে পরিবর্তন করুন।</p>
          </div>
          <button
            type="button"
            onClick={() => setShowAdvancedEditor(false)}
            className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            সহজ ভিউতে ফিরুন
          </button>
        </div>
        <AdminMarketplaceDesignView
          lang={lang}
          footerCmsDraft={footerCmsDraft}
          setFooterCmsDraft={setFooterCmsDraft}
          savingFooterCms={savingFooterCms}
          onSaveAndPublish={onSaveAndPublish}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Palette className="w-5 h-5 text-[#990000]" />
            মার্কেটপ্লেস ডিজাইন
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            ব্যানার, হোমপেজ মডিউল, ফুটার ও সোশ্যাল লিংক লাইভ প্রিভিউসহ সম্পাদনা করুন।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdvancedEditor(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5" />
            উন্নত এডিটর
          </button>
          <button
            type="button"
            disabled={savingFooterCms}
            onClick={() => onSaveAndPublish()}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {savingFooterCms ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ ও প্রকাশ করুন'}
          </button>
        </div>
      </div>

      {/* Clean Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'HERO', label: 'হিরো ও ব্যানার', icon: Sparkles },
            { id: 'MODULES', label: 'হোমপেজ মডিউল', icon: Layout },
            { id: 'FOOTER', label: 'ফুটার ও সোশ্যাল লিংক', icon: Share2 },
            { id: 'RESELLER_HOME', label: 'রিসেলার হোম কনফিগ', icon: Settings2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {subTab === 'RESELLER_HOME' ? (
        <AdminResellerHomeConfigPanel token={token} />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left Editor Panel */}
          <div className="xl:col-span-6 space-y-4">
            {subTab === 'HERO' && (
              <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">হিরো ব্যানার স্লাইড</h3>
                  <button
                    type="button"
                    onClick={handleAddSlide}
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    নতুন স্লাইড
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSlideIdx(idx)}
                      className={`h-8 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                        safeSlideIdx === idx
                          ? 'bg-[#990000] text-white border-[#990000]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      স্লাইড {idx + 1} {!s.enabled ? '(বন্ধ)' : ''}
                    </button>
                  ))}
                </div>

                {currentSlide && (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={currentSlide.enabled}
                          onChange={(e) => handleUpdateSlide(safeSlideIdx, { enabled: e.target.checked })}
                          className="rounded border-slate-300 text-[#990000]"
                        />
                        এই ব্যানারটি চালু রাখুন
                      </label>
                      {slides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSlide(safeSlideIdx)}
                          className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          স্লাইড সরান
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">শিরোনাম (বাংলা)</label>
                        <input
                          type="text"
                          value={currentSlide.titleBn}
                          onChange={(e) => handleUpdateSlide(safeSlideIdx, { titleBn: e.target.value })}
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">শিরোনাম (ইংরেজি)</label>
                        <input
                          type="text"
                          value={currentSlide.titleEn}
                          onChange={(e) => handleUpdateSlide(safeSlideIdx, { titleEn: e.target.value })}
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">সাবটাইটেল (বাংলা)</label>
                      <input
                        type="text"
                        value={currentSlide.subtitleBn}
                        onChange={(e) => handleUpdateSlide(safeSlideIdx, { subtitleBn: e.target.value })}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">বাটনের লেখা (বাংলা)</label>
                        <input
                          type="text"
                          value={currentSlide.buttonTextBn}
                          onChange={(e) => handleUpdateSlide(safeSlideIdx, { buttonTextBn: e.target.value })}
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">বাটনের লিংক</label>
                        <input
                          type="text"
                          value={currentSlide.buttonLink}
                          onChange={(e) => handleUpdateSlide(safeSlideIdx, { buttonLink: e.target.value })}
                          placeholder="/marketplace"
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">ব্যানার ছবির URL (ঐচ্ছিক)</label>
                      <input
                        type="text"
                        value={currentSlide.desktopImageUrl}
                        onChange={(e) => handleUpdateSlide(safeSlideIdx, { desktopImageUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">ব্যাকগ্রাউন্ড রঙ</label>
                        <input
                          type="color"
                          value={currentSlide.bgColor || '#990000'}
                          onChange={(e) => handleUpdateSlide(safeSlideIdx, { bgColor: e.target.value })}
                          className="w-full h-9 rounded-lg border border-slate-300 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">লেখার রঙ</label>
                        <input
                          type="color"
                          value={currentSlide.textColor || '#FFFFFF'}
                          onChange={(e) => handleUpdateSlide(safeSlideIdx, { textColor: e.target.value })}
                          className="w-full h-9 rounded-lg border border-slate-300 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {subTab === 'MODULES' && (
              <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">হোমপেজ মডিউল বিন্যাস</h3>
                  <p className="text-xs text-slate-500">কোন সেকশন চালু থাকবে ও কোন ক্রমে দেখাবে তা নিয়ন্ত্রণ করুন।</p>
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {design.bodySections.map((sec, idx) => (
                    <div key={sec.id} className="p-3 bg-white flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={sec.enabled}
                          onChange={(e) =>
                            updateDesign((prev) => ({
                              ...prev,
                              bodySections: prev.bodySections.map((s) =>
                                s.id === sec.id ? { ...s, enabled: e.target.checked } : s
                              ),
                            }))
                          }
                          className="rounded border-slate-300 text-[#990000] shrink-0"
                        />
                        <input
                          type="text"
                          value={sec.titleBn}
                          onChange={(e) =>
                            updateDesign((prev) => ({
                              ...prev,
                              bodySections: prev.bodySections.map((s) =>
                                s.id === sec.id ? { ...s, titleBn: e.target.value } : s
                              ),
                            }))
                          }
                          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-slate-200 text-xs font-medium"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label="উপরে নিন"
                          onClick={() => handleMoveSection(idx, -1)}
                          className="h-8 w-8 rounded-lg border border-slate-200 inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === design.bodySections.length - 1}
                          aria-label="নিচে নিন"
                          onClick={() => handleMoveSection(idx, 1)}
                          className="h-8 w-8 rounded-lg border border-slate-200 inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {subTab === 'FOOTER' && (
              <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-5">
                {emptyContactWarnings.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 flex items-start gap-2 text-xs text-amber-800">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      ফুটারে এই তথ্যগুলো খালি আছে: <strong>{emptyContactWarnings.join(', ')}</strong>। খালি থাকলে সাইটে কোনো ভুয়া তথ্য দেখানো হবে না।
                    </span>
                  </div>
                )}

                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">ব্র্যান্ড ও যোগাযোগের তথ্য</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">ট্যাগলাইন (বাংলা)</label>
                      <input
                        type="text"
                        value={footerCmsDraft.brandTaglineBn}
                        onChange={(e) => setFooterCmsDraft((p) => ({ ...p, brandTaglineBn: e.target.value }))}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">ট্যাগলাইন (ইংরেজি)</label>
                      <input
                        type="text"
                        value={footerCmsDraft.brandTaglineEn}
                        onChange={(e) => setFooterCmsDraft((p) => ({ ...p, brandTaglineEn: e.target.value }))}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">সংক্ষিপ্ত পরিচিতি (বাংলা)</label>
                    <textarea
                      rows={3}
                      value={footerCmsDraft.aboutDescriptionBn}
                      onChange={(e) => setFooterCmsDraft((p) => ({ ...p, aboutDescriptionBn: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">সাপোর্ট ফোন নম্বর</label>
                      <input
                        type="text"
                        value={footerCmsDraft.supportPhone}
                        onChange={(e) => setFooterCmsDraft((p) => ({ ...p, supportPhone: e.target.value }))}
                        placeholder="01XXXXXXXXX"
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">সাপোর্ট ইমেইল</label>
                      <input
                        type="email"
                        value={footerCmsDraft.supportEmail}
                        onChange={(e) => setFooterCmsDraft((p) => ({ ...p, supportEmail: e.target.value }))}
                        placeholder="support@yourdomain.com"
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">অফিস ঠিকানা (বাংলা)</label>
                    <input
                      type="text"
                      value={footerCmsDraft.headquartersAddressBn}
                      onChange={(e) => setFooterCmsDraft((p) => ({ ...p, headquartersAddressBn: e.target.value }))}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">কপিরাইট লেখা (বাংলা)</label>
                    <input
                      type="text"
                      value={footerCmsDraft.copyrightTextBn}
                      onChange={(e) => setFooterCmsDraft((p) => ({ ...p, copyrightTextBn: e.target.value }))}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900">সোশ্যাল মিডিয়া লিংক</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SOCIAL_FIELDS.map((field) => (
                      <div key={field.key}>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">{field.label}</label>
                        <input
                          type="url"
                          value={footerCmsDraft.socialLinks?.[field.key] || ''}
                          onChange={(e) =>
                            setFooterCmsDraft((p) => ({
                              ...p,
                              socialLinks: {
                                ...p.socialLinks,
                                [field.key]: e.target.value,
                              },
                            }))
                          }
                          placeholder={field.placeholder}
                          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Live Preview Panel */}
          <div className="xl:col-span-6 bg-white rounded-xl border border-slate-200 overflow-hidden sticky top-4">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#990000]" />
                লাইভ প্রিভিউ
              </span>
              <span className="text-[11px] text-slate-500">
                {subTab === 'HERO' ? 'হিরো ব্যানার' : subTab === 'MODULES' ? 'হোমপেজ মডিউল' : 'ফুটার ও সোশ্যাল'}
              </span>
            </div>
            <div className="p-3 overflow-x-auto">
              <MarketplaceModulePreviewRenderer
                mode={subTab === 'HERO' ? 'HERO' : subTab === 'MODULES' ? 'BODY_SECTIONS' : 'FOOTER'}
                design={design}
                footerCms={footerCmsDraft}
                lang="bn"
                previewDevice="DESKTOP"
                selectedHeroSlideIdx={safeSlideIdx}
                onSelectHeroSlideIdx={setSelectedSlideIdx}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
