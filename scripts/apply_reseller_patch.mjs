import fs from 'node:fs';
import path from 'node:path';

const resellerDashPath = path.resolve('src/components/ResellerDashboardView.tsx');
let content = fs.readFileSync(resellerDashPath, 'utf8');

// 1. Update product click in table to enforce ownership check
const oldClickBlock = `                            {/* Product Image & Name (Clickable to open full Product Performance page) */}
                            <td className="py-3.5 px-4">
                              <div
                                onClick={() => openProductPerformancePage(prod.id)}
                                data-testid={\`product-performance-link-\${prod.id}\`}
                                className="flex items-center gap-3 cursor-pointer group select-none"
                                title={lang === 'bn' ? 'প্রোডাক্ট পারফরম্যান্স ড্যাশবোর্ড দেখতে ক্লিক করুন' : 'Click to open Product Performance & Analytics'}
                              >`;

const newClickBlock = `                            {/* Product Image & Name (Clickable to open full Product Performance page for own products) */}
                            <td className="py-3.5 px-4">
                              <div
                                onClick={() => {
                                  if (isOwnProduct) {
                                    openProductPerformancePage(prod.id);
                                  } else {
                                    showNotice(
                                      'error',
                                      lang === 'bn'
                                        ? 'শুধুমাত্র আপনার নিজস্ব তৈরি করা প্রোডাক্টের পারফরম্যান্স রিপোর্ট দেখা সম্ভব। অন্য কোনো প্রোডাক্টের পারফরম্যান্স দেখার অনুমতি নেই।'
                                        : 'Performance analytics is only available for your own products. Access to imported or other products is restricted.'
                                    );
                                  }
                                }}
                                data-testid={\`product-performance-link-\${prod.id}\`}
                                className={\`flex items-center gap-3 select-none \${
                                  isOwnProduct ? 'cursor-pointer group' : 'cursor-default'
                                }\`}
                                title={
                                  isOwnProduct
                                    ? (lang === 'bn' ? 'প্রোডাক্ট পারফরম্যান্স ড্যাশবোর্ড দেখতে ক্লিক করুন' : 'Click to open Product Performance & Analytics')
                                    : (lang === 'bn' ? 'শুধুমাত্র নিজস্ব প্রোডাক্টের পারফরম্যান্স দেখা যাবে' : 'Performance is only available for own products')
                                }
                              >`;

if (content.includes(oldClickBlock)) {
  content = content.replace(oldClickBlock, newClickBlock);
  console.log('Successfully updated product row click handler in ResellerDashboardView.tsx');
} else {
  console.log('oldClickBlock not found, checking if already updated');
}

// 2. Hide performance button for non-own products
const oldPerfBtnBlock = `                              {/* Actions: Clearly Visible "View Performance" Button + Edit + Pause/Play */}
                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  data-testid={\`product-performance-icon-btn-\${prod.id}\`}
                                  title={lang === 'bn' ? 'প্রোডাক্ট পারফরম্যান্স ও অ্যানালিটিক্স' : 'View Product Performance & Analytics'}
                                  aria-label="View Performance"
                                  onClick={() => openProductPerformancePage(prod.id)}
                                  className="px-2.5 h-8 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-600 text-indigo-700 hover:text-white inline-flex items-center justify-center gap-1 text-[11px] font-bold transition-colors cursor-pointer shadow-2xs"
                                >
                                  <BarChart3 className="w-3.5 h-3.5" />
                                  <span className="hidden xl:inline">
                                    {lang === 'bn' ? 'পারফরম্যান্স' : 'Performance'}
                                  </span>
                                </button>`;

const newPerfBtnBlock = `                              {/* Actions: View Performance Button (Strictly Own Products Only) + Edit + Pause/Play */}
                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {isOwnProduct && (
                                  <button
                                    type="button"
                                    data-testid={\`product-performance-icon-btn-\${prod.id}\`}
                                    title={lang === 'bn' ? 'প্রোডাক্ট পারফরম্যান্স ও অ্যানালিটিক্স' : 'View Product Performance & Analytics'}
                                    aria-label="View Performance"
                                    onClick={() => openProductPerformancePage(prod.id)}
                                    className="px-2.5 h-8 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-600 text-indigo-700 hover:text-white inline-flex items-center justify-center gap-1 text-[11px] font-bold transition-colors cursor-pointer shadow-2xs"
                                  >
                                    <BarChart3 className="w-3.5 h-3.5" />
                                    <span className="hidden xl:inline">
                                      {lang === 'bn' ? 'পারফরম্যান্স' : 'Performance'}
                                    </span>
                                  </button>
                                )}`;

if (content.includes(oldPerfBtnBlock)) {
  content = content.replace(oldPerfBtnBlock, newPerfBtnBlock);
  console.log('Successfully restricted performance action button to own products');
} else {
  console.log('oldPerfBtnBlock not found, checking if already updated');
}

// 3. Add delivery zone handlers: handleOpenEditZone, handleSaveEditedZone, handleDeleteZone
const targetZoneHandlersAnchor = `  const handleToggleZoneEnabled = async (zoneId: string, enabled: boolean) => {`;
const newZoneHandlers = `  const handleOpenEditZone = (zone: DeliveryZone) => {
    setEditingDeliveryZone(zone);
    setEditZoneLabelBn(zone.labelBn || zone.nameBn || '');
    setEditZoneLabelEn(zone.labelEn || zone.nameEn || '');
    setEditZoneChargeBdt(String(zone.chargeBdt ?? 60));
    setEditZoneDivision(zone.division || 'Dhaka');
    setEditZoneEta(zone.etaText || zone.estimatedDaysBn || '2-3 Days');
    setEditZoneEnabled(zone.enabled ?? true);
  };

  const handleSaveEditedZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDeliveryZone) return;
    const charge = Math.max(0, Number(editZoneChargeBdt || 0));
    const updated = updateResellerDeliveryZone(deliveryZones, editingDeliveryZone.id, {
      labelBn: editZoneLabelBn.trim() || editingDeliveryZone.labelBn,
      labelEn: editZoneLabelEn.trim() || editingDeliveryZone.labelEn,
      chargeBdt: charge,
      division: editZoneDivision.trim() || editingDeliveryZone.division,
      etaText: editZoneEta.trim() || editingDeliveryZone.etaText,
      enabled: editZoneEnabled,
    });
    setDeliveryZones(updated);
    setEditingDeliveryZone(null);
    await handleSaveDeliveryZonesToServer(
      updated,
      'ডেলিভারি জোন সফলভাবে এডিট করা হয়েছে!',
      'Delivery zone updated successfully!'
    );
  };

  const handleDeleteZone = async (zoneId: string, zoneName: string) => {
    if (deliveryZones.length <= 1) {
      showNotice(
        'error',
        lang === 'bn'
          ? 'কমপক্ষে একটি সক্রিয় ডেলিভারি জোন রাখা আবশ্যক।'
          : 'At least one delivery zone is required.'
      );
      return;
    }
    const confirmDelete = window.confirm(
      lang === 'bn'
        ? \`আপনি কি নিশ্চিতভাবে "\${zoneName}" ডেলিভারি জোনটি মুছে ফেলতে চান?\`
        : \`Are you sure you want to delete delivery zone "\${zoneName}"?\`
    );
    if (!confirmDelete) return;

    const result = deleteResellerDeliveryZone(deliveryZones, zoneId);
    if (!result.success) {
      showNotice(
        'error',
        lang === 'bn' ? (result.error || 'জোন মোছা সম্ভব হয়নি') : (result.error || 'Failed to delete delivery zone')
      );
      return;
    }
    setDeliveryZones(result.zones);
    if (editingDeliveryZone?.id === zoneId) {
      setEditingDeliveryZone(null);
    }
    await handleSaveDeliveryZonesToServer(
      result.zones,
      'ডেলিভারি জোন সফলভাবে মুছে ফেলা হয়েছে!',
      'Delivery zone deleted successfully!'
    );
  };

  const handleToggleZoneEnabled = async (zoneId: string, enabled: boolean) => {`;

if (content.includes(targetZoneHandlersAnchor) && !content.includes('handleOpenEditZone')) {
  content = content.replace(targetZoneHandlersAnchor, newZoneHandlers);
  console.log('Successfully added delivery zone edit and delete handlers');
}

// 4. Update Delivery Zones Table Header: add Action column
const oldZonesHeader = `                        <th className="py-3.5 px-4 text-center">
                          {lang === 'bn' ? 'স্ট্যাটাস (চালু / বন্ধ)' : 'Status (Active / Off)'}
                        </th>
                      </tr>`;

const newZonesHeader = `                        <th className="py-3.5 px-4 text-center">
                          {lang === 'bn' ? 'স্ট্যাটাস (চালু / বন্ধ)' : 'Status (Active / Off)'}
                        </th>
                        <th className="py-3.5 px-4 text-right">
                          {lang === 'bn' ? 'অ্যাকশন' : 'Actions'}
                        </th>
                      </tr>`;

if (content.includes(oldZonesHeader)) {
  content = content.replace(oldZonesHeader, newZonesHeader);
  console.log('Successfully added Action column header to delivery zones table');
}

// 5. Update Delivery Zones Table Row: add Action buttons (Edit & Delete)
const oldZonesRowEnd = `                              <span>
                                {zone.enabled
                                  ? lang === 'bn'
                                    ? 'চালু আছে (Active)'
                                    : 'Active'
                                  : lang === 'bn'
                                  ? 'বন্ধ আছে — চালু করুন'
                                  : 'Disabled — Enable'}
                              </span>
                            </button>
                          </td>
                        </tr>`;

const newZonesRowEnd = `                              <span>
                                {zone.enabled
                                  ? lang === 'bn'
                                    ? 'চালু আছে (Active)'
                                    : 'Active'
                                  : lang === 'bn'
                                  ? 'বন্ধ আছে — চালু করুন'
                                  : 'Disabled — Enable'}
                              </span>
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                data-testid={\`delivery-zone-edit-btn-\${zone.id}\`}
                                title={lang === 'bn' ? 'জোন এডিট করুন' : 'Edit Zone'}
                                aria-label="Edit Zone"
                                onClick={() => handleOpenEditZone(zone)}
                                className="w-8 h-8 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                data-testid={\`delivery-zone-delete-btn-\${zone.id}\`}
                                title={lang === 'bn' ? 'জোন ডিলিট করুন' : 'Delete Zone'}
                                aria-label="Delete Zone"
                                onClick={() => handleDeleteZone(zone.id, lang === 'bn' ? zone.labelBn : zone.labelEn)}
                                className="w-8 h-8 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 inline-flex items-center justify-center transition cursor-pointer shadow-2xs"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>`;

if (content.includes(oldZonesRowEnd)) {
  content = content.replace(oldZonesRowEnd, newZonesRowEnd);
  console.log('Successfully added Action buttons to delivery zones rows');
}

// 6. Add Edit Delivery Zone Modal below the table
const deliveryZonesEndAnchor = `                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              11. PROFIT, ANALYTICS AND ACCOUNTING (SECTION 11)
          ================================================================ */}`;

const editZoneModalJsx = `                </div>
              </div>

              {/* Edit Delivery Zone Modal */}
              {editingDeliveryZone && (
                <div
                  data-testid="edit-delivery-zone-modal"
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
                >
                  <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                      <div className="flex items-center gap-2">
                        <Edit3 className="w-4 h-4 text-indigo-600" />
                        <h3 className="text-sm font-bold text-slate-900">
                          {lang === 'bn' ? 'ডেলিভারি জোন এডিট করুন' : 'Edit Delivery Zone'}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingDeliveryZone(null)}
                        className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 inline-flex items-center justify-center transition cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <form onSubmit={handleSaveEditedZone} className="p-6 space-y-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-700">
                          {lang === 'bn' ? 'জোনের নাম (বাংলা)' : 'Zone Name (Bangla)'}
                        </label>
                        <input
                          type="text"
                          required
                          data-testid="edit-delivery-zone-name-bn-input"
                          value={editZoneLabelBn}
                          onChange={(e) => setEditZoneLabelBn(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-700">
                          {lang === 'bn' ? 'জোনের নাম (ইংরেজি)' : 'Zone Name (English)'}
                        </label>
                        <input
                          type="text"
                          required
                          data-testid="edit-delivery-zone-name-en-input"
                          value={editZoneLabelEn}
                          onChange={(e) => setEditZoneLabelEn(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-slate-700">
                            {lang === 'bn' ? 'বিভাগ / অঞ্চল' : 'Division / Region'}
                          </label>
                          <input
                            type="text"
                            required
                            data-testid="edit-delivery-zone-division-input"
                            value={editZoneDivision}
                            onChange={(e) => setEditZoneDivision(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-semibold text-slate-700">
                            {lang === 'bn' ? 'ডেলিভারি চার্জ (৳)' : 'Delivery Charge (৳)'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            required
                            data-testid="edit-delivery-zone-charge-input"
                            value={editZoneChargeBdt}
                            onChange={(e) => setEditZoneChargeBdt(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-700">
                          {lang === 'bn' ? 'সম্ভাব্য ডেলিভারি সময় (ETA)' : 'Estimated Time (ETA)'}
                        </label>
                        <input
                          type="text"
                          data-testid="edit-delivery-zone-eta-input"
                          value={editZoneEta}
                          onChange={(e) => setEditZoneEta(e.target.value)}
                          placeholder="e.g. 2-3 Days"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white text-xs text-slate-900 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                        <label className="text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editZoneEnabled}
                            onChange={(e) => setEditZoneEnabled(e.target.checked)}
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                          />
                          <span>
                            {lang === 'bn'
                              ? 'এই জোনটি চেকআউটে চালু রাখুন'
                              : 'Keep this zone enabled at checkout'}
                          </span>
                        </label>
                      </div>

                      <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setEditingDeliveryZone(null)}
                          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
                        >
                          {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                        </button>
                        <button
                          type="submit"
                          disabled={savingDeliveryZones}
                          data-testid="save-edited-delivery-zone-btn"
                          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-60"
                        >
                          {lang === 'bn' ? 'পরিবর্তন সংরক্ষণ করুন' : 'Save Changes'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================================================================
              11. PROFIT, ANALYTICS AND ACCOUNTING (SECTION 11)
          ================================================================ */}`;

if (content.includes(deliveryZonesEndAnchor)) {
  content = content.replace(deliveryZonesEndAnchor, editZoneModalJsx);
  console.log('Successfully inserted Edit Delivery Zone Modal');
}

fs.writeFileSync(resellerDashPath, content, 'utf8');
console.log('ResellerDashboardView.tsx written successfully.');
