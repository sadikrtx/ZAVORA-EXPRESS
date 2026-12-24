import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Smartphone,
  Zap,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Clock,
} from 'lucide-react';
import {
  MOBILE_OPERATORS,
  BILL_PAY_TYPES,
} from '../utils/businessRules';

interface UtilityRechargePortalViewProps {
  apiPrefix: '/api/reseller' | '/api/seller';
  token: string;
}

interface UtilityTxRow {
  id: number;
  txNumber: string;
  txType: 'RECHARGE' | 'BILL_PAY';
  providerOrOperator: string;
  subType: string;
  accountOrMobile: string;
  amountBdt: number;
  commissionRatePct: string;
  commissionBdt: number;
  status: string;
  note?: string | null;
  createdAt?: string;
}

export const UtilityRechargePortalView: React.FC<UtilityRechargePortalViewProps> = ({
  apiPrefix,
  token,
}) => {
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [rechargeRate, setRechargeRate] = useState(0);
  const [billPayRate, setBillPayRate] = useState(0);
  const [summary, setSummary] = useState({
    totalRechargeBdt: 0,
    totalBillPayBdt: 0,
    totalCommissionBdt: 0,
  });
  const [transactions, setTransactions] = useState<UtilityTxRow[]>([]);
  const [tab, setTab] = useState<'RECHARGE' | 'BILL_PAY'>('RECHARGE');
  const [filter, setFilter] = useState<'ALL' | 'RECHARGE' | 'BILL_PAY' | 'COMMISSION'>('ALL');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Recharge fields
  const [mobile, setMobile] = useState('');
  const [operator, setOperator] = useState<string>(MOBILE_OPERATORS[0]);
  const [connectionType, setConnectionType] = useState<'PREPAID' | 'POSTPAID'>('PREPAID');
  const [rechargeAmount, setRechargeAmount] = useState('');

  // Bill pay fields
  const [billType, setBillType] = useState<string>(BILL_PAY_TYPES[0].key);
  const [biller, setBiller] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [billAmount, setBillAmount] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiPrefix}/utility`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'তথ্য লোড করা যায়নি।');
      setIsConnected(Boolean(json.isConnected));
      setRechargeRate(Number(json.rechargeCommissionRatePct || 0));
      setBillPayRate(Number(json.billPayCommissionRatePct || 0));
      setSummary({
        totalRechargeBdt: Number(json.summary?.totalRechargeBdt || 0),
        totalBillPayBdt: Number(json.summary?.totalBillPayBdt || 0),
        totalCommissionBdt: Number(json.summary?.totalCommissionBdt || 0),
      });
      setTransactions(Array.isArray(json.transactions) ? json.transactions : []);
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'তথ্য লোড করা যায়নি।' });
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredTx = useMemo(() => {
    return transactions.filter((t) => {
      if (filter === 'ALL') return true;
      if (filter === 'RECHARGE') return t.txType === 'RECHARGE';
      if (filter === 'BILL_PAY') return t.txType === 'BILL_PAY';
      return Number(t.commissionBdt || 0) > 0;
    });
  }, [transactions, filter]);

  const estimatedRechargeCommission = Math.round(
    ((Number(rechargeAmount) || 0) * rechargeRate) / 100
  );
  const estimatedBillCommission = Math.round(((Number(billAmount) || 0) * billPayRate) / 100);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected) return;
    setNotice(null);
    setSubmitting(true);
    try {
      const isRch = tab === 'RECHARGE';
      const res = await fetch(`${apiPrefix}/utility/${isRch ? 'recharge' : 'bill-pay'}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(
          isRch
            ? {
                mobile: mobile.trim(),
                operator,
                connectionType,
                amountBdt: Number(rechargeAmount),
              }
            : {
                billType,
                biller: biller.trim(),
                accountNumber: accountNumber.trim(),
                amountBdt: Number(billAmount),
              }
        ),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'লেনদেন ব্যর্থ হয়েছে।');
      setNotice({ type: 'success', text: `লেনদেন #${json.transaction.txNumber} সফল হয়েছে।` });
      setMobile('');
      setRechargeAmount('');
      setBiller('');
      setAccountNumber('');
      setBillAmount('');
      await loadData();
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'লেনদেন সম্পন্ন করা যায়নি।' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="utility-recharge-view" className="space-y-4 sm:space-y-5">
      <div>
        <h1 className="text-lg sm:text-xl font-bold text-slate-900">মোবাইল রিচার্জ ও বিল পে</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          প্রকৃত লেনদেন থেকে হিসাবকৃত রিচার্জ, বিল পে এবং কমিশনের বিবরণী।
        </p>
      </div>

      {/* Honest Not Connected Banner */}
      {!loading && !isConnected && (
        <div
          data-testid="utility-not-connected-banner"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="text-sm font-bold text-amber-900">সার্ভিসটি শীঘ্রই চালু হচ্ছে</div>
            <p className="text-xs text-amber-800">
              অ্যাডমিন এখনো লাইভ রিচার্জ/বিল পে API সংযুক্ত করেননি। সংযুক্ত না হওয়া পর্যন্ত কোনো ব্যালেন্স কাটা হবে না এবং কোনো ভুয়া সফল দেখানো হবে না।
            </p>
          </div>
        </div>
      )}

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Real Zero-Default Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-5">
          <div className="text-[11px] sm:text-xs font-medium text-slate-500">মোট রিচার্জ</div>
          <div className="text-base sm:text-xl font-extrabold font-mono text-slate-900 mt-1">
            ৳{summary.totalRechargeBdt}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-5">
          <div className="text-[11px] sm:text-xs font-medium text-slate-500">মোট বিল পে</div>
          <div className="text-base sm:text-xl font-extrabold font-mono text-slate-900 mt-1">
            ৳{summary.totalBillPayBdt}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-5">
          <div className="text-[11px] sm:text-xs font-medium text-slate-500">মোট কমিশন</div>
          <div className="text-base sm:text-xl font-extrabold font-mono text-emerald-700 mt-1">
            ৳{summary.totalCommissionBdt}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Form Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 h-fit">
          <div className="inline-flex w-full p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setTab('RECHARGE')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'RECHARGE'
                  ? 'bg-white text-[#990000] shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>মোবাইল রিচার্জ</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('BILL_PAY')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'BILL_PAY'
                  ? 'bg-white text-[#990000] shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>বিল পে</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === 'RECHARGE' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    মোবাইল নম্বর *
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      অপারেটর
                    </label>
                    <select
                      value={operator}
                      onChange={(e) => setOperator(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                    >
                      {MOBILE_OPERATORS.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">ধরন</label>
                    <select
                      value={connectionType}
                      onChange={(e) => setConnectionType(e.target.value as 'PREPAID' | 'POSTPAID')}
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                    >
                      <option value="PREPAID">Prepaid</option>
                      <option value="POSTPAID">Postpaid</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    টাকার পরিমাণ (৳) *
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={10}
                    value={rechargeAmount}
                    onChange={(e) => setRechargeAmount(e.target.value)}
                    placeholder="যেমন: 50"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                  />
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-xs flex justify-between">
                  <span className="text-slate-600">কমিশন রেট ({rechargeRate}%)</span>
                  <span className="font-mono font-bold text-emerald-700">
                    আনুমানিক ৳{estimatedRechargeCommission}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    বিলের ধরন *
                  </label>
                  <select
                    value={billType}
                    onChange={(e) => setBillType(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                  >
                    {BILL_PAY_TYPES.map((b) => (
                      <option key={b.key} value={b.key}>
                        {b.labelBn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">বিলার *</label>
                  <input
                    type="text"
                    value={biller}
                    onChange={(e) => setBiller(e.target.value)}
                    placeholder="যেমন: DESCO / DPDC / Titas"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    অ্যাকাউন্ট / মিটার নম্বর *
                  </label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    টাকার পরিমাণ (৳) *
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={billAmount}
                    onChange={(e) => setBillAmount(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                  />
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-xs flex justify-between">
                  <span className="text-slate-600">কমিশন রেট ({billPayRate}%)</span>
                  <span className="font-mono font-bold text-emerald-700">
                    আনুমানিক ৳{estimatedBillCommission}
                  </span>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={!isConnected || submitting}
              data-testid="utility-submit-btn"
              className="w-full h-11 rounded-xl bg-[#990000] hover:bg-[#7d0000] text-white text-xs sm:text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {!isConnected
                  ? 'সার্ভিসটি শীঘ্রই চালু হচ্ছে'
                  : tab === 'RECHARGE'
                  ? 'রিচার্জ নিশ্চিত করুন'
                  : 'বিল পরিশোধ করুন'}
              </span>
            </button>
          </form>
        </div>

        {/* Statement List */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">স্টেটমেন্ট</h2>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: 'ALL', label: 'সব' },
                  { key: 'RECHARGE', label: 'রিচার্জ' },
                  { key: 'BILL_PAY', label: 'বিল পে' },
                  { key: 'COMMISSION', label: 'কমিশন' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                    filter === f.key
                      ? 'bg-[#990000] text-white border-[#990000]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-10 flex justify-center text-xs text-slate-500 gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>লোড হচ্ছে...</span>
            </div>
          ) : filteredTx.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-xl p-10 text-center space-y-1.5">
              <Smartphone className="w-7 h-7 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-700">কোনো লেনদেন নেই</div>
              <p className="text-xs text-slate-500">
                প্রকৃত রিচার্জ বা বিল পে সম্পন্ন হলে এখানে দেখা যাবে।
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredTx.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-bold text-slate-900">
                      {tx.txType === 'RECHARGE' ? 'মোবাইল রিচার্জ' : 'বিল পে'} ·{' '}
                      {tx.providerOrOperator}
                    </div>
                    <div className="text-slate-500 font-mono truncate">
                      {tx.accountOrMobile} · {tx.txNumber}
                    </div>
                    <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {tx.createdAt ? new Date(tx.createdAt).toLocaleString('bn-BD') : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <div className="font-mono font-bold text-slate-900">৳{tx.amountBdt}</div>
                    {tx.commissionBdt > 0 && (
                      <div className="font-mono text-[11px] text-emerald-700">
                        +৳{tx.commissionBdt} কমিশন
                      </div>
                    )}
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        tx.status === 'SUCCESS'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : tx.status === 'FAILED'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {tx.status === 'SUCCESS'
                        ? 'সফল'
                        : tx.status === 'FAILED'
                        ? 'ব্যর্থ'
                        : 'অপেক্ষমাণ'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
