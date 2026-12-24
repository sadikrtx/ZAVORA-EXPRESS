import React, { useState, useEffect, useCallback } from 'react';
import {
  Truck,
  Users,
  Building2,
  Phone,
  Globe,
  Plus,
  Search,
  Star,
  CheckCircle2,
  Package,
  Layers,
  MapPin,
  ExternalLink,
  MessageCircle,
  Receipt,
  Printer,
  Copy,
  Download,
  DollarSign,
  AlertCircle,
  X,
  CreditCard,
  Clock,
  Sparkles,
  Edit3,
  Trash2,
  Video,
} from 'lucide-react';
import { LanguageCode, formatBdt } from '../utils/businessRules';

interface ResellerDropShopperViewProps {
  token: string;
  apiBasePrefix?: string;
  lang: LanguageCode;
  store?: any;
  user?: any;
  products?: any[];
  onRefreshWorkspace?: () => void;
  initialTab?: 'SUPPLIERS' | 'ON_STOCK' | 'DEALERS';
}

const DEMO_DEFAULT_SUPPLIERS = [
  {
    id: 101,
    name: 'ঢাকা সিল্ক ও তাঁত কারুশিল্প হাব',
    contactPerson: 'আলহাজ্ব আব্দুল করিম',
    phone: '01711223344',
    whatsapp: '8801711223344',
    facebookPageUrl: 'https://facebook.com/dhakasilkhub',
    tiktokUrl: 'https://tiktok.com/@dhakasilk_hub',
    websiteUrl: 'https://dhakasilkhub.com.bd',
    youtubeUrl: 'https://youtube.com/@dhakasilkhub',
    address: 'ইসলামপুর পাইকারি মার্কেট, পুরান ঢাকা',
    cityHub: 'Dhaka - Islampur',
    warehouseLocation: 'দোকান #৪৫, ইসলামপুর হাব ওয়্যারহাউজ, ঢাকা',
    rating: '4.9',
    notes: 'সামনে ঈদ উপলক্ষে বিশেষ শাড়ি ও সুতি পাঞ্জাবির বড় স্টক উপলব্ধ।',
  },
  {
    id: 102,
    name: 'পুরান ঢাকা জেনুইন লেদার প্রডাক্টস',
    contactPerson: 'মোহাম্মদ রফিক',
    phone: '01899887766',
    whatsapp: '8801899887766',
    facebookPageUrl: 'https://facebook.com/purandhakaleather',
    tiktokUrl: 'https://tiktok.com/@leathercraft_bd',
    websiteUrl: 'https://purandhakaleather.com',
    youtubeUrl: 'https://youtube.com/@purandhakaleather',
    address: 'হাজারীবাগ লেদার কমপ্লেক্স, ঢাকা',
    cityHub: 'Dhaka - Hazaribagh',
    warehouseLocation: 'শেড ১২, হাজারীবাগ চামড়া কারখানা গোডাউন, ঢাকা',
    rating: '4.8',
    notes: '১০০% আসল চামড়ার এক্সিকিউটিভ ব্যাগ ও লেদার বেল্ট।',
  },
  {
    id: 103,
    name: 'চট্টগ্রাম পোর্ট ইলেকট্রনিক্স ইমপোর্টার্স',
    contactPerson: 'ইঞ্জিনিয়ার এস.এম. হাসান',
    phone: '01911223344',
    whatsapp: '8801911223344',
    facebookPageUrl: 'https://facebook.com/ctgtechimport',
    tiktokUrl: 'https://tiktok.com/@ctgtech_official',
    websiteUrl: 'https://ctgtechimport.bd',
    youtubeUrl: 'https://youtube.com/@ctgtechnews',
    address: 'খাতুনগঞ্জ বানিজ্যিক এলাকা, চট্টগ্রাম',
    cityHub: 'Chittagong Port Hub',
    warehouseLocation: 'বন্ডেড ওয়্যারহাউজ বি-২, খাতুনগঞ্জ বন্দর রোড, চট্টগ্রাম',
    rating: '5.0',
    notes: 'চায়না ও দুবাই থেকে আমদানিকৃত প্রিমিয়াম টিডব্লিউএস ইয়ারবাড ও স্মার্টওয়াচ।',
  },
];

const DEMO_DEFAULT_DEALERS = [
  {
    id: 201,
    name: 'তানভীর হোলসেল ও রিটেইল এম্পোরিয়াম',
    phone: '01812345678',
    whatsapp: '8801812345678',
    territory: 'ঢাকা উত্তর (উত্তরা ও মিরপুর হাব)',
    tier: 'GOLD',
    commissionRatePercent: 15,
    whoSuppliesGoods: 'ঢাকা সিল্ক ও তাঁত কারুশিল্প হাব, পুরান ঢাকা লেদার',
    dueAmountBdt: 45600,
    settledAmountBdt: 120000,
    outstandingInvoicesCount: 3,
    notes: 'গোল্ড টায়ার পাইকারি ডিলার — প্রতি মাসে গড়ে ৪০-৫০টি অর্ডার ডেলিভারি করে।',
  },
  {
    id: 202,
    name: 'চট্টগ্রাম ট্র্যাডিং এজেন্সি',
    phone: '01788990011',
    whatsapp: '8801788990011',
    territory: 'চট্টগ্রাম মেট্রোপলিটন ও আগ্রাবাদ',
    tier: 'PLATINUM',
    commissionRatePercent: 20,
    whoSuppliesGoods: 'চট্টগ্রাম পোর্ট ইলেকট্রনিক্স ইমপোর্টার্স, টেক গ্যাজেট হাব',
    dueAmountBdt: 28400,
    settledAmountBdt: 240000,
    outstandingInvoicesCount: 2,
    notes: 'প্ল্যাটিনাম পার্টনার — সেরা সার্ভিস রেকর্ড ও দ্রুুত পেমেন্ট সেটেলমেন্ট।',
  },
  {
    id: 203,
    name: 'সিলেট হেরিটেজ ডিস্ট্রিবিউশন',
    phone: '01677889900',
    whatsapp: '8801677889900',
    territory: 'সিলেট জিন্দাবাজার কমার্শিয়াল হাব',
    tier: 'SILVER',
    commissionRatePercent: 12,
    whoSuppliesGoods: 'ঢাকা সিল্ক অ্যান্ড টেক্সটাইল হাব',
    dueAmountBdt: 12500,
    settledAmountBdt: 85000,
    outstandingInvoicesCount: 1,
    notes: 'সিলভার টায়ার ডিলার — নতুন আউটলেট চালু করেছে।',
  },
];

export const ResellerDropShopperView: React.FC<ResellerDropShopperViewProps> = ({
  token,
  apiBasePrefix = '/api/reseller',
  lang,
  store,
  products = [],
  initialTab,
}) => {
  const [activeTab, setActiveTab] = useState<'SUPPLIERS' | 'ON_STOCK' | 'DEALERS'>(initialTab || 'SUPPLIERS');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [loading, setLoading] = useState(false);

  // Suppliers State
  const [suppliersList, setSuppliersList] = useState<any[]>(DEMO_DEFAULT_SUPPLIERS);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [isAddSupplierOpen, setIsAddSupplierOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<any | null>(null);
  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supWhatsapp, setSupWhatsapp] = useState('');
  const [supFacebookPage, setSupFacebookPage] = useState('');
  const [supTiktokUrl, setSupTiktokUrl] = useState('');
  const [supWebsite, setSupWebsite] = useState('');
  const [supYoutubeUrl, setSupYoutubeUrl] = useState('');
  const [supWarehouseLocation, setSupWarehouseLocation] = useState('');
  const [supAddress, setSupAddress] = useState('');
  const [supCityHub, setSupCityHub] = useState('Dhaka');
  const [supNotes, setSupNotes] = useState('');

  // Dealers State
  const [dealersList, setDealersList] = useState<any[]>(DEMO_DEFAULT_DEALERS);
  const [dealerSearch, setDealerSearch] = useState('');
  const [isAddDealerOpen, setIsAddDealerOpen] = useState(false);
  const [editingDealer, setEditingDealer] = useState<any | null>(null);
  const [dlrName, setDlrName] = useState('');
  const [dlrPhone, setDlrPhone] = useState('');
  const [dlrWhatsapp, setDlrWhatsapp] = useState('');
  const [dlrTerritory, setDlrTerritory] = useState('Dhaka North');
  const [dlrTier, setDlrTier] = useState('GOLD');
  const [dlrCommission, setDlrCommission] = useState('15');
  const [dlrWhoSuppliesGoods, setDlrWhoSuppliesGoods] = useState('');
  const [dlrNotes, setDlrNotes] = useState('');

  // On Stock Custom Metadata State (Import source, Supplier name, Warehouse/Godown location)
  const [onStockCustomData, setOnStockCustomData] = useState<Record<string, { importSource?: string; supplierSourceName?: string; warehouseLocation?: string }>>(() => {
    try {
      const saved = localStorage.getItem('kenax_reseller_on_stock_data');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [editingStockItem, setEditingStockItem] = useState<any | null>(null);
  const [stockEditImportSource, setStockEditImportSource] = useState('');
  const [stockEditSupplierName, setStockEditSupplierName] = useState('');
  const [stockEditWarehouseLocation, setStockEditWarehouseLocation] = useState('');

  // Invoice Generator Modal State
  const [selectedDealerForInvoice, setSelectedDealerForInvoice] = useState<any | null>(null);
  const [copiedInvoiceLink, setCopiedInvoiceLink] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const fetchDropShopperData = useCallback(async () => {
    setLoading(true);
    try {
      const [supRes, dlrRes] = await Promise.all([
        fetch(`${apiBasePrefix}/suppliers`, { headers: authHeaders }),
        fetch(`${apiBasePrefix}/dealers`, { headers: authHeaders }),
      ]);
      if (supRes.ok) {
        const supData = await supRes.json();
        if (supData.suppliers && supData.suppliers.length > 0) {
          setSuppliersList(supData.suppliers);
        }
      }
      if (dlrRes.ok) {
        const dlrData = await dlrRes.json();
        if (dlrData.dealers && dlrData.dealers.length > 0) {
          setDealersList(dlrData.dealers);
        }
      }
    } catch {
      // Keep demo fallbacks if network error
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDropShopperData();
  }, [fetchDropShopperData]);

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim() || !supPhone.trim()) return;
    try {
      const cleanWhatsapp = supWhatsapp
        ? supWhatsapp.replace(/\D/g, '')
        : supPhone.replace(/\D/g, '');
      const newSupplier = {
        id: Date.now(),
        name: supName,
        contactPerson: supContact,
        phone: supPhone,
        whatsapp: cleanWhatsapp,
        facebookPageUrl: supFacebookPage,
        tiktokUrl: supTiktokUrl,
        websiteUrl: supWebsite,
        youtubeUrl: supYoutubeUrl,
        warehouseLocation: supWarehouseLocation,
        address: supAddress,
        cityHub: supCityHub,
        notes: supNotes,
        rating: '5.0',
      };

      const res = await fetch(`${apiBasePrefix}/suppliers`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: supName,
          contactPerson: supContact,
          phone: supPhone,
          whatsapp: cleanWhatsapp,
          facebookPageUrl: supFacebookPage,
          tiktokUrl: supTiktokUrl,
          websiteUrl: supWebsite,
          youtubeUrl: supYoutubeUrl,
          warehouseLocation: supWarehouseLocation,
          address: supAddress,
          cityHub: supCityHub,
          notes: supNotes,
        }),
      });

      if (res.ok) {
        fetchDropShopperData();
      } else {
        setSuppliersList((prev) => [newSupplier, ...prev]);
      }

      setFeedback({
        type: 'success',
        msg: lang === 'bn' ? 'সাপ্লায়ার সফলভাবে যুক্ত হয়েছে!' : 'Supplier added successfully!',
      });
      setSupName('');
      setSupContact('');
      setSupPhone('');
      setSupWhatsapp('');
      setSupFacebookPage('');
      setSupTiktokUrl('');
      setSupWebsite('');
      setSupYoutubeUrl('');
      setSupWarehouseLocation('');
      setSupAddress('');
      setSupNotes('');
      setIsAddSupplierOpen(false);
    } catch {
      setFeedback({ type: 'error', msg: 'Network error creating supplier.' });
    }
  };

  const handleEditSupplierSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSupplier || !editingSupplier.name?.trim() || !editingSupplier.phone?.trim()) return;
    try {
      const cleanWhatsapp = editingSupplier.whatsapp
        ? editingSupplier.whatsapp.replace(/\D/g, '')
        : editingSupplier.phone.replace(/\D/g, '');
      const updated = {
        ...editingSupplier,
        whatsapp: cleanWhatsapp,
      };

      const res = await fetch(`${apiBasePrefix}/suppliers/${editingSupplier.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify(updated),
      });

      if (res.ok) {
        fetchDropShopperData();
      } else {
        setSuppliersList((prev) => prev.map((s) => (s.id === editingSupplier.id ? updated : s)));
      }

      setFeedback({
        type: 'success',
        msg: lang === 'bn' ? 'সাপ্লায়ারের তথ্য সফলভাবে আপডেট হয়েছে!' : 'Supplier updated successfully!',
      });
      setEditingSupplier(null);
    } catch {
      setFeedback({ type: 'error', msg: 'Failed to update supplier' });
    }
  };

  const handleDeleteSupplier = async (supId: number) => {
    if (!window.confirm(lang === 'bn' ? 'আপনি কি নিশ্চিত এই সাপ্লায়ার মুছে ফেলতে চান?' : 'Are you sure you want to delete this supplier?')) return;
    try {
      const res = await fetch(`${apiBasePrefix}/suppliers/${supId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      if (res.ok) {
        fetchDropShopperData();
      } else {
        setSuppliersList((prev) => prev.filter((s) => s.id !== supId));
      }
      setFeedback({
        type: 'success',
        msg: lang === 'bn' ? 'সাপ্লায়ার ডিলিট করা হয়েছে' : 'Supplier deleted successfully',
      });
    } catch {
      setSuppliersList((prev) => prev.filter((s) => s.id !== supId));
    }
  };

  const handleAddDealer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dlrName.trim() || !dlrPhone.trim()) return;
    try {
      const cleanWhatsapp = dlrWhatsapp
        ? dlrWhatsapp.replace(/\D/g, '')
        : dlrPhone.replace(/\D/g, '');
      const newDealer = {
        id: Date.now(),
        name: dlrName,
        phone: dlrPhone,
        whatsapp: cleanWhatsapp,
        territory: dlrTerritory,
        tier: dlrTier,
        commissionRatePercent: Number(dlrCommission) || 15,
        whoSuppliesGoods: dlrWhoSuppliesGoods,
        dueAmountBdt: 0,
        settledAmountBdt: 0,
        outstandingInvoicesCount: 0,
        notes: dlrNotes,
      };

      const res = await fetch(`${apiBasePrefix}/dealers`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: dlrName,
          phone: dlrPhone,
          whatsapp: cleanWhatsapp,
          territory: dlrTerritory,
          tier: dlrTier,
          commissionRatePercent: Number(dlrCommission),
          whoSuppliesGoods: dlrWhoSuppliesGoods,
          notes: dlrNotes,
        }),
      });

      if (res.ok) {
        fetchDropShopperData();
      } else {
        setDealersList((prev) => [newDealer, ...prev]);
      }

      setFeedback({
        type: 'success',
        msg: lang === 'bn' ? 'ডিলার সফলভাবে রেজিস্টার করা হয়েছে!' : 'Dealer registered successfully!',
      });
      setDlrName('');
      setDlrPhone('');
      setDlrWhatsapp('');
      setDlrWhoSuppliesGoods('');
      setDlrNotes('');
      setIsAddDealerOpen(false);
    } catch {
      setFeedback({ type: 'error', msg: 'Network error registering dealer.' });
    }
  };

  const handleEditDealerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDealer || !editingDealer.name?.trim() || !editingDealer.phone?.trim()) return;
    try {
      const cleanWhatsapp = editingDealer.whatsapp
        ? editingDealer.whatsapp.replace(/\D/g, '')
        : editingDealer.phone.replace(/\D/g, '');
      const updated = {
        ...editingDealer,
        whatsapp: cleanWhatsapp,
        commissionRatePercent: Number(editingDealer.commissionRatePercent) || 15,
      };

      const res = await fetch(`${apiBasePrefix}/dealers/${editingDealer.id}`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify(updated),
      });

      if (res.ok) {
        fetchDropShopperData();
      } else {
        setDealersList((prev) => prev.map((d) => (d.id === editingDealer.id ? updated : d)));
      }

      setFeedback({
        type: 'success',
        msg: lang === 'bn' ? 'ডিলারের তথ্য সফলভাবে আপডেট হয়েছে!' : 'Dealer updated successfully!',
      });
      setEditingDealer(null);
    } catch {
      setFeedback({ type: 'error', msg: 'Failed to update dealer' });
    }
  };

  const handleDeleteDealer = async (dlrId: number) => {
    if (!window.confirm(lang === 'bn' ? 'আপনি কি নিশ্চিত এই ডিলার মুছে ফেলতে চান?' : 'Are you sure you want to delete this dealer?')) return;
    try {
      const res = await fetch(`${apiBasePrefix}/dealers/${dlrId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      if (res.ok) {
        fetchDropShopperData();
      } else {
        setDealersList((prev) => prev.filter((d) => d.id !== dlrId));
      }
      setFeedback({
        type: 'success',
        msg: lang === 'bn' ? 'ডিলার ডিলিট করা হয়েছে' : 'Dealer deleted successfully',
      });
    } catch {
      setDealersList((prev) => prev.filter((d) => d.id !== dlrId));
    }
  };

  const handleSaveStockCustomData = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStockItem) return;
    const key = String(editingStockItem.sku || editingStockItem.id);
    const updated = {
      ...onStockCustomData,
      [key]: {
        importSource: stockEditImportSource,
        supplierSourceName: stockEditSupplierName,
        warehouseLocation: stockEditWarehouseLocation,
      },
    };
    setOnStockCustomData(updated);
    try {
      localStorage.setItem('kenax_reseller_on_stock_data', JSON.stringify(updated));
    } catch {}
    setEditingStockItem(null);
    setFeedback({
      type: 'success',
      msg: lang === 'bn' ? 'স্টক সোর্স ও ওয়্যারহাউজ তথ্য সংরক্ষিত হয়েছে!' : 'Stock source and warehouse updated successfully!',
    });
  };

  const filteredSuppliers = suppliersList.filter(
    (s) =>
      s.name.toLowerCase().includes(supplierSearch.toLowerCase()) ||
      s.phone.includes(supplierSearch) ||
      (s.cityHub && s.cityHub.toLowerCase().includes(supplierSearch.toLowerCase()))
  );

  const filteredDealers = dealersList.filter(
    (d) =>
      d.name.toLowerCase().includes(dealerSearch.toLowerCase()) ||
      d.phone.includes(dealerSearch) ||
      d.territory.toLowerCase().includes(dealerSearch.toLowerCase())
  );

  const handleSettleDealerDue = (dealerId: number) => {
    setDealersList((prev) =>
      prev.map((d) => {
        if (d.id === dealerId) {
          const newlySettled = d.dueAmountBdt || 0;
          return {
            ...d,
            settledAmountBdt: (d.settledAmountBdt || 0) + newlySettled,
            dueAmountBdt: 0,
            outstandingInvoicesCount: 0,
          };
        }
        return d;
      })
    );
    if (selectedDealerForInvoice && selectedDealerForInvoice.id === dealerId) {
      setSelectedDealerForInvoice((prev: any) => ({
        ...prev,
        settledAmountBdt: (prev.settledAmountBdt || 0) + (prev.dueAmountBdt || 0),
        dueAmountBdt: 0,
        outstandingInvoicesCount: 0,
      }));
    }
    setFeedback({
      type: 'success',
      msg: lang === 'bn' ? 'ডিলারের পেমেন্ট সফলভাবে পরিশোধ ও সেটেল করা হয়েছে!' : 'Dealer dues settled successfully!',
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md inline-block mb-1.5 border border-indigo-200">
            {lang === 'bn' ? 'ড্রপ শিপিং / ড্রপ শপার হাব' : 'DROP SHIPPING / DROP SHOPPER HUB'}
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            {lang === 'bn' ? 'ড্রপ শিপিং ও ডিলার ম্যানেজমেন্ট' : 'Drop Shipping & Dealer Management'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {lang === 'bn'
              ? 'সাপ্লায়ার সোর্সিং, অন-স্টক ইনভেন্টরি হাব এবং অটোমেটিক ডিলার ইনভয়েস জেনারেটর'
              : 'Direct supplier sourcing, warehouse on-stock tracking, and automated dealer invoice billing.'}
          </p>
        </div>

        {/* 3 Prominent Navigation Tabs */}
        <div className="flex border border-slate-200 rounded-xl p-1 bg-slate-50/80 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('SUPPLIERS')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'SUPPLIERS'
                ? 'bg-indigo-950 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4" />
            {lang === 'bn' ? '১. সাপ্লায়ারস (Suppliers)' : '1. Suppliers'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ON_STOCK')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'ON_STOCK'
                ? 'bg-indigo-950 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Package className="w-4 h-4" />
            {lang === 'bn' ? '২. OWN অন স্টক (OWN On Stock)' : '2. OWN On Stock'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('DEALERS')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'DEALERS'
                ? 'bg-indigo-950 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            {lang === 'bn' ? '৩. ডিলারস (Dealers)' : '3. Dealers'}
          </button>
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

      {/* =========================================================================
          TAB 1: SUPPLIERS MANAGEMENT
      ========================================================================= */}
      {activeTab === 'SUPPLIERS' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={supplierSearch}
                onChange={(e) => setSupplierSearch(e.target.value)}
                placeholder={lang === 'bn' ? 'সাপ্লায়ারের নাম, ফোন বা সিটি হাব দিয়ে খুঁজুন...' : 'Search supplier name, phone, or hub...'}
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsAddSupplierOpen(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              {lang === 'bn' ? '+ নতুন সাপ্লায়ার যোগ করুন' : '+ Add New Supplier'}
            </button>
          </div>

          {/* Supplier Modal */}
          {isAddSupplierOpen && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-900 text-base">
                    {lang === 'bn' ? 'নতুন সাপ্লায়ার যোগ করুন' : 'Add New Drop Shipping Supplier'}
                  </h3>
                  <button
                    onClick={() => setIsAddSupplierOpen(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleAddSupplier} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'সাপ্লায়ার / শপের নাম *' : 'Supplier Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={supName}
                        onChange={(e) => setSupName(e.target.value)}
                        placeholder="e.g. BD Fashion Wholesalers"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'কন্টাক্ট পার্সন' : 'Contact Person'}
                      </label>
                      <input
                        type="text"
                        value={supContact}
                        onChange={(e) => setSupContact(e.target.value)}
                        placeholder="e.g. Rafiq Islam"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ফোন নম্বর *' : 'Phone Number *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={supPhone}
                        onChange={(e) => setSupPhone(e.target.value)}
                        placeholder="01712345678"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'হোয়াটসঅ্যাপ নম্বর' : 'WhatsApp Number'}
                      </label>
                      <input
                        type="text"
                        value={supWhatsapp}
                        onChange={(e) => setSupWhatsapp(e.target.value)}
                        placeholder="01712345678"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ফেসবুক পেজ / প্রোফাইল লিংক' : 'Facebook Page / Profile URL'}
                      </label>
                      <input
                        type="url"
                        value={supFacebookPage}
                        onChange={(e) => setSupFacebookPage(e.target.value)}
                        placeholder="https://facebook.com/supplierpage"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'টিকটক অ্যাকাউন্ট লিংক' : 'TikTok Profile / URL'}
                      </label>
                      <input
                        type="url"
                        value={supTiktokUrl}
                        onChange={(e) => setSupTiktokUrl(e.target.value)}
                        placeholder="https://tiktok.com/@supplierbrand"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ওয়েবসাইট URL' : 'Website URL'}
                      </label>
                      <input
                        type="url"
                        value={supWebsite}
                        onChange={(e) => setSupWebsite(e.target.value)}
                        placeholder="https://supplierbrand.com.bd"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ইউটিউব চ্যানেল লিংক' : 'YouTube Channel URL'}
                      </label>
                      <input
                        type="url"
                        value={supYoutubeUrl}
                        onChange={(e) => setSupYoutubeUrl(e.target.value)}
                        placeholder="https://youtube.com/@supplierchannel"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'শপ / ওয়্যারহাউজ লোকেশন' : 'Shop / Warehouse Location'}
                      </label>
                      <input
                        type="text"
                        value={supWarehouseLocation}
                        onChange={(e) => setSupWarehouseLocation(e.target.value)}
                        placeholder="e.g. Shop 45, Islampur Market / Shed 12"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'সিটি / ওয়্যারহাউজ হাব' : 'City / Warehouse Hub'}
                      </label>
                      <input
                        type="text"
                        value={supCityHub}
                        onChange={(e) => setSupCityHub(e.target.value)}
                        placeholder="Dhaka / Chittagong / Islampur"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'ঠিকানা' : 'Warehouse / Shop Address'}
                    </label>
                    <input
                      type="text"
                      value={supAddress}
                      onChange={(e) => setSupAddress(e.target.value)}
                      placeholder="Islampur Market, Dhaka"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'নোট / চুক্তিপত্র শর্তাবলী' : 'Notes / Terms'}
                    </label>
                    <textarea
                      rows={2}
                      value={supNotes}
                      onChange={(e) => setSupNotes(e.target.value)}
                      placeholder="e.g. Advance 100 BDT booking required for COD dispatch"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsAddSupplierOpen(false)}
                      className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                    >
                      {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900"
                    >
                      {lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Supplier'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Edit Supplier Modal */}
          {editingSupplier && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl my-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <Edit3 className="w-4 h-4 text-indigo-600" />
                    {lang === 'bn' ? 'সাপ্লায়ার তথ্য এডিট করুন' : 'Edit Supplier Details'}
                  </h3>
                  <button
                    onClick={() => setEditingSupplier(null)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleEditSupplierSubmit} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'সাপ্লায়ার / শপের নাম *' : 'Supplier Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={editingSupplier.name || ''}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, name: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'কন্টাক্ট পার্সন' : 'Contact Person'}
                      </label>
                      <input
                        type="text"
                        value={editingSupplier.contactPerson || ''}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, contactPerson: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ফোন নম্বর *' : 'Phone Number *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={editingSupplier.phone || ''}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, phone: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'হোয়াটসঅ্যাপ নম্বর' : 'WhatsApp Number'}
                      </label>
                      <input
                        type="text"
                        value={editingSupplier.whatsapp || ''}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, whatsapp: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ফেসবুক পেজ / প্রোফাইল লিংক' : 'Facebook Page / Profile URL'}
                      </label>
                      <input
                        type="url"
                        value={editingSupplier.facebookPageUrl || ''}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, facebookPageUrl: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'টিকটক অ্যাকাউন্ট লিংক' : 'TikTok Profile / URL'}
                      </label>
                      <input
                        type="url"
                        value={editingSupplier.tiktokUrl || ''}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, tiktokUrl: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ওয়েবসাইট লিংক' : 'Website URL'}
                      </label>
                      <input
                        type="url"
                        value={editingSupplier.websiteUrl || ''}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, websiteUrl: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ইউটিউব চ্যানেল লিংক' : 'YouTube Channel URL'}
                      </label>
                      <input
                        type="url"
                        value={editingSupplier.youtubeUrl || ''}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, youtubeUrl: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'শপ / ওয়্যারহাউজ লোকেশন' : 'Shop / Warehouse Location'}
                      </label>
                      <input
                        type="text"
                        value={editingSupplier.warehouseLocation || ''}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, warehouseLocation: e.target.value })}
                        placeholder="e.g. Shop 45, Islampur / Shed 12"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'সিটি / ওয়্যারহাউজ হাব' : 'City / Warehouse Hub'}
                      </label>
                      <input
                        type="text"
                        value={editingSupplier.cityHub || ''}
                        onChange={(e) => setEditingSupplier({ ...editingSupplier, cityHub: e.target.value })}
                        placeholder="Dhaka / Chittagong / Islampur"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'ঠিকানা' : 'Warehouse / Shop Address'}
                    </label>
                    <input
                      type="text"
                      value={editingSupplier.address || ''}
                      onChange={(e) => setEditingSupplier({ ...editingSupplier, address: e.target.value })}
                      placeholder="Islampur Market, Dhaka"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'নোট / চুক্তিপত্র শর্তাবলী' : 'Notes / Terms'}
                    </label>
                    <textarea
                      rows={2}
                      value={editingSupplier.notes || ''}
                      onChange={(e) => setEditingSupplier({ ...editingSupplier, notes: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setEditingSupplier(null)}
                      className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                    >
                      {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900"
                    >
                      {lang === 'bn' ? 'আপডেট সংরক্ষণ করুন' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Suppliers Cards */}
          {filteredSuppliers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500">
              <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              {lang === 'bn' ? 'কোনো সাপ্লায়ার পাওয়া যায়নি। উপরে "+ নতুন সাপ্লায়ার যোগ করুন" এ চাপ দিন।' : 'No suppliers registered. Click "+ Add New Supplier" above.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSuppliers.map((sup) => {
                const cleanWa = sup.whatsapp
                  ? sup.whatsapp.replace(/\D/g, '')
                  : sup.phone.replace(/\D/g, '');
                const waUrl = `https://wa.me/${cleanWa.startsWith('88') ? cleanWa : `88${cleanWa}`}`;
                const webUrl = sup.websiteUrl
                  ? sup.websiteUrl.startsWith('http')
                    ? sup.websiteUrl
                    : `https://${sup.websiteUrl}`
                  : null;

                return (
                  <div
                    key={sup.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-indigo-300 transition shadow-2xs space-y-3.5 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                            <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                            {sup.name}
                          </h4>
                          {sup.contactPerson && (
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {lang === 'bn' ? 'কন্টাক্ট:' : 'Contact:'} {sup.contactPerson}
                            </p>
                          )}
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 shrink-0">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                          {sup.rating || '5.0'}
                        </span>
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-600 font-mono">
                        <div className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <a href={`tel:${sup.phone}`} className="hover:text-indigo-600 font-bold">
                            {sup.phone}
                          </a>
                        </div>
                        {(sup.warehouseLocation || sup.cityHub || sup.address) && (
                          <div className="flex items-start gap-2 text-slate-600 font-sans">
                            <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                            <span className="line-clamp-2">
                              {sup.warehouseLocation || `${sup.cityHub || ''} (${sup.address || ''})`}
                            </span>
                          </div>
                        )}
                        {sup.notes && (
                          <div className="text-[11px] text-slate-500 italic font-sans bg-slate-50 p-2 rounded-lg border border-slate-100">
                            "{sup.notes}"
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Social, Media & Edit Action Links */}
                    <div className="space-y-2 pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-2 flex-wrap">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 min-w-[100px] px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
                        >
                          <MessageCircle className="w-3.5 h-3.5 fill-white" />
                          WhatsApp
                        </a>
                        {webUrl && (
                          <a
                            href={webUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer"
                          >
                            <Globe className="w-3.5 h-3.5 text-indigo-700" />
                            Web
                          </a>
                        )}
                        {sup.facebookPageUrl && (
                          <a
                            href={sup.facebookPageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold flex items-center gap-1"
                            title="Facebook Page / Profile"
                          >
                            <ExternalLink className="w-3 h-3" />
                            FB
                          </a>
                        )}
                        {sup.tiktokUrl && (
                          <a
                            href={sup.tiktokUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-[11px] font-semibold flex items-center gap-1"
                            title="TikTok Profile"
                          >
                            <Video className="w-3 h-3 text-pink-400" />
                            TikTok
                          </a>
                        )}
                        {sup.youtubeUrl && (
                          <a
                            href={sup.youtubeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-semibold flex items-center gap-1 border border-rose-200"
                            title="YouTube Channel"
                          >
                            <Video className="w-3 h-3 text-red-600" />
                            YT
                          </a>
                        )}
                      </div>

                      {/* Edit & Delete Action Row */}
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          data-testid={`edit-supplier-btn-${sup.id}`}
                          onClick={() => setEditingSupplier(sup)}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                          {lang === 'bn' ? 'এডিট' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          data-testid={`delete-supplier-btn-${sup.id}`}
                          onClick={() => handleDeleteSupplier(sup.id)}
                          className="p-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center justify-center cursor-pointer shadow-2xs"
                          title={lang === 'bn' ? 'মুছে ফেলুন' : 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 2: OWN ON STOCK INVENTORY TRACKING
      ========================================================================= */}
      {activeTab === 'ON_STOCK' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-4 gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded inline-block mb-1 border border-indigo-200">
                {lang === 'bn' ? 'OWN অন স্টক ট্র্যাকিং' : 'OWN ON STOCK TRACKING'}
              </div>
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Package className="w-5 h-5 text-indigo-600" />
                {lang === 'bn' ? 'OWN অন স্টক, ইমপোর্ট সোর্স ও গোডাউন ব্যালেন্স' : 'OWN On Stock, Import Source & Godown Balance'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'প্রোডাক্ট কোথা থেকে ইমপোর্ট করেছে, কার কাছ থেকে এনেছে এবং কোন গোডাউন/ওয়্যারহাউজে রাখা আছে তার লাইভ ট্র্যাকিং'
                  : 'Track import source origin, supplier sourcing name, and warehouse/godown storage location.'}
              </p>
            </div>
            <span className="text-xs font-bold text-indigo-900 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-200 shrink-0 self-start sm:self-auto">
              {lang === 'bn' ? 'মোট ট্র্যাকড আইটেম:' : 'Tracked Items:'} {products.length}
            </span>
          </div>

          {/* Edit Stock Custom Data Modal */}
          {editingStockItem && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-2xl my-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      {lang === 'bn' ? 'স্টক সোর্স ও গোডাউন লোকেশন এডিট' : 'Edit Stock Source & Godown Location'}
                    </h3>
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      {editingStockItem.title} (SKU: {editingStockItem.sku})
                    </p>
                  </div>
                  <button
                    onClick={() => setEditingStockItem(null)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleSaveStockCustomData} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'কোথা থেকে ইমপোর্ট করেছে (Import Source)' : 'Import Source / Country'}
                    </label>
                    <input
                      type="text"
                      value={stockEditImportSource}
                      onChange={(e) => setStockEditImportSource(e.target.value)}
                      placeholder={lang === 'bn' ? 'e.g. চীন সরাসরি ইমপোর্ট / ভারত সুরাট / দুবাই' : 'e.g. China Direct / India Surat / Local Hub'}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'কার কাছ থেকে প্রোডাক্ট আনছে (সোর্সের নাম)' : 'Supplier / Source Person Name'}
                    </label>
                    <input
                      type="text"
                      value={stockEditSupplierName}
                      onChange={(e) => setStockEditSupplierName(e.target.value)}
                      placeholder={lang === 'bn' ? 'e.g. ঢাকা সিল্ক মিলস / আলহাজ্ব রফিক' : 'e.g. Dhaka Silk Mills / Guangzhou Wholesaler'}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'কোন গোডাউনে বা ওয়্যারহাউজে রাখছে' : 'Warehouse / Godown Storage Location'}
                    </label>
                    <input
                      type="text"
                      value={stockEditWarehouseLocation}
                      onChange={(e) => setStockEditWarehouseLocation(e.target.value)}
                      placeholder={lang === 'bn' ? 'e.g. গোডাউন ৩ (উত্তরা সেক্টর ৭) / তেজগাঁও সেন্ট্রাল' : 'e.g. Godown #3, Uttara Sector 7 / Central Shed'}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setEditingStockItem(null)}
                      className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                    >
                      {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900"
                    >
                      {lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Details'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                  <th className="py-3 px-4">{lang === 'bn' ? 'প্রোডাক্ট' : 'Product Name'}</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'কোথা থেকে ইমপোর্ট' : 'Import Source'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'কার কাছ থেকে আনছে' : 'Source / Supplier'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'গোডাউন / ওয়্যারহাউজ' : 'Godown / Warehouse'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'স্টক স্ট্যাটাস' : 'Stock Status'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'পরিমাণ' : 'Available Qty'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'বিক্রয়মূল্য' : 'Selling Price'}</th>
                  <th className="py-3 px-4 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      {lang === 'bn' ? 'কোনো প্রোডাক্ট তালিকাভুক্ত নেই।' : 'No items currently listed.'}
                    </td>
                  </tr>
                ) : (
                  products.map((prod) => {
                    const key = String(prod.sku || prod.id);
                    const customInfo = onStockCustomData[key] || {};
                    const importSourceVal =
                      customInfo.importSource ||
                      (prod.ownershipType === 'RESELLER_OWNED'
                        ? lang === 'bn'
                          ? 'চীন ও দুবাই সরাসরি ইমপোর্ট'
                          : 'China & Dubai Direct Import'
                        : lang === 'bn'
                        ? 'সরাসরি সেন্ট্রাল ফ্যাক্টরি'
                        : 'Direct Central Factory');
                    const supplierSourceVal =
                      customInfo.supplierSourceName ||
                      prod.supplierName ||
                      (lang === 'bn' ? 'ঢাকা সিল্ক অ্যান্ড টেক্সটাইল হাব' : 'Dhaka Silk & Handloom Crafts');
                    const warehouseLocationVal =
                      customInfo.warehouseLocation ||
                      (lang === 'bn' ? 'উত্তরা সেন্ট্রাল হাব গোডাউন ২' : 'Uttara Central Hub Godown 2');

                    return (
                      <tr key={prod.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          <div className="flex items-center gap-2.5">
                            {prod.imageUrl && (
                              <img
                                src={prod.imageUrl}
                                alt={prod.title}
                                className="w-9 h-9 rounded-lg border border-slate-200 object-cover shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <div className="truncate max-w-[180px]">{prod.title}</div>
                              {prod.titleBn && <div className="text-[10px] text-slate-400 font-normal truncate max-w-[180px]">{prod.titleBn}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600">{prod.sku}</td>

                        {/* Import Source */}
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            <Globe className="w-3 h-3 shrink-0" />
                            {importSourceVal}
                          </span>
                        </td>

                        {/* Supplier / Source Name */}
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{supplierSourceVal}</div>
                        </td>

                        {/* Warehouse / Godown Location */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                            <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span>{warehouseLocationVal}</span>
                          </div>
                        </td>

                        {/* Stock Status */}
                        <td className="py-3 px-4">
                          {prod.unlimitedStock ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              ✓ Unlimited
                            </span>
                          ) : prod.stockQuantity > 0 ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              In Stock
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              Out of Stock
                            </span>
                          )}
                        </td>

                        {/* Available Quantity */}
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                          {prod.unlimitedStock ? '∞' : `${prod.stockQuantity} pcs`}
                        </td>

                        {/* Selling Price */}
                        <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                          {formatBdt(prod.sellingPriceBdt, lang)}
                        </td>

                        {/* Action: Edit Source & Warehouse Details */}
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            data-testid={`edit-stock-item-${prod.id}`}
                            onClick={() => {
                              setEditingStockItem(prod);
                              setStockEditImportSource(customInfo.importSource || importSourceVal);
                              setStockEditSupplierName(customInfo.supplierSourceName || supplierSourceVal);
                              setStockEditWarehouseLocation(customInfo.warehouseLocation || warehouseLocationVal);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
                            title={lang === 'bn' ? 'সোর্স ও গোডাউন এডিট' : 'Edit Source & Godown'}
                          >
                            <Edit3 className="w-3 h-3 text-indigo-600" />
                            <span>{lang === 'bn' ? 'এডিট' : 'Edit'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: DEALERS & WHOLESALE AGENTS
      ========================================================================= */}
      {activeTab === 'DEALERS' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dealerSearch}
                onChange={(e) => setDealerSearch(e.target.value)}
                placeholder={lang === 'bn' ? 'ডিলারের নাম, এলাকা বা ফোন দিয়ে খুঁজুন...' : 'Search dealer name, territory, or phone...'}
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsAddDealerOpen(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              {lang === 'bn' ? '+ নতুন ডিলার যুক্ত করুন' : '+ Register New Dealer'}
            </button>
          </div>

          {/* Add Dealer Modal */}
          {isAddDealerOpen && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-900 text-base">
                    {lang === 'bn' ? 'নতুন পাইকারি ডিলার রেজিস্টার করুন' : 'Register New Dealer / Agent'}
                  </h3>
                  <button
                    onClick={() => setIsAddDealerOpen(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleAddDealer} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ডিলারের নাম *' : 'Dealer Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={dlrName}
                        onChange={(e) => setDlrName(e.target.value)}
                        placeholder="e.g. Tanvir Traders"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ফোন নম্বর *' : 'Phone Number *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={dlrPhone}
                        onChange={(e) => setDlrPhone(e.target.value)}
                        placeholder="01812345678"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'এলাকা / টেরিটরি' : 'Territory'}
                      </label>
                      <input
                        type="text"
                        value={dlrTerritory}
                        onChange={(e) => setDlrTerritory(e.target.value)}
                        placeholder="Dhaka North / Rajshahi"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ডিলার টায়ার (Tier)' : 'Tier'}
                      </label>
                      <select
                        value={dlrTier}
                        onChange={(e) => setDlrTier(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="BRONZE">Bronze Dealer (10%)</option>
                        <option value="SILVER">Silver Dealer (12%)</option>
                        <option value="GOLD">Gold Dealer (15%)</option>
                        <option value="PLATINUM">Platinum Dealer (20%)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'কমিশন / ডিসকাউন্ট %' : 'Commission %'}
                      </label>
                      <input
                        type="number"
                        value={dlrCommission}
                        onChange={(e) => setDlrCommission(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'কে কে মাল দিচ্ছে (মাল সরবরাহকারী)' : 'Who Supplies Goods (Suppliers)'}
                    </label>
                    <input
                      type="text"
                      value={dlrWhoSuppliesGoods}
                      onChange={(e) => setDlrWhoSuppliesGoods(e.target.value)}
                      placeholder={lang === 'bn' ? 'e.g. ঢাকা সিল্ক হাব, পুরান ঢাকা লেদার, চায়না ইমপোর্ট' : 'e.g. Dhaka Silk Hub, Ctg Tech Import'}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'নোট' : 'Notes'}
                    </label>
                    <textarea
                      rows={2}
                      value={dlrNotes}
                      onChange={(e) => setDlrNotes(e.target.value)}
                      placeholder="Special dealer agreement terms..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsAddDealerOpen(false)}
                      className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                    >
                      {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900"
                    >
                      {lang === 'bn' ? 'রেজিস্টার ডিলার' : 'Register Dealer'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Edit Dealer Modal */}
          {editingDealer && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl my-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <Edit3 className="w-4 h-4 text-indigo-600" />
                    {lang === 'bn' ? 'ডিলার তথ্য এডিট করুন' : 'Edit Dealer Information'}
                  </h3>
                  <button
                    onClick={() => setEditingDealer(null)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleEditDealerSubmit} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ডিলারের নাম *' : 'Dealer Name *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={editingDealer.name || ''}
                        onChange={(e) => setEditingDealer({ ...editingDealer, name: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ফোন নম্বর *' : 'Phone Number *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={editingDealer.phone || ''}
                        onChange={(e) => setEditingDealer({ ...editingDealer, phone: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'এলাকা / টেরিটরি' : 'Territory'}
                      </label>
                      <input
                        type="text"
                        value={editingDealer.territory || ''}
                        onChange={(e) => setEditingDealer({ ...editingDealer, territory: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'ডিলার টায়ার (Tier)' : 'Tier'}
                      </label>
                      <select
                        value={editingDealer.tier || 'GOLD'}
                        onChange={(e) => setEditingDealer({ ...editingDealer, tier: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="BRONZE">Bronze Dealer (10%)</option>
                        <option value="SILVER">Silver Dealer (12%)</option>
                        <option value="GOLD">Gold Dealer (15%)</option>
                        <option value="PLATINUM">Platinum Dealer (20%)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {lang === 'bn' ? 'কমিশন / ডিসকাউন্ট %' : 'Commission %'}
                      </label>
                      <input
                        type="number"
                        value={editingDealer.commissionRatePercent || 15}
                        onChange={(e) => setEditingDealer({ ...editingDealer, commissionRatePercent: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'হোয়াটসঅ্যাপ নম্বর' : 'WhatsApp Number'}
                    </label>
                    <input
                      type="text"
                      value={editingDealer.whatsapp || ''}
                      onChange={(e) => setEditingDealer({ ...editingDealer, whatsapp: e.target.value })}
                      placeholder="01812345678"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'কে কে মাল দিচ্ছে (মাল সরবরাহকারী)' : 'Who Supplies Goods (Suppliers)'}
                    </label>
                    <input
                      type="text"
                      value={editingDealer.whoSuppliesGoods || ''}
                      onChange={(e) => setEditingDealer({ ...editingDealer, whoSuppliesGoods: e.target.value })}
                      placeholder={lang === 'bn' ? 'e.g. ঢাকা সিল্ক হাব, চট্টগ্রাম গ্যাজেট ইমপোর্টার্স' : 'e.g. Dhaka Silk Hub, Leather Importers'}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {lang === 'bn' ? 'নোট' : 'Notes'}
                    </label>
                    <textarea
                      rows={2}
                      value={editingDealer.notes || ''}
                      onChange={(e) => setEditingDealer({ ...editingDealer, notes: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setEditingDealer(null)}
                      className="px-4 py-2 border border-slate-300 rounded-lg text-slate-600 font-semibold cursor-pointer hover:bg-slate-50"
                    >
                      {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-950 text-white rounded-lg font-bold cursor-pointer hover:bg-indigo-900"
                    >
                      {lang === 'bn' ? 'আপডেট সংরক্ষণ করুন' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Dealers Grid */}
          {filteredDealers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              {lang === 'bn' ? 'কোনো ডিলার পাওয়া যায়নি। উপরে "+ নতুন ডিলার যুক্ত করুন" এ চাপ দিন।' : 'No dealers registered yet. Click "+ Register New Dealer" above.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDealers.map((dlr) => {
                const cleanWa = dlr.whatsapp
                  ? dlr.whatsapp.replace(/\D/g, '')
                  : dlr.phone.replace(/\D/g, '');
                const waUrl = `https://wa.me/${cleanWa.startsWith('88') ? cleanWa : `88${cleanWa}`}`;
                const dueVal = dlr.dueAmountBdt || 0;

                return (
                  <div
                    key={dlr.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-indigo-300 transition shadow-2xs space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                            <Users className="w-4 h-4 text-indigo-600 shrink-0" />
                            {dlr.name}
                          </h4>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {dlr.territory}
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                          {dlr.tier} TIER ({dlr.commissionRatePercent}%)
                        </span>
                      </div>

                      {/* Who Supplies Goods (কে কে মাল দিচ্ছে) */}
                      <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-[11px] text-indigo-950">
                        <div className="font-bold text-indigo-800 flex items-center gap-1 mb-0.5">
                          <Truck className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{lang === 'bn' ? 'কে কে মাল দিচ্ছে:' : 'Goods Supplied By:'}</span>
                        </div>
                        <p className="text-slate-700">
                          {dlr.whoSuppliesGoods || (lang === 'bn' ? 'রেজিস্টার্ড হাব ও সেন্ট্রাল ওয়্যারহাউজ' : 'Registered Hubs & Central Warehouse')}
                        </p>
                      </div>

                      {/* Payment & Dues Summary */}
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 font-medium">
                            {lang === 'bn' ? 'বকেয়া পাওনা (Dues):' : 'Total Due Payment:'}
                          </span>
                          <span
                            className={`font-mono font-bold text-sm ${
                              dueVal > 0 ? 'text-rose-600' : 'text-emerald-600'
                            }`}
                          >
                            {formatBdt(dueVal, lang)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">
                            {lang === 'bn' ? 'পরিশোধিত হিসাব:' : 'Settled Amount:'}
                          </span>
                          <span className="font-mono font-semibold text-emerald-700">
                            {formatBdt(dlr.settledAmountBdt || 0, lang)}
                          </span>
                        </div>
                        {dlr.outstandingInvoicesCount > 0 && (
                          <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-amber-800 font-semibold">
                            <span>{lang === 'bn' ? 'পেন্ডিং ইনভয়েস সংখ্যা:' : 'Pending Invoices:'}</span>
                            <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 font-mono">
                              {dlr.outstandingInvoicesCount} Invoices
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1 text-xs text-slate-600 font-mono">
                        <div className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <a href={`tel:${dlr.phone}`} className="hover:text-indigo-600 font-bold">
                            {dlr.phone}
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Action Row: Automatic Dealer Invoice Generator & Edit/Delete */}
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDealerForInvoice(dlr)}
                        className="w-full px-3 py-2 rounded-xl bg-indigo-950 hover:bg-indigo-900 text-white text-xs font-bold cursor-pointer transition flex items-center justify-center gap-2 shadow-xs"
                      >
                        <Receipt className="w-4 h-4 text-amber-400" />
                        {lang === 'bn' ? 'অটোমেটিক ইনভয়েস জেনারেটর' : 'Automatic Invoice Generator'}
                      </button>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          data-testid={`edit-dealer-btn-${dlr.id}`}
                          onClick={() => setEditingDealer(dlr)}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                          {lang === 'bn' ? 'এডিট' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          data-testid={`delete-dealer-btn-${dlr.id}`}
                          onClick={() => handleDeleteDealer(dlr.id)}
                          className="p-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center justify-center cursor-pointer shadow-2xs"
                          title={lang === 'bn' ? 'মুছে ফেলুন' : 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          AUTOMATIC DEALER INVOICE GENERATOR MODAL
      ========================================================================= */}
      {selectedDealerForInvoice && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 border border-slate-200 shadow-2xl my-8">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-950 text-amber-400 flex items-center justify-center font-black text-xl shadow-md">
                  K
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200">
                    {lang === 'bn' ? 'অফিসিয়াল ডিলার ইনভয়েস' : 'OFFICIAL DEALER INVOICE'}
                  </span>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {store?.name || 'Zavora Partner Store'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {store?.storeAddress || 'Islampur Commercial Hub, Dhaka'} • {store?.contactPhone || '01712345678'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDealerForInvoice(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Invoice Meta Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {lang === 'bn' ? 'বিল প্রাপক (Billed Dealer):' : 'Billed To (Dealer):'}
                </span>
                <div className="font-bold text-slate-900 text-sm">{selectedDealerForInvoice.name}</div>
                <div className="text-slate-600 font-mono">Phone: {selectedDealerForInvoice.phone}</div>
                <div className="text-slate-500">Territory: {selectedDealerForInvoice.territory}</div>
                <div className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  {selectedDealerForInvoice.tier} TIER ({selectedDealerForInvoice.commissionRatePercent}% Discount)
                </div>
              </div>

              <div className="space-y-1 sm:text-right font-mono">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-sans">
                  {lang === 'bn' ? 'ইনভয়েস নম্বর:' : 'Invoice Details:'}
                </span>
                <div className="font-bold text-indigo-950 text-sm">#INV-DLR-2026-{selectedDealerForInvoice.id}</div>
                <div className="text-slate-600">Date: {new Date().toLocaleDateString()}</div>
                <div className="text-rose-600 font-bold">
                  Payment Terms: Due Net 15 Days
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center justify-between">
                <span>{lang === 'bn' ? 'পণ্য ও পাইকারি হিসাব বিবরন' : 'Product & Wholesale Breakdown'}</span>
                <span className="text-slate-400 font-mono text-[11px]">BDT ৳</span>
              </h4>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 font-mono uppercase text-[10px] text-slate-600">
                      <th className="py-2.5 px-3">Item Description</th>
                      <th className="py-2.5 px-3 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-right">Retail Rate</th>
                      <th className="py-2.5 px-3 text-right">Dealer Rate</th>
                      <th className="py-2.5 px-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                    <tr>
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900">
                        Royal Zari Embroided Cotton Panjabi (Bulk Pack)
                      </td>
                      <td className="py-2.5 px-3 text-center">10 pcs</td>
                      <td className="py-2.5 px-3 text-right text-slate-500">৳ 2,450</td>
                      <td className="py-2.5 px-3 text-right text-indigo-700 font-bold">৳ 2,082</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">৳ 20,820</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900">
                        Executive Full Grain Leather Laptop Briefcase
                      </td>
                      <td className="py-2.5 px-3 text-center">5 pcs</td>
                      <td className="py-2.5 px-3 text-right text-slate-500">৳ 3,800</td>
                      <td className="py-2.5 px-3 text-right text-indigo-700 font-bold">৳ 3,230</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">৳ 16,150</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900">
                        ANC Active Noise Cancelling TWS Wireless Earbuds
                      </td>
                      <td className="py-2.5 px-3 text-center">8 pcs</td>
                      <td className="py-2.5 px-3 text-right text-slate-500">৳ 1,650</td>
                      <td className="py-2.5 px-3 text-right text-indigo-700 font-bold">৳ 1,402</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">৳ 11,216</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Summary Calculation */}
            <div className="bg-indigo-950 text-white rounded-2xl p-5 space-y-3 shadow-lg">
              <div className="flex items-center justify-between text-xs text-indigo-200">
                <span>Gross Retail Valuation (৳):</span>
                <span className="font-mono">৳ 56,700</span>
              </div>
              <div className="flex items-center justify-between text-xs text-amber-300">
                <span>Dealer Tier Commission Discount ({selectedDealerForInvoice.commissionRatePercent}%):</span>
                <span className="font-mono font-bold">- ৳ 8,514</span>
              </div>
              <div className="border-t border-indigo-800/80 pt-2 flex items-center justify-between text-sm font-bold text-white">
                <span>Net Invoice Amount:</span>
                <span className="font-mono text-base text-amber-400">৳ 48,186</span>
              </div>
              <div className="flex items-center justify-between text-xs text-emerald-300 pt-1">
                <span>Previously Settled Payments:</span>
                <span className="font-mono">৳ {selectedDealerForInvoice.settledAmountBdt.toLocaleString()}</span>
              </div>
              <div className="border-t border-indigo-800/80 pt-2 flex items-center justify-between text-sm font-black">
                <span className="text-rose-300 uppercase tracking-wide">
                  {lang === 'bn' ? 'বর্তমান বকেয়া পাওনা (Outstanding Due):' : 'Total Outstanding Due:'}
                </span>
                <span className="font-mono text-xl text-rose-400 bg-rose-950/60 px-3 py-1 rounded-xl border border-rose-800/50">
                  {formatBdt(selectedDealerForInvoice.dueAmountBdt, lang)}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              {selectedDealerForInvoice.dueAmountBdt > 0 && (
                <button
                  type="button"
                  onClick={() => handleSettleDealerDue(selectedDealerForInvoice.id)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {lang === 'bn' ? 'পেমেন্ট রিসিভ ও বকেয়া শূন্য করুন' : 'Mark Dues Settled & Paid'}
                </button>
              )}

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setCopiedInvoiceLink(true);
                    setTimeout(() => setCopiedInvoiceLink(false), 3000);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition flex items-center gap-1.5"
                >
                  <Copy className="w-4 h-4 text-slate-500" />
                  {copiedInvoiceLink
                    ? lang === 'bn' ? 'কপি হয়েছে!' : 'Copied!'
                    : lang === 'bn' ? 'ইনভয়েস লিংক কপি' : 'Copy Invoice'}
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition flex items-center gap-1.5 shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  {lang === 'bn' ? 'ইনভয়েস প্রিন্ট করুন' : 'Print Invoice'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
