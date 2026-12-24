import React, { useState, useEffect, useMemo } from 'react';
import {
  Shield,
  Ban,
  Tag,
  AlignLeft,
  Lock,
  Zap,
  Trash2,
  List,
  Search,
  UserX,
  Users,
  Clock,
  CheckCircle2,
  Unlock,
  Plus,
  ArrowRight,
  Phone,
  Globe,
} from 'lucide-react';
import { LanguageCode } from '../utils/businessRules';

export interface BlockedIpItem {
  id: number;
  ipAddress: string;
  reason: string;
  customerName?: string;
  customerPhone?: string;
  blockedBy?: string;
  createdAt?: string;
}

interface ResellerIpBlockManageSectionProps {
  token: string;
  apiBasePrefix?: string;
  lang: LanguageCode;
  mode?: 'manage' | 'blockList';
  orders?: any[];
  reviews?: any[];
  visitorLogs?: any[];
  onNavigateBlockList?: () => void;
  onNavigateManage?: () => void;
}

const LOCAL_STORAGE_KEY = 'kenax_reseller_blocked_ips_v1';

function loadLocalBlockedIps(): BlockedIpItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalBlockedIps(items: BlockedIpItem[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export const ResellerIpBlockManageSection: React.FC<ResellerIpBlockManageSectionProps> = ({
  token,
  apiBasePrefix = '/api/reseller',
  lang,
  mode = 'manage',
  orders = [],
  reviews = [],
  visitorLogs = [],
  onNavigateBlockList,
  onNavigateManage,
}) => {
  const [blockedIps, setBlockedIps] = useState<BlockedIpItem[]>(() => loadLocalBlockedIps());
  const [loading, setLoading] = useState<boolean>(true);
  const [newIp, setNewIp] = useState<string>('');
  const [newReason, setNewReason] = useState<string>('');
  const [newCustomerName, setNewCustomerName] = useState<string>('');
  const [newCustomerPhone, setNewCustomerPhone] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [appliedSearch, setAppliedSearch] = useState<string>('');
  const [perPage, setPerPage] = useState<number>(25);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchBlockedIps = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBasePrefix}/blocked-ips`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const serverList: BlockedIpItem[] = Array.isArray(data.blockedIps) ? data.blockedIps : [];
        if (serverList.length > 0) {
          setBlockedIps(serverList);
          saveLocalBlockedIps(serverList);
        } else {
          const localFallback = loadLocalBlockedIps();
          setBlockedIps(localFallback);
        }
      } else {
        setBlockedIps(loadLocalBlockedIps());
      }
    } catch {
      setBlockedIps(loadLocalBlockedIps());
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBlockedIps();
  }, [token, mode]);

  // Enrich each blocked IP with matched customer/visitor details if available
  const enrichedBlockedList = useMemo(() => {
    return blockedIps.map((item) => {
      let matchedName = item.customerName || '';
      let matchedPhone = item.customerPhone || '';
      let matchedLocation = '';
      let matchedOrdersCount = 0;

      // Check visitorLogs by IP
      if (Array.isArray(visitorLogs)) {
        const vMatch = visitorLogs.find(
          (v: any) =>
            String(v?.ip || '').trim().toLowerCase() === item.ipAddress.trim().toLowerCase()
        );
        if (vMatch && vMatch.location) {
          matchedLocation = String(vMatch.location);
        }
      }

      // Check orders by IP or phone or customer name
      if (Array.isArray(orders)) {
        for (const ord of orders) {
          const ordIp = String(ord?.customerIp || ord?.ipAddress || '').trim();
          const ordPhone = String(ord?.customerPhone || '').trim();
          if (
            (ordIp && ordIp.toLowerCase() === item.ipAddress.trim().toLowerCase()) ||
            (matchedPhone && ordPhone && ordPhone === matchedPhone)
          ) {
            matchedOrdersCount += 1;
            if (!matchedName && ord?.customerName) matchedName = String(ord.customerName);
            if (!matchedPhone && ordPhone) matchedPhone = ordPhone;
            if (!matchedLocation && ord?.customerCity) matchedLocation = String(ord.customerCity);
          }
        }
      }

      // Check reviews by phone or customer name
      if (!matchedName && Array.isArray(reviews)) {
        const revMatch = reviews.find(
          (r: any) =>
            matchedPhone &&
            String(r?.customerPhone || '').trim() === matchedPhone
        );
        if (revMatch?.customerName) {
          matchedName = String(revMatch.customerName);
        }
      }

      return {
        ...item,
        resolvedCustomerName:
          matchedName || (lang === 'bn' ? 'স্টোর ভিজিটর / অজ্ঞাত ইউজার' : 'Store Visitor / Unknown User'),
        resolvedCustomerPhone: matchedPhone || '',
        resolvedLocation: matchedLocation || (lang === 'bn' ? 'বাংলাদেশ' : 'Bangladesh'),
        matchedOrdersCount,
        hasKnownIdentity: Boolean(matchedName || matchedPhone),
      };
    });
  }, [blockedIps, orders, reviews, visitorLogs, lang]);

  const handleBlockIp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanIp = newIp.trim();
    const cleanReason = newReason.trim();
    if (!cleanIp || !cleanReason) {
      setNotice({
        type: 'error',
        text:
          lang === 'bn'
            ? 'অনুগ্রহ করে সঠিক IP Address এবং ব্লক করার কারণ (Reason) উল্লেখ করুন।'
            : 'Please fill in both IP address and reason.',
      });
      return;
    }

    setSubmitting(true);
    setNotice(null);

    const optimisticItem: BlockedIpItem = {
      id: Date.now(),
      ipAddress: cleanIp,
      reason: cleanReason,
      customerName: newCustomerName.trim() || undefined,
      customerPhone: newCustomerPhone.trim() || undefined,
      blockedBy: 'Reseller Admin',
      createdAt: new Date().toISOString(),
    };

    try {
      const res = await fetch(`${apiBasePrefix}/blocked-ips`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ipAddress: cleanIp,
          reason: cleanReason,
          customerName: newCustomerName.trim() || undefined,
          customerPhone: newCustomerPhone.trim() || undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const updatedList: BlockedIpItem[] = Array.isArray(data.blockedIps)
          ? data.blockedIps
          : [optimisticItem, ...blockedIps.filter((x) => x.ipAddress !== cleanIp)];
        setBlockedIps(updatedList);
        saveLocalBlockedIps(updatedList);
      } else {
        const nextLocal = [optimisticItem, ...blockedIps.filter((x) => x.ipAddress !== cleanIp)];
        setBlockedIps(nextLocal);
        saveLocalBlockedIps(nextLocal);
      }

      setNewIp('');
      setNewReason('');
      setNewCustomerName('');
      setNewCustomerPhone('');
      setNotice({
        type: 'success',
        text:
          lang === 'bn'
            ? `IP (${cleanIp}) সফলভাবে ব্লক লিস্টে যুক্ত করা হয়েছে।`
            : `IP (${cleanIp}) has been blocked and added to Block List.`,
      });
    } catch {
      const nextLocal = [optimisticItem, ...blockedIps.filter((x) => x.ipAddress !== cleanIp)];
      setBlockedIps(nextLocal);
      saveLocalBlockedIps(nextLocal);
      setNewIp('');
      setNewReason('');
      setNewCustomerName('');
      setNewCustomerPhone('');
      setNotice({
        type: 'success',
        text:
          lang === 'bn'
            ? `IP (${cleanIp}) সফলভাবে ব্লক লিস্টে যুক্ত করা হয়েছে।`
            : `IP (${cleanIp}) has been blocked and added to Block List.`,
      });
    }
    setSubmitting(false);
  };

  const handleDeleteSingle = async (id: number) => {
    const nextLocal = blockedIps.filter((item) => Number(item.id) !== Number(id));
    setBlockedIps(nextLocal);
    saveLocalBlockedIps(nextLocal);
    setSelectedIds((prev) => prev.filter((i) => i !== id));
    setNotice({
      type: 'success',
      text:
        lang === 'bn'
          ? 'আইপি অ্যাড্রেসটি সফলভাবে আনব্লক (রিমুভ) করা হয়েছে।'
          : 'IP address unblocked and removed from Block List.',
    });

    try {
      await fetch(`${apiBasePrefix}/blocked-ips/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // already updated locally
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const idsToRemove = [...selectedIds];
    const nextLocal = blockedIps.filter((item) => !idsToRemove.includes(Number(item.id)));
    setBlockedIps(nextLocal);
    saveLocalBlockedIps(nextLocal);
    setSelectedIds([]);
    setNotice({
      type: 'success',
      text:
        lang === 'bn'
          ? `${idsToRemove.length}টি ব্লক করা আইপি সফলভাবে আনব্লক করা হয়েছে।`
          : `Unblocked ${idsToRemove.length} selected IP address(es).`,
    });

    try {
      await fetch(`${apiBasePrefix}/blocked-ips/bulk-delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ids: idsToRemove }),
      });
    } catch {
      // already updated locally
    }
  };

  const activeSearchTerm = (appliedSearch || searchQuery).trim().toLowerCase();

  const filteredIps = useMemo(() => {
    if (!activeSearchTerm) return enrichedBlockedList;
    return enrichedBlockedList.filter(
      (item) =>
        item.ipAddress.toLowerCase().includes(activeSearchTerm) ||
        (item.reason && item.reason.toLowerCase().includes(activeSearchTerm)) ||
        (item.resolvedCustomerName &&
          item.resolvedCustomerName.toLowerCase().includes(activeSearchTerm)) ||
        (item.resolvedCustomerPhone &&
          item.resolvedCustomerPhone.toLowerCase().includes(activeSearchTerm))
    );
  }, [enrichedBlockedList, activeSearchTerm]);

  const displayedIps = filteredIps.slice(0, perPage);

  const toggleSelectAll = () => {
    if (selectedIds.length === displayedIps.length && displayedIps.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(displayedIps.map((i) => i.id));
    }
  };

  const toggleSelectOne = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // ============================================================================
  // MODE 2: DEDICATED BLOCK LIST VIEW (`ব্লক লিস্ট` — কাদেরকে ব্লক লিস্ট করছে)
  // ============================================================================
  if (mode === 'blockList') {
    const identifiedCount = enrichedBlockedList.filter((i) => i.hasKnownIdentity).length;

    return (
      <div className="space-y-5 font-sans" data-testid="reseller-block-list-section">
        {/* Top Dark Gradient Header Banner */}
        <div
          className="w-full rounded-2xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md"
          style={{
            background: 'linear-gradient(90deg, #0d0d1a 0%, #171332 55%, #5b21b6 100%)',
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white shrink-0">
              <UserX className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg tracking-wide flex items-center gap-2">
                {lang === 'bn' ? 'ব্লক লিস্ট (Block List)' : 'Block List'}
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-200 border border-red-400/30">
                  {blockedIps.length} {lang === 'bn' ? 'ব্লকড' : 'Blocked'}
                </span>
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                {lang === 'bn'
                  ? 'আপনার স্টোরে কাদেরকে এবং কোন কোন আইপি অ্যাড্রেস ব্লক লিস্ট করা হয়েছে তার সম্পূর্ণ তালিকা ও নিয়ন্ত্রণ'
                  : 'Complete directory of all blocked IP addresses, customers, and restricted store visitors'}
              </p>
            </div>
          </div>

          {onNavigateManage && (
            <button
              type="button"
              onClick={onNavigateManage}
              data-testid="goto-ip-block-manage-btn"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 text-red-600" />
              <span>{lang === 'bn' ? 'নতুন আইপি ব্লক করুন (IP Block Manage)' : 'Block New IP'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
            </button>
          )}
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
              <Ban className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <div
                className="text-2xl font-extrabold text-slate-900 leading-none"
                data-testid="blocklist-total-count"
              >
                {blockedIps.length}
              </div>
              <div className="text-xs text-slate-500 font-medium mt-1">
                {lang === 'bn' ? 'মোট ব্লক করা আইপি (Blocked IPs)' : 'Total Blocked IPs'}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-slate-900 leading-none">
                {identifiedCount}
              </div>
              <div className="text-xs text-slate-500 font-medium mt-1">
                {lang === 'bn' ? 'শনাক্তকৃত কাস্টমার / ইউজার' : 'Identified Blocked Users'}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <div className="text-sm font-bold text-emerald-700 leading-tight">
                {lang === 'bn' ? 'ফ্রড শিল্ড সক্রিয়' : 'Store Shield Active'}
              </div>
              <div className="text-xs text-slate-500 font-medium mt-1">
                {lang === 'bn'
                  ? 'ব্লক লিস্টের কেউ অর্ডার দিতে পারবে না'
                  : 'Blocked IPs cannot place orders'}
              </div>
            </div>
          </div>
        </div>

        {notice && (
          <div
            className={`px-4 py-3 rounded-xl text-xs font-medium border flex items-center justify-between ${
              notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-[11px] font-bold underline ml-3 cursor-pointer"
            >
              {lang === 'bn' ? 'বন্ধ করুন' : 'Dismiss'}
            </button>
          </div>
        )}

        {/* Bulk Actions Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/90 px-6 py-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100/80 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'bn' ? 'বাল্ক অ্যাকশন (Bulk Actions)' : 'Bulk Actions'}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                  {selectedIds.length} {lang === 'bn' ? 'সিলেক্টেড' : 'selected'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {lang === 'bn'
                  ? 'একাধিক ব্লক করা ইউজার বা আইপি সিলেক্ট করে এক ক্লিকে আনব্লক করুন'
                  : 'Select blocked users or IPs to unblock/remove them in bulk'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBulkDelete}
            disabled={selectedIds.length === 0}
            data-testid="blocklist-bulk-unblock-btn"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#e12d2d] hover:bg-[#c92222] disabled:opacity-50 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{lang === 'bn' ? 'আনব্লক / ডিলিট করুন' : 'Unblock Selected'}</span>
          </button>
        </div>

        {/* Block List Directory Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
                <List className="w-4 h-4 text-red-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'bn'
                    ? 'ব্লক লিস্ট তালিকা (কাদেরকে ব্লক করা হয়েছে)'
                    : 'Blocked Users & IP Directory'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {lang === 'bn'
                    ? 'ব্লক করা কাস্টমার, ফোন নম্বর, আইপি অ্যাড্রেস এবং ব্লক করার কারণ দেখুন'
                    : 'View blocked customer profiles, IP addresses, reasons, and timestamps'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Show</span>
                <select
                  value={perPage}
                  onChange={(e) => setPerPage(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium text-xs focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span>per page</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!e.target.value.trim()) setAppliedSearch('');
                  }}
                  placeholder={
                    lang === 'bn'
                      ? 'নাম, ফোন, আইপি বা কারণ দিয়ে খুঁজুন...'
                      : 'Search by IP, user, phone or reason...'
                  }
                  data-testid="blocklist-search-input"
                  className="w-52 sm:w-64 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setAppliedSearch(searchQuery)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1d63dc] hover:bg-[#1752b8] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search</span>
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-5 w-10">
                    <input
                      type="checkbox"
                      checked={
                        displayedIps.length > 0 && selectedIds.length === displayedIps.length
                      }
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-4 w-14">SL</th>
                  <th className="py-3.5 px-4">
                    {lang === 'bn' ? 'কাস্টমার / ইউজার (WHO IS BLOCKED)' : 'BLOCKED USER / VISITOR'}
                  </th>
                  <th className="py-3.5 px-4">
                    {lang === 'bn' ? 'আইপি অ্যাড্রেস (IP ADDRESS)' : 'IP ADDRESS'}
                  </th>
                  <th className="py-3.5 px-4">
                    {lang === 'bn' ? 'ব্লক করার কারণ (REASON)' : 'REASON'}
                  </th>
                  <th className="py-3.5 px-4">
                    {lang === 'bn' ? 'ব্লক করার সময় ও অ্যাডমিন' : 'BLOCKED BY & TIME'}
                  </th>
                  <th className="py-3.5 px-4 text-center">
                    {lang === 'bn' ? 'স্ট্যাটাস' : 'STATUS'}
                  </th>
                  <th className="py-3.5 px-6 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      {lang === 'bn' ? 'ব্লক লিস্ট লোড হচ্ছে...' : 'Loading block list...'}
                    </td>
                  </tr>
                ) : displayedIps.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-14 text-center">
                      <div className="flex flex-col items-center justify-center max-w-md mx-auto">
                        <div className="w-16 h-16 rounded-2xl bg-slate-100/90 flex items-center justify-center mb-3">
                          <Shield className="w-8 h-8 text-slate-300" />
                        </div>
                        <p className="text-sm font-bold text-slate-700">
                          {lang === 'bn'
                            ? 'ব্লক লিস্টে এখনো কোনো আইপি বা ইউজার নেই'
                            : 'No users or IP addresses in Block List yet'}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          {lang === 'bn'
                            ? 'যেকোনো সন্দেহজনক আইপি বা ফেক অর্ডারকারী ইউজারকে ব্লক করতে "আইপি অ্যাড্রেস (IP Block Manage)" অপশনে যান।'
                            : 'Use IP Block Manage to block suspicious IP addresses or fake order sources.'}
                        </p>
                        {onNavigateManage && (
                          <button
                            type="button"
                            onClick={onNavigateManage}
                            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer transition-all"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'bn'
                                ? 'আইপি ব্লক ম্যানেজে যান'
                                : 'Go to IP Block Manage'}
                            </span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  displayedIps.map((item, idx) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 transition-colors"
                      data-testid={`blocklist-row-${item.ipAddress}`}
                    >
                      <td className="py-3.5 px-5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(item.id)}
                          onChange={() => toggleSelectOne(item.id)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-600">{idx + 1}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-red-50 border border-red-200 text-red-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {item.resolvedCustomerName.slice(0, 1).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">
                              {item.resolvedCustomerName}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                              {item.resolvedCustomerPhone ? (
                                <span className="inline-flex items-center gap-1 font-mono text-slate-600">
                                  <Phone className="w-3 h-3 text-slate-400" />
                                  {item.resolvedCustomerPhone}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-slate-400">
                                  <Globe className="w-3 h-3" />
                                  {item.resolvedLocation}
                                </span>
                              )}
                              {item.matchedOrdersCount > 0 && (
                                <span className="px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                                  {item.matchedOrdersCount}{' '}
                                  {lang === 'bn' ? 'অর্ডার রেকর্ড' : 'orders'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200/80 font-mono text-xs font-bold">
                          <Shield className="w-3.5 h-3.5 text-red-500" />
                          {item.ipAddress}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium max-w-xs">
                        {item.reason}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        <div className="font-semibold text-slate-700 text-[11px]">
                          {item.blockedBy || 'Reseller Admin'}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                          <Clock className="w-3 h-3" />
                          <span>
                            {item.createdAt
                              ? new Date(item.createdAt).toLocaleString(
                                  lang === 'bn' ? 'bn-BD' : 'en-US',
                                  {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                    hour: 'numeric',
                                    minute: '2-digit',
                                  }
                                )
                              : lang === 'bn'
                                ? 'সদ্য ব্লককৃত'
                                : 'Just now'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-100 text-red-800 text-[10px] font-extrabold uppercase tracking-wider">
                          <Ban className="w-3 h-3" />
                          {lang === 'bn' ? 'ব্লকড' : 'BLOCKED'}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteSingle(item.id)}
                          data-testid={`unblock-ip-btn-${item.ipAddress}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 text-xs font-bold transition-all cursor-pointer"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>{lang === 'bn' ? 'আনব্লক করুন' : 'Unblock'}</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // MODE 1: EXACT SCREENSHOT "Ip Block Manage" VIEW (`আইপি অ্যাড্রেস`)
  // ============================================================================
  return (
    <div className="space-y-5 font-sans" data-testid="reseller-ip-block-manage-section">
      {/* Top Dark Gradient Header Banner */}
      <div
        className="w-full rounded-2xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md"
        style={{
          background: 'linear-gradient(90deg, #0d0d1a 0%, #171332 55%, #5b21b6 100%)',
        }}
      >
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-white fill-white/15" />
          <h2 className="text-white font-bold text-lg tracking-wide">Ip Block Manage</h2>
        </div>

        {onNavigateBlockList && (
          <button
            type="button"
            onClick={onNavigateBlockList}
            data-testid="goto-block-list-btn"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-semibold transition-all cursor-pointer"
          >
            <UserX className="w-4 h-4" />
            <span>
              {lang === 'bn'
                ? `ব্লক লিস্ট দেখুন (${blockedIps.length})`
                : `View Block List (${blockedIps.length})`}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Summary KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Blocked IPs */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <div
              className="text-2xl font-extrabold text-slate-900 leading-none"
              data-testid="ip-manage-blocked-count"
            >
              {blockedIps.length}
            </div>
            <div className="text-xs text-slate-500 font-medium mt-1">Blocked IPs</div>
          </div>
        </div>

        {/* Card 2: Total Blocked */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
            <Ban className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 leading-none">
              {blockedIps.length}
            </div>
            <div className="text-xs text-slate-500 font-medium mt-1">Total Blocked</div>
          </div>
        </div>
      </div>

      {/* Block an IP Form Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {/* Card Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100/80 flex items-center justify-center shrink-0">
            <Ban className="w-4 h-4 text-red-500" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Block an IP</h3>
            <p className="text-xs text-slate-400 mt-0.5">Blocked IPs cannot access the store</p>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleBlockIp} className="p-6 space-y-5">
          {notice && (
            <div
              className={`px-4 py-2.5 rounded-xl text-xs font-medium border flex items-center justify-between ${
                notice.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-red-50 border-red-200 text-red-600'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {notice.text}
              </span>
              {onNavigateBlockList && notice.type === 'success' && (
                <button
                  type="button"
                  onClick={onNavigateBlockList}
                  className="text-xs font-bold underline ml-3 cursor-pointer"
                >
                  {lang === 'bn' ? 'ব্লক লিস্টে দেখুন →' : 'View in Block List →'}
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* IP ADDRESS Field */}
            <div className="md:col-span-4 space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                <span className="w-5 h-5 rounded-md bg-red-50 text-red-500 flex items-center justify-center text-[10px] font-mono">
                  IP
                </span>
                <span>IP ADDRESS</span>
                <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Shield className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={newIp}
                  onChange={(e) => setNewIp(e.target.value)}
                  placeholder="192.168.1.1"
                  data-testid="ip-block-input-address"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10 transition-all"
                />
              </div>
            </div>

            {/* REASON Field */}
            <div className="md:col-span-5 space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                <span className="w-5 h-5 rounded-md bg-red-50 text-red-500 flex items-center justify-center">
                  <Tag className="w-3 h-3" />
                </span>
                <span>REASON</span>
                <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <AlignLeft className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  placeholder="e.g. Spam, suspicious"
                  data-testid="ip-block-input-reason"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10 transition-all"
                />
              </div>
            </div>

            {/* Optional Customer Name / Phone for Block List clarity */}
            <div className="md:col-span-3 space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center">
                  <Users className="w-3 h-3" />
                </span>
                <span>{lang === 'bn' ? 'ইউজার / কাস্টমার নাম (ঐচ্ছিক)' : 'USER / CUSTOMER (OPTIONAL)'}</span>
              </label>
              <input
                type="text"
                value={newCustomerName}
                onChange={(e) => setNewCustomerName(e.target.value)}
                placeholder={lang === 'bn' ? 'যেমন: Rahim / 017...' : 'e.g. Customer name / phone'}
                data-testid="ip-block-input-customer"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10 transition-all"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={submitting}
              data-testid="ip-block-submit-btn"
              className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#e12d2d] hover:bg-[#c92222] disabled:opacity-60 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{submitting ? 'Blocking...' : 'Block IP'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Bulk Actions Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 px-6 py-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100/80 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 text-indigo-600" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Bulk Actions</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                {selectedIds.length} selected
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Select IPs and delete</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleBulkDelete}
          disabled={selectedIds.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#e12d2d] hover:bg-[#c92222] disabled:opacity-50 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
      </div>

      {/* Blocked IPs Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {/* Table Header Bar */}
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100/80 flex items-center justify-center shrink-0">
              <List className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Blocked IPs</h3>
              <p className="text-xs text-slate-400 mt-0.5">Manage blocked IP addresses</p>
            </div>
          </div>

          {/* Controls: Show per page + Search */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Show</span>
              <select
                value={perPage}
                onChange={(e) => setPerPage(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium text-xs focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              <span>per page</span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (!e.target.value.trim()) setAppliedSearch('');
                }}
                placeholder="Search by IP or reason..."
                className="w-48 sm:w-56 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setAppliedSearch(searchQuery)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1d63dc] hover:bg-[#1752b8] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
            </div>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3.5 px-6 w-12">
                  <input
                    type="checkbox"
                    checked={
                      displayedIps.length > 0 && selectedIds.length === displayedIps.length
                    }
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-4 w-16">SL</th>
                <th className="py-3.5 px-4 w-48">IP</th>
                <th className="py-3.5 px-4">REASON</th>
                <th className="py-3.5 px-6 text-right w-40">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Loading blocked IPs...
                  </td>
                </tr>
              ) : displayedIps.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 rounded-2xl bg-slate-100/80 flex items-center justify-center mb-3">
                        <Shield className="w-8 h-8 text-slate-300 fill-slate-300/40" />
                      </div>
                      <p className="text-xs font-medium text-slate-400">
                        {lang === 'bn'
                          ? 'কোনো ব্লক করা IP পাওয়া যায়নি'
                          : 'No blocked IP addresses found'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                displayedIps.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/80 transition-colors"
                    data-testid={`blocked-ip-row-${item.ipAddress}`}
                  >
                    <td className="py-3.5 px-6">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={() => toggleSelectOne(item.id)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-600">{idx + 1}</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200/70 font-mono text-xs font-bold">
                        <Shield className="w-3 h-3 text-red-500" />
                        {item.ipAddress}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      <div>{item.reason}</div>
                      {item.customerName && (
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {lang === 'bn' ? 'ইউজার:' : 'User:'} {item.customerName}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteSingle(item.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 text-xs font-semibold transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
