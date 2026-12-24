import React, { useState, useEffect, useCallback } from 'react';
import { Save, Plus, Trash2, Megaphone, Image as ImageIcon } from 'lucide-react';
import {
  ResellerHomeBannerItem,
  ResellerHomeConfigPayload,
  RESELLER_HOME_DEFAULT_CONFIG,
} from '../utils/businessRules';

interface AdminResellerHomeConfigPanelProps {
  token: string;
}

export const AdminResellerHomeConfigPanel: React.FC<AdminResellerHomeConfigPanelProps> = ({
  token,
}) => {
  const [config, setConfig] = useState<ResellerHomeConfigPayload>(RESELLER_HOME_DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/reseller-home-config', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'কনফিগ লোড করা যায়নি।');
      if (data.config) setConfig(data.config);
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message || 'কনফিগ লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/reseller-home-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(config),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'সেভ করা যায়নি।');
      if (data.config) setConfig(data.config);
      setNotice({ type: 'success', text: 'রিসেলার হোম ব্যানার ও নোটিশ সেভ হয়েছে।' });
    } catch (err: any) {
      setNotice({ type: 'error', text: err.message || 'সেভ করা যায়নি।' });
    } finally {
      setSaving(false);
    }
  };

  const updateBanner = (idx: number, patch: Partial<ResellerHomeBannerItem>) => {
    setConfig((prev) => ({
      ...prev,
      heroBanners: prev.heroBanners.map((b, i) => (i === idx ? { ...b, ...patch } : b)),
    }));
  };

  const addBanner = () => {
    setConfig((prev) => ({
      ...prev,
      heroBanners: [
        ...prev.heroBanners,
        {
          id: `banner-${Date.now()}`,
          title: '',
          subtitle: '',
          imageUrl: '',
          linkUrl: '',
        },
      ],
    }));
  };

  const removeBanner = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      heroBanners: prev.heroBanners.filter((_, i) => i !== idx),
    }));
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 text-xs text-slate-500">
        রিসেলার হোম কনফিগারেশন লোড হচ্ছে...
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      data-testid="admin-reseller-home-config-panel"
      className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#990000]" />
            রিসেলার হোম ব্যানার, নোটিশ ও লিংক
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            রিসেলার ড্যাশবোর্ডের হোম স্লাইডার, নোটিশ বার ও সোশ্যাল লিংক এখান থেকে পরিবর্তন করুন।
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          data-testid="admin-save-reseller-home-btn"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
        </button>
      </div>

      {notice && (
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Notice Text */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">নোটিশ বার</label>
        <input
          type="text"
          value={config.noticeText}
          onChange={(e) => setConfig((p) => ({ ...p, noticeText: e.target.value }))}
          placeholder="রিসেলারদের জন্য জরুরি ঘোষণা লিখুন..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm"
        />
      </div>

      {/* Hero Banners */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <ImageIcon className="w-4 h-4 text-slate-500" />
            হিরো স্লাইডার ব্যানার ({config.heroBanners.length})
          </div>
          {config.heroBanners.length < 6 && (
            <button
              type="button"
              onClick={addBanner}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              ব্যানার যোগ করুন
            </button>
          )}
        </div>
        <div className="space-y-3">
          {config.heroBanners.map((b, idx) => (
            <div key={b.id || idx} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-600">ব্যানার #{idx + 1}</span>
                {config.heroBanners.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeBanner(idx)}
                    className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                    aria-label="মুছে ফেলুন"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={b.title}
                  onChange={(e) => updateBanner(idx, { title: e.target.value })}
                  placeholder="শিরোনাম"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                />
                <input
                  type="text"
                  value={b.imageUrl}
                  onChange={(e) => updateBanner(idx, { imageUrl: e.target.value })}
                  placeholder="ছবির লিংক (https://...)"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono"
                />
                <input
                  type="text"
                  value={b.subtitle}
                  onChange={(e) => updateBanner(idx, { subtitle: e.target.value })}
                  placeholder="সংক্ষিপ্ত বিবরণ"
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:col-span-2"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">কল সেন্টার লিংক</label>
          <input
            type="text"
            value={config.callCenterUrl}
            onChange={(e) => setConfig((p) => ({ ...p, callCenterUrl: e.target.value }))}
            placeholder="https://..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Facebook লিংক</label>
          <input
            type="text"
            value={config.facebookUrl}
            onChange={(e) => setConfig((p) => ({ ...p, facebookUrl: e.target.value }))}
            placeholder="https://facebook.com/..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">YouTube লিংক</label>
          <input
            type="text"
            value={config.youtubeUrl}
            onChange={(e) => setConfig((p) => ({ ...p, youtubeUrl: e.target.value }))}
            placeholder="https://youtube.com/..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Telegram লিংক</label>
          <input
            type="text"
            value={config.telegramUrl}
            onChange={(e) => setConfig((p) => ({ ...p, telegramUrl: e.target.value }))}
            placeholder="https://t.me/..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
          />
        </div>
      </div>

      {/* Campaign Banner */}
      <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">ক্যাম্পেইন শিরোনাম</label>
          <input
            type="text"
            value={config.campaignBannerTitle}
            onChange={(e) => setConfig((p) => ({ ...p, campaignBannerTitle: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">ক্যাম্পেইন ছবির লিংক</label>
          <input
            type="text"
            value={config.campaignBannerImageUrl}
            onChange={(e) => setConfig((p) => ({ ...p, campaignBannerImageUrl: e.target.value }))}
            placeholder="https://..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">ক্যাম্পেইন বিবরণ</label>
          <input
            type="text"
            value={config.campaignBannerSubtitle}
            onChange={(e) => setConfig((p) => ({ ...p, campaignBannerSubtitle: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
      </div>
    </form>
  );
};
