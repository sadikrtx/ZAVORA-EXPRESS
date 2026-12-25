import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Edit3,
  FolderTree,
  Layers,
  Plus,
  X,
} from 'lucide-react';
import { EmptyStateCard } from './adminSharedUi';

interface AdminCategoriesCatalogViewProps {
  data: any;
  token: string;
  onRefresh: () => Promise<void> | void;
}

interface CategoryNode {
  id: number;
  nameEn: string;
  nameBn: string;
  slug: string;
  parentId: number | null;
  level: string;
  displayOrder: number;
  isActive: boolean;
  descriptionBn?: string | null;
  directCount: number;
  totalCount: number;
  children: CategoryNode[];
}

function matchCategoryText(product: any, cat: any): boolean {
  const cNameEn = String(cat.nameEn || '').trim().toLowerCase();
  const cNameBn = String(cat.nameBn || '').trim().toLowerCase();
  const cSlug = String(cat.slug || '').trim().toLowerCase();
  const cToken = cNameEn.split(/[&\s]+/)[0];
  const fields = [product.category, product.subCategory, product.childCategory]
    .filter(Boolean)
    .map((s) => String(s).trim().toLowerCase());
  return fields.some((val) => {
    if (val === cNameEn || val === cNameBn || val === cSlug) return true;
    if (cToken && cToken.length >= 4 && val.split(/[&\s]+/)[0] === cToken) return true;
    return false;
  });
}

export const AdminCategoriesCatalogView: React.FC<AdminCategoriesCatalogViewProps> = ({
  data,
  token,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<'TREE' | 'REQUESTS' | 'EXTERNAL'>('TREE');
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Clean empty Bangla form — NO pre-filled fake values!
  const [formNameBn, setFormNameBn] = useState('');
  const [formNameEn, setFormNameEn] = useState('');
  const [formParentId, setFormParentId] = useState('');
  const [formDescBn, setFormDescBn] = useState('');
  const [formOrder, setFormOrder] = useState('');

  const allCategories: any[] = data?.productCategories || [];
  const allProducts: any[] = data?.resellerProducts || [];
  const allRequests: any[] = data?.categoryRequests || [];
  const externalProducts: any[] = data?.marketplaceProducts || [];

  const { tree, unmatchedCount } = useMemo(() => {
    const byId = new Map<number, CategoryNode>();
    for (const c of allCategories) {
      byId.set(c.id, {
        id: c.id,
        nameEn: c.nameEn,
        nameBn: c.nameBn,
        slug: c.slug,
        parentId: c.parentId ?? null,
        level: c.level || (c.parentId ? 'SUBCATEGORY' : 'CATEGORY'),
        displayOrder: Number(c.displayOrder || 0),
        isActive: c.isActive !== false,
        descriptionBn: c.descriptionBn || null,
        directCount: 0,
        totalCount: 0,
        children: [],
      });
    }

    const matchedProductIds = new Set<number>();
    for (const prod of allProducts) {
      let hit = false;
      for (const node of byId.values()) {
        if (matchCategoryText(prod, node)) {
          node.directCount += 1;
          hit = true;
        }
      }
      if (hit) matchedProductIds.add(prod.id);
    }

    const roots: CategoryNode[] = [];
    for (const node of byId.values()) {
      if (node.parentId && byId.has(node.parentId)) {
        byId.get(node.parentId)!.children.push(node);
      } else {
        roots.push(node);
      }
    }

    const sortAndSum = (nodes: CategoryNode[]): number => {
      nodes.sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id);
      let sum = 0;
      for (const n of nodes) {
        const childSum = sortAndSum(n.children);
        n.totalCount = n.directCount + childSum;
        sum += n.totalCount;
      }
      return sum;
    };
    sortAndSum(roots);

    return {
      tree: roots,
      unmatchedCount: allProducts.length - matchedProductIds.size,
    };
  }, [allCategories, allProducts]);

  const openAddModal = (parentId?: number | null) => {
    setEditingCat(null);
    setFormNameBn('');
    setFormNameEn('');
    setFormParentId(parentId ? String(parentId) : '');
    setFormDescBn('');
    setFormOrder('');
    setModalOpen(true);
  };

  const openEditModal = (cat: CategoryNode) => {
    setEditingCat(cat);
    setFormNameBn(cat.nameBn || '');
    setFormNameEn(cat.nameEn || '');
    setFormParentId(cat.parentId ? String(cat.parentId) : '');
    setFormDescBn(cat.descriptionBn || '');
    setFormOrder(cat.displayOrder ? String(cat.displayOrder) : '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNameBn.trim() || !formNameEn.trim()) {
      setFeedback({ type: 'error', text: 'বাংলা এবং ইংরেজি উভয় নাম আবশ্যক।' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const parentIdNum = formParentId ? Number(formParentId) : null;
      const payload = {
        nameBn: formNameBn.trim(),
        nameEn: formNameEn.trim(),
        parentId: parentIdNum,
        level: parentIdNum ? 'SUBCATEGORY' : 'CATEGORY',
        descriptionBn: formDescBn.trim() || undefined,
        displayOrder: formOrder.trim() ? Number(formOrder) : undefined,
      };
      const url = editingCat
        ? `/api/admin/categories/${editingCat.id}`
        : '/api/admin/categories';
      const method = editingCat ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'সংরক্ষণ করা যায়নি।');
      setModalOpen(false);
      setFeedback({
        type: 'success',
        text: editingCat ? 'ক্যাটাগরি আপডেট করা হয়েছে।' : 'নতুন ক্যাটাগরি যোগ করা হয়েছে।',
      });
      await onRefresh();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'সংরক্ষণ ব্যর্থ হয়েছে।' });
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (siblings: CategoryNode[], index: number, direction: -1 | 1) => {
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= siblings.length) return;
    const current = siblings[index];
    const target = siblings[swapIdx];
    const nextOrderA = target.displayOrder === current.displayOrder ? swapIdx + 1 : target.displayOrder;
    const nextOrderB = target.displayOrder === current.displayOrder ? index + 1 : current.displayOrder;
    try {
      const hdr = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
      await Promise.all([
        fetch(`/api/admin/categories/${current.id}`, {
          method: 'PUT',
          headers: hdr,
          body: JSON.stringify({ displayOrder: nextOrderA }),
        }),
        fetch(`/api/admin/categories/${target.id}`, {
          method: 'PUT',
          headers: hdr,
          body: JSON.stringify({ displayOrder: nextOrderB }),
        }),
      ]);
      await onRefresh();
    } catch {
      setFeedback({ type: 'error', text: 'ক্রম পরিবর্তন করা যায়নি।' });
    }
  };

  const handleToggleActive = async (cat: CategoryNode) => {
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isActive: !cat.isActive }),
      });
      if (!res.ok) throw new Error('ব্যর্থ');
      await onRefresh();
    } catch {
      setFeedback({ type: 'error', text: 'স্ট্যাটাস পরিবর্তন করা যায়নি।' });
    }
  };

  const handleReviewRequest = async (id: number, decision: 'APPROVED' | 'REJECTED') => {
    try {
      const res = await fetch(`/api/admin/category-requests/${id}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: decision, adminNote: '' }),
      });
      if (!res.ok) throw new Error('ব্যর্থ');
      setFeedback({
        type: 'success',
        text: decision === 'APPROVED' ? 'অনুরোধ অনুমোদিত হয়েছে।' : 'অনুরোধ প্রত্যাখ্যাত হয়েছে।',
      });
      await onRefresh();
    } catch {
      setFeedback({ type: 'error', text: 'অনুরোধ পর্যালোচনা করা যায়নি।' });
    }
  };

  const renderNodes = (nodes: CategoryNode[], depth = 0): React.ReactNode =>
    nodes.map((node, idx) => {
      const hasChildren = node.children.length > 0;
      const isOpen = expanded[node.id] ?? depth === 0;
      return (
        <div key={node.id}>
          <div
            className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 hover:bg-slate-50/80 transition-colors ${
              depth > 0 ? 'bg-slate-50/30' : 'bg-white'
            }`}
            style={{ paddingLeft: `${16 + depth * 24}px` }}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() => setExpanded((p) => ({ ...p, [node.id]: !isOpen }))}
                  className="p-1 rounded hover:bg-slate-200/70 text-slate-600 cursor-pointer shrink-0"
                  aria-label="সাব-ক্যাটাগরি দেখান"
                >
                  {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              ) : (
                <span className="w-6 shrink-0" />
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-slate-900 truncate">{node.nameBn}</span>
                  <span className="text-xs text-slate-500 truncate">({node.nameEn})</span>
                  {!node.isActive && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-500">
                      লুকানো
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  ক্রম: {node.displayOrder} · পণ্য:{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {node.directCount.toLocaleString('bn-BD')}
                  </strong>
                  {hasChildren && (
                    <span className="text-slate-400">
                      {' '}
                      (উপ-ক্যাটাগরিসহ {node.totalCount.toLocaleString('bn-BD')})
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => handleReorder(nodes, idx, -1)}
                title="উপরে তুলুন"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 disabled:opacity-25 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === nodes.length - 1}
                onClick={() => handleReorder(nodes, idx, 1)}
                title="নিচে নামান"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 disabled:opacity-25 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              {depth < 2 && (
                <button
                  type="button"
                  onClick={() => openAddModal(node.id)}
                  title="সাব-ক্যাটাগরি যোগ করুন"
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => openEditModal(node)}
                title="সম্পাদনা করুন"
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleToggleActive(node)}
                className={`h-7 px-2 rounded-md border text-[11px] font-semibold cursor-pointer ${
                  node.isActive
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {node.isActive ? 'সক্রিয়' : 'বন্ধ'}
              </button>
            </div>
          </div>
          {hasChildren && isOpen && renderNodes(node.children, depth + 1)}
        </div>
      );
    });

  const pendingReqCount = allRequests.filter(
    (r) => String(r.status || '').toUpperCase() === 'PENDING'
  ).length;

  return (
    <div className="space-y-4" data-testid="admin-categories-catalog-panel">
      {/* Header Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-100 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSubTab('TREE')}
            className={`flex-1 sm:flex-initial h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
              subTab === 'TREE' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            ক্যাটাগরি ট্রি ({allCategories.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('REQUESTS')}
            className={`flex-1 sm:flex-initial h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
              subTab === 'REQUESTS' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            অনুরোধ ({pendingReqCount})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('EXTERNAL')}
            className={`flex-1 sm:flex-initial h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
              subTab === 'EXTERNAL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            বাইরের ক্যাটালগ ({externalProducts.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => openAddModal(null)}
          className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>নতুন ক্যাটাগরি</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="underline cursor-pointer">
            বন্ধ
          </button>
        </div>
      )}

      {subTab === 'TREE' && (
        <div className="space-y-3">
          {unmatchedCount > 0 && (
            <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              মোট <strong>{allProducts.length.toLocaleString('bn-BD')}টি</strong> পণ্যের মধ্যে{' '}
              <strong>{unmatchedCount.toLocaleString('bn-BD')}টি</strong> পণ্যের ক্যাটাগরি নাম এখনো
              কোনো মূল ট্রির সাথে সরাসরি মেলেনি — পণ্য তালিকা থেকে ক্যাটাগরি মিলিয়ে নিতে পারেন।
            </div>
          )}

          {tree.length === 0 ? (
            <EmptyStateCard
              icon={FolderTree}
              title="কোনো ক্যাটাগরি তৈরি করা হয়নি"
              description="নতুন ক্যাটাগরি যোগ করে আপনার পণ্যের তালিকা সাজান।"
              actionLabel="প্রথম ক্যাটাগরি যোগ করুন"
              onAction={() => openAddModal(null)}
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              {renderNodes(tree, 0)}
            </div>
          )}
        </div>
      )}

      {subTab === 'REQUESTS' && (
        allRequests.length === 0 ? (
          <EmptyStateCard
            icon={Layers}
            title="কোনো ক্যাটাগরি অনুরোধ নেই"
            description="বিক্রেতারা নতুন ক্যাটাগরির জন্য আবেদন করলে এখানে দেখতে পাবেন।"
          />
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {allRequests.map((req) => (
              <div key={req.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-900">
                    {req.requestedNameBn || req.requestedNameEn}
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    {req.requestedNameEn} · {req.requesterEmail || 'বিক্রেতা'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {String(req.status || '').toUpperCase() === 'PENDING' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleReviewRequest(req.id, 'APPROVED')}
                        className="h-8 px-3 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                      >
                        অনুমোদন
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewRequest(req.id, 'REJECTED')}
                        className="h-8 px-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-semibold cursor-pointer"
                      >
                        বাতিল
                      </button>
                    </>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                      {req.status === 'APPROVED' ? 'অনুমোদিত' : 'বাতিল'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {subTab === 'EXTERNAL' && (
        externalProducts.length === 0 ? (
          <EmptyStateCard
            icon={Layers}
            title="বাইরের ক্যাটালগে কোনো পণ্য নেই"
            description="ইন্টিগ্রেশন থেকে কোনো পণ্য সিঙ্ক হলে তা এখানে দেখা যাবে।"
          />
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {externalProducts.map((p: any) => (
              <div key={p.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{p.titleBn || p.title}</div>
                  <div className="text-slate-500 font-mono text-[11px]">{p.sku || '—'}</div>
                </div>
                <span className="font-bold text-slate-900 tabular-nums shrink-0">
                  ৳{Number(p.wholesalePriceBdt || p.recommendedRetailBdt || 0).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        )
      )}

      {/* Clean Empty-Field Bangla Add/Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !saving && setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingCat ? 'ক্যাটাগরি সম্পাদনা' : 'নতুন ক্যাটাগরি যোগ করুন'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">
                  বাংলা নাম <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formNameBn}
                  onChange={(e) => setFormNameBn(e.target.value)}
                  placeholder="যেমন: পোশাক ও ফ্যাশন"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">
                  ইংরেজি নাম <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formNameEn}
                  onChange={(e) => setFormNameEn(e.target.value)}
                  placeholder="যেমন: Apparel & Fashion"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800 block">মূল ক্যাটাগরি (ঐচ্ছিক)</label>
                  <select
                    value={formParentId}
                    onChange={(e) => setFormParentId(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                  >
                    <option value="">মূল ক্যাটাগরি হিসেবে রাখুন</option>
                    {allCategories
                      .filter((c) => !editingCat || c.id !== editingCat.id)
                      .map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.nameBn}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-800 block">প্রদর্শনের ক্রম</label>
                  <input
                    type="number"
                    min={1}
                    value={formOrder}
                    onChange={(e) => setFormOrder(e.target.value)}
                    placeholder="যেমন: ১"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)</label>
                <textarea
                  rows={2}
                  value={formDescBn}
                  onChange={(e) => setFormDescBn(e.target.value)}
                  placeholder="ক্যাটাগরি সম্পর্কে সংক্ষিপ্ত তথ্য..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-slate-400 resize-none"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'সংরক্ষণ হচ্ছে...' : editingCat ? 'আপডেট করুন' : 'যোগ করুন'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
