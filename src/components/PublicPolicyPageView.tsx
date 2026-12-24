import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  RotateCcw,
  Truck,
  HelpCircle,
  Loader2,
  AlertCircle,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';
import { ZavoraLogo } from './ZavoraLogo';

interface PolicyRecord {
  slug: string;
  titleBn: string;
  titleEn: string;
  contentBn: string;
  updatedAt?: string;
}

interface BrandRecord {
  brandName: string;
  brandNameBn: string;
  taglineBn?: string;
  logoUrl?: string;
  hotline?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
}

interface PublicPolicyPageViewProps {
  slug: string;
  onSelectSlug: (slug: string) => void;
  onBackHome: () => void;
}

const SLUG_ICONS: Record<string, React.ReactNode> = {
  privacy: <ShieldCheck className="w-4 h-4" />,
  terms: <FileText className="w-4 h-4" />,
  'return-refund': <RotateCcw className="w-4 h-4" />,
  delivery: <Truck className="w-4 h-4" />,
  faq: <HelpCircle className="w-4 h-4" />,
};

export const PublicPolicyPageView: React.FC<PublicPolicyPageViewProps> = ({
  slug,
  onSelectSlug,
  onBackHome,
}) => {
  const [policies, setPolicies] = useState<PolicyRecord[]>([]);
  const [brand, setBrand] = useState<BrandRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [pRes, bRes] = await Promise.all([
          fetch('/api/public/policies'),
          fetch('/api/public/brand'),
        ]);
        if (!pRes.ok) throw new Error('নীতিমালা লোড করা যায়নি।');
        const pData = await pRes.json();
        const bData = bRes.ok ? await bRes.json() : null;
        if (!cancelled) {
          setPolicies(Array.isArray(pData.policies) ? pData.policies : []);
          if (bData?.brand) setBrand(bData.brand);
        }
      } catch (err: any) {
        if (!cancelled) setError(err?.message || 'নীতিমালা লোড করতে সমস্যা হয়েছে।');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const activePolicy = policies.find((p) => p.slug === slug) || policies[0] || null;

  useEffect(() => {
    if (activePolicy) {
      const bName = brand?.brandName || 'ZAVORA Express';
      document.title = `${activePolicy.titleBn} | ${bName}`;
    }
  }, [activePolicy, brand]);

  const paragraphs = (activePolicy?.contentBn || '')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-[#990000] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>মার্কেটপ্লেসে ফিরুন</span>
          </button>
          <div className="flex items-center gap-2">
            <ZavoraLogo variant="compact" />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 sm:py-10 space-y-6">
        {/* Policy Navigation Pills */}
        {policies.length > 0 && (
          <nav
            aria-label="নীতিমালা তালিকা"
            className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
          >
            {policies.map((pol) => {
              const isActive = activePolicy?.slug === pol.slug;
              return (
                <button
                  key={pol.slug}
                  type="button"
                  onClick={() => onSelectSlug(pol.slug)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#990000] text-white border-[#990000]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {SLUG_ICONS[pol.slug] || <FileText className="w-4 h-4" />}
                  <span>{pol.titleBn}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Content Card */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 sm:p-8">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#990000]" />
              <p className="text-sm">নীতিমালা লোড হচ্ছে...</p>
            </div>
          ) : error ? (
            <div className="py-12 flex flex-col items-center text-center gap-3">
              <AlertCircle className="w-8 h-8 text-rose-600" />
              <p className="text-sm text-slate-700">{error}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-[#990000] text-white text-sm font-semibold hover:bg-[#7f0000] cursor-pointer"
              >
                আবার চেষ্টা করুন
              </button>
            </div>
          ) : !activePolicy ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              এই মুহূর্তে কোনো নীতিমালা পাওয়া যায়নি।
            </div>
          ) : (
            <article className="space-y-6">
              <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-[#111827]">
                    {activePolicy.titleBn}
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    {brand?.brandNameBn || 'জাভোরা এক্সপ্রেস'} ({brand?.brandName || 'ZAVORA Express'}) — {activePolicy.titleEn}
                  </p>
                </div>
                {activePolicy.updatedAt && (
                  <span className="text-xs text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1 rounded-lg w-fit">
                    সর্বশেষ আপডেট: {new Date(activePolicy.updatedAt).toLocaleDateString('en-GB')}
                  </span>
                )}
              </div>

              <div className="space-y-4 text-sm sm:text-[15px] leading-relaxed text-slate-700">
                {paragraphs.map((block, idx) => {
                  const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
                  if (lines.length === 1 && (lines[0].startsWith('#') || lines[0].endsWith(':'))) {
                    return (
                      <h2
                        key={idx}
                        className="text-base font-bold text-[#111827] pt-2"
                      >
                        {lines[0].replace(/^#+\s*/, '')}
                      </h2>
                    );
                  }
                  return (
                    <div key={idx} className="space-y-1.5">
                      {lines.map((line, lineIdx) => {
                        if (/^[-•*]\s+/.test(line)) {
                          return (
                            <p key={lineIdx} className="pl-4 relative before:content-['•'] before:absolute before:left-1 before:text-[#990000]">
                              {line.replace(/^[-•*]\s+/, '')}
                            </p>
                          );
                        }
                        if (/^\d+\.\s+/.test(line) && line.length < 110) {
                          return (
                            <h3 key={lineIdx} className="font-bold text-[#111827] pt-1">
                              {line}
                            </h3>
                          );
                        }
                        return <p key={lineIdx}>{line}</p>;
                      })}
                    </div>
                  );
                })}
              </div>
            </article>
          )}
        </div>

        {/* Support Info Card (only shows populated real values) */}
        {(brand?.hotline || brand?.email || brand?.address) && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            {brand.hotline && (
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#990000] mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">হটলাইন</div>
                  <div className="font-semibold text-[#111827]">{brand.hotline}</div>
                </div>
              </div>
            )}
            {brand.email && (
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#990000] mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">ইমেইল</div>
                  <div className="font-semibold text-[#111827] break-all">{brand.email}</div>
                </div>
              </div>
            )}
            {brand.address && (
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#990000] mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">ঠিকানা</div>
                  <div className="font-semibold text-[#111827]">{brand.address}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-5 px-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {brand?.brandName || 'ZAVORA Express'} — সর্বস্বত্ব সংরক্ষিত।
      </footer>
    </div>
  );
};
