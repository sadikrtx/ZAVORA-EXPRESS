import fs from 'node:fs';

const filePath = 'src/components/ResellerDashboardView.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const targetStr = `                                <button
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

const replacementStr = `                                {isOwnProduct && (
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

if (content.includes(targetStr)) {
  content = content.replace(targetStr, replacementStr);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Successfully wrapped product-performance-icon-btn in isOwnProduct');
} else {
  console.log('Target string for performance button not matched');
}
