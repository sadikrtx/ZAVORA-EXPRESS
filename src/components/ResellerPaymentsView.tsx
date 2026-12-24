import React, { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  DollarSign,
  Wallet,
  TrendingUp,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  Truck,
  Plus,
  Building2,
  FileSpreadsheet,
} from 'lucide-react';
import { LanguageCode, formatBdt } from '../utils/businessRules';

interface ResellerPaymentsViewProps {
  token: string;
  apiBasePrefix?: string;
  lang: LanguageCode;
  store?: any;
  user?: any;
  orders?: any[];
  onRefreshWorkspace?: () => void;
}

export const ResellerPaymentsView: React.FC<ResellerPaymentsViewProps> = ({
  token,
  apiBasePrefix = '/api/reseller',
  lang,
  orders = [],
  onRefreshWorkspace,
}) => {
  const [settlements, setSettlements] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Record Settlement Modal
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | ''>('');
  const [courierName, setCourierName] = useState('Steadfast');
  const [trackingCode, setTrackingCode] = useState('');
  const [codAmountBdt, setCodAmountBdt] = useState('');
  const [courierFeeBdt, setCourierFeeBdt] = useState('100');
  const [settlementStatus, setSettlementStatus] = useState('SETTLED_TO_WALLET');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const fetchSettlements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBasePrefix}/cod-settlements`, { headers: authHeaders });
      if (res.ok) {
        const data = await res.json();
        setSettlements(data.settlements || []);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchSettlements();
  }, [fetchSettlements]);

  const handleRecordSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId || !codAmountBdt) return;

    const targetOrder = orders.find((o) => Number(o.id) === Number(selectedOrderId));

    try {
      const res = await fetch(`${apiBasePrefix}/cod-settlements`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          orderId: Number(selectedOrderId),
          orderNumber: targetOrder?.orderNumber || `ORD-${selectedOrderId}`,
          customerName: targetOrder?.customerName || 'Walk-in Shopper',
          courierName,
          trackingCode,
          orderTotalBdt: Number(targetOrder?.totalAmountBdt || codAmountBdt),
          advancePaidBdt: Number(targetOrder?.advancePaymentAmountBdt || 0),
          codAmountBdt: Number(codAmountBdt),
          courierFeeBdt: Number(courierFeeBdt),
          settlementStatus,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          type: 'success',
          msg: lang === 'bn' ? 'কুরিয়ার পেমেন্ট সেটেলমেন্ট সফলভাবে রেকর্ড হয়েছে!' : 'COD Courier settlement recorded successfully!',
        });
        setIsRecordModalOpen(false);
        setCodAmountBdt('');
        setTrackingCode('');
        fetchSettlements();
        if (onRefreshWorkspace) onRefreshWorkspace();
      } else {
        setFeedback({ type: 'error', msg: data.error || 'Failed to record settlement.' });
      }
    } catch {
      setFeedback({ type: 'error', msg: 'Network error recording settlement.' });
    }
  };

  const filteredSettlements = settlements.filter(
    (s) =>
      (s.orderNumber && s.orderNumber.toLowerCase().includes(search.toLowerCase())) ||
      (s.customerName && s.customerName.toLowerCase().includes(search.toLowerCase())) ||
      (s.courierName && s.courierName.toLowerCase().includes(search.toLowerCase()))
  );

  const totalCollectedBdt = settlements.reduce((acc, curr) => acc + (curr.netSettledBdt || 0), 0);
  const pendingCollectionBdt = settlements
    .filter((s) => s.settlementStatus === 'PENDING_COLLECTION')
    .reduce((acc, curr) => acc + (curr.codAmountBdt || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md inline-block mb-1.5 border border-emerald-200">
            {lang === 'bn' ? 'পেমেন্টস ও ক্যাশ অন ডেলিভারি লেজার' : 'Payments & COD Collections Engine'}
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            {lang === 'bn' ? 'পেমেন্টস ড্যাশবোর্ড (Payments & Settlements)' : 'Payments Ledger'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {lang === 'bn' ? 'কাস্টমারের ক্যাশ অন ডেলিভারি (COD) পেমেন্ট, কুরিয়ার চার্জ এবং ওয়ালেট সেটেলমেন্ট ট্র্যাকিং' : 'Track customer COD payouts, courier transport deductions, and wallet settlements.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsRecordModalOpen(true)}
          className="px-4 py-2 bg-indigo-950 hover:bg-indigo-900 text-white rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5 shadow-xs"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          {lang === 'bn' ? '+ কুরিয়ার পেমেন্ট রেকর্ড করুন' : '+ Record COD Settlement'}
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            {lang === 'bn' ? 'মোট সেটেল্ড পে-আউট (Net Payout)' : 'Net Settled Payout'}
          </div>
          <div className="text-xl font-bold font-mono text-emerald-700">
            {formatBdt(totalCollectedBdt, lang)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-600" />
            {lang === 'bn' ? 'কুরিয়ারের নিকট বকেয়া (Pending COD)' : 'Pending Courier COD'}
          </div>
          <div className="text-xl font-bold font-mono text-amber-700">
            {formatBdt(pendingCollectionBdt, lang)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-indigo-600" />
            {lang === 'bn' ? 'মোট রেকর্ডকৃত পেমেন্ট' : 'Recorded Payment Logs'}
          </div>
          <div className="text-xl font-bold font-mono text-indigo-900">
            {settlements.length} {lang === 'bn' ? 'টি অর্ডারের' : 'Orders'}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <span>{feedback.msg}</span>
          <button
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Record Settlement Modal */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {lang === 'bn' ? 'কুরিয়ার COD পেমেন্ট রেকর্ড করুন' : 'Record Courier COD Settlement'}
              </h3>
              <button
                onClick={() => setIsRecordModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordSettlement} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'অর্ডার নির্বাচন করুন *' : 'Select Order *'}
                </label>
                <select
                  required
                  value={selectedOrderId}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSelectedOrderId(val);
                    const target = orders.find((o) => Number(o.id) === val);
                    if (target) {
                      setCodAmountBdt(String(target.totalAmountBdt - (target.advancePaymentAmountBdt || 0)));
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">-- {lang === 'bn' ? 'অর্ডার বাছাই করুন' : 'Select Order'} --</option>
                  {orders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      #{ord.orderNumber} - {ord.customerName} ({formatBdt(ord.totalAmountBdt, lang)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'কুরিয়ারের নাম *' : 'Courier Name *'}
                  </label>
                  <select
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Steadfast">Steadfast Courier</option>
                    <option value="Pathao">Pathao Courier</option>
                    <option value="RedX">RedX Logistics</option>
                    <option value="Sundarban">Sundarban Courier</option>
                    <option value="Paperfly">Paperfly / Carrybee</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'ট্র্যাকিং কোড / কনসাইনমেন্ট ID' : 'Tracking Code / Consignment ID'}
                  </label>
                  <input
                    type="text"
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    placeholder="e.g. SF-923847"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'সংগৃহীত COD পরিমাণ (BDT) *' : 'Collected COD Amount (BDT) *'}
                  </label>
                  <input
                    type="number"
                    required
                    value={codAmountBdt}
                    onChange={(e) => setCodAmountBdt(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-emerald-700 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {lang === 'bn' ? 'কুরিয়ার ডেলিভারি চার্জ (BDT)' : 'Courier Delivery Fee (BDT)'}
                  </label>
                  <input
                    type="number"
                    required
                    value={courierFeeBdt}
                    onChange={(e) => setCourierFeeBdt(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {lang === 'bn' ? 'পেমেন্ট সেটেলমেন্ট স্ট্যাটাস' : 'Settlement Status'}
                </label>
                <select
                  value={settlementStatus}
                  onChange={(e) => setSettlementStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="SETTLED_TO_WALLET">SETTLED_TO_WALLET (সফলভাবে ওয়ালেটে জমা হয়েছে)</option>
                  <option value="IN_COURIER_TRANSIT">IN_COURIER_TRANSIT (কুরিয়ারের ট্রানজিটে রয়েছে)</option>
                  <option value="PENDING_COLLECTION">PENDING_COLLECTION (পেমেন্ট প্রসেসিংয়ে রয়েছে)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900"
                >
                  {lang === 'bn' ? 'সেটেলমেন্ট সেভ করুন' : 'Save Settlement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Settlements Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'bn' ? 'অর্ডার নম্বর, কুরিয়ার বা কাস্টমারের নাম দিয়ে খুঁজুন...' : 'Search order number, courier or customer...'}
              className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                <th className="py-3.5 px-4">Order Number</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Courier Partner</th>
                <th className="py-3.5 px-4">COD Collected</th>
                <th className="py-3.5 px-4">Courier Fee</th>
                <th className="py-3.5 px-4">Net Settled Amount</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredSettlements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No COD settlements logged yet.
                  </td>
                </tr>
              ) : (
                filteredSettlements.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">#{s.orderNumber}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">{s.customerName}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700">
                        {s.courierName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {formatBdt(s.codAmountBdt, lang)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-rose-600">
                      -{formatBdt(s.courierFeeBdt, lang)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                      {formatBdt(s.netSettledBdt, lang)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          s.settlementStatus === 'SETTLED_TO_WALLET'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {s.settlementStatus}
                      </span>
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
