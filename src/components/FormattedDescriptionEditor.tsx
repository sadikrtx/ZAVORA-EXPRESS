import React, { useState, useRef, useEffect } from 'react';
import {
  Bold,
  Underline,
  Eraser,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Indent,
  Outdent,
  Table as TableIcon,
  Link as LinkIcon,
  Image as ImageIcon,
  Video as VideoIcon,
  Wand2,
  ChevronDown,
  Upload,
  Check,
  X,
  RotateCcw,
  Type,
} from 'lucide-react';
import { parseGoogleDriveImageUrl } from '../utils/businessRules';

export interface FormattedDescriptionEditorProps {
  value: string;
  onChange: (val: string) => void;
  lang?: 'en' | 'bn';
  placeholder?: string;
  rows?: number;
  showCardWrapper?: boolean;
  label?: string;
  subtitle?: string;
  required?: boolean;
}

interface FontOption {
  name: string;
  label: string;
  family: string;
  group: 'bn' | 'en';
  sample: string;
}

const FONT_OPTIONS: FontOption[] = [
  // English Fonts
  { name: 'Arial', label: 'Arial', family: 'Arial, Helvetica, sans-serif', group: 'en', sample: 'Abc' },
  { name: 'Inter', label: 'Inter', family: "'Inter', sans-serif", group: 'en', sample: 'Abc' },
  { name: 'Poppins', label: 'Poppins', family: "'Poppins', sans-serif", group: 'en', sample: 'Abc' },
  { name: 'Roboto', label: 'Roboto', family: "'Roboto', sans-serif", group: 'en', sample: 'Abc' },
  { name: 'Montserrat', label: 'Montserrat', family: "'Montserrat', sans-serif", group: 'en', sample: 'Abc' },
  { name: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans', family: "'Plus Jakarta Sans', sans-serif", group: 'en', sample: 'Abc' },
  { name: 'Georgia', label: 'Georgia', family: 'Georgia, serif', group: 'en', sample: 'Abc' },
  { name: 'Times New Roman', label: 'Times New Roman', family: "'Times New Roman', Times, serif", group: 'en', sample: 'Abc' },
  { name: 'Courier New', label: 'Courier New', family: "'Courier New', Courier, monospace", group: 'en', sample: 'Abc' },
  // Bengali Fonts
  { name: 'Hind Siliguri', label: 'Hind Siliguri (হিন্দ শিলিগুড়ি)', family: "'Hind Siliguri', sans-serif", group: 'bn', sample: 'অআই' },
  { name: 'Noto Sans Bengali', label: 'Noto Sans Bangla (নোটো স্যান্স)', family: "'Noto Sans Bengali', sans-serif", group: 'bn', sample: 'অআই' },
  { name: 'Anek Bangla', label: 'Anek Bangla (অনেক বাংলা)', family: "'Anek Bangla', sans-serif", group: 'bn', sample: 'অআই' },
  { name: 'Baloo Da 2', label: 'Baloo Da 2 (বালু দা ২)', family: "'Baloo Da 2', sans-serif", group: 'bn', sample: 'অআই' },
  { name: 'Tiro Bangla', label: 'Tiro Bangla (তিরো বাংলা)', family: "'Tiro Bangla', serif", group: 'bn', sample: 'অআই' },
  { name: 'Atma', label: 'Atma (আত্মা স্টাইলিশ)', family: "'Atma', cursive", group: 'bn', sample: 'অআই' },
  { name: 'Galada', label: 'Galada (গলাদা ক্যালিগ্রাফি)', family: "'Galada', cursive", group: 'bn', sample: 'অআই' },
  { name: 'SolaimanLipi', label: 'SolaimanLipi (সোলাইমানলিপি)', family: "'SolaimanLipi', 'Hind Siliguri', sans-serif", group: 'bn', sample: 'অআই' },
  { name: 'Kalpurush', label: 'Kalpurush (কালপুরুষ)', family: "'Kalpurush', 'Noto Sans Bengali', sans-serif", group: 'bn', sample: 'অআই' },
];

const TEXT_COLORS = [
  '#000000', '#424242', '#636363', '#9C9C94', '#CEC6CE', '#EFEFEF', '#F7F7F7', '#FFFFFF',
  '#FF0000', '#FF9C00', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#9C00FF', '#FF00FF',
  '#F7C6CE', '#FFE7CE', '#FFEFC6', '#D6EFD6', '#CEDEE7', '#CEE7F7', '#D6D6E7', '#E7D6DE',
  '#E79C9C', '#FFC69C', '#FFE79C', '#B5D6A5', '#A5C6CE', '#9CC6EF', '#B5A5D6', '#D6A5BD',
  '#E45649', '#F78C6C', '#E5C07B', '#98C379', '#56B6C2', '#61AFEF', '#C678DD', '#BE5046',
  '#990000', '#B45F06', '#BF9000', '#38761D', '#134F5C', '#0B5394', '#351C75', '#741B47',
];

const BG_COLORS = [
  '#FFFF00', '#00FF00', '#00FFFF', '#FF00FF', '#0000FF', '#FF0000', '#000080', '#008080',
  '#FEF08A', '#BBF7D0', '#BFDBFE', '#FBCFE8', '#DDD6FE', '#FED7AA', '#FECACA', '#E2E8F0',
  '#FDE047', '#86EFAC', '#93C5FD', '#F9A8D4', '#C4B5FD', '#FDBA74', '#FCA5A5', '#CBD5E1',
  '#FACC15', '#4ADE80', '#60A5FA', '#F472B6', '#A78BFA', '#FB923C', '#F87171', '#94A3B8',
  '#FEF9C3', '#DCFCE7', '#DBEAFE', '#FCE7F3', '#EDE9FE', '#FFEDD5', '#FEE2E2', '#F8FAFC',
];

const FONT_SIZES = [
  { label: '12px (Small)', sizePt: '12px', cmdVal: '2' },
  { label: '14px (Normal)', sizePt: '14px', cmdVal: '3' },
  { label: '16px (Medium)', sizePt: '16px', cmdVal: '4' },
  { label: '18px (Large)', sizePt: '18px', cmdVal: '4' },
  { label: '22px (Subheading)', sizePt: '22px', cmdVal: '5' },
  { label: '28px (Title)', sizePt: '28px', cmdVal: '6' },
  { label: '34px (Display)', sizePt: '34px', cmdVal: '7' },
];

type ActivePopover =
  | null
  | 'STYLE'
  | 'FONT_FAMILY'
  | 'FONT_SIZE'
  | 'COLOR'
  | 'PARAGRAPH'
  | 'TABLE'
  | 'LINK'
  | 'IMAGE'
  | 'VIDEO';

function convertVideoUrlToEmbed(rawUrl: string): { type: 'iframe' | 'video'; src: string } | null {
  const url = rawUrl.trim();
  if (!url) return null;

  // YouTube watch / youtu.be / shorts
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
  );
  if (ytMatch && ytMatch[1]) {
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}`,
    };
  }

  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      type: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  // Google Drive file link -> preview iframe
  const gdriveMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (url.includes('drive.google.com') && gdriveMatch && gdriveMatch[1]) {
    return {
      type: 'iframe',
      src: `https://drive.google.com/file/d/${gdriveMatch[1]}/preview`,
    };
  }

  // Direct video file or data URL
  return {
    type: 'video',
    src: url,
  };
}

export const FormattedDescriptionEditor: React.FC<FormattedDescriptionEditorProps> = ({
  value,
  onChange,
  lang = 'bn',
  placeholder,
  rows = 8,
  showCardWrapper = false,
  label = 'Description',
  subtitle = 'Full product details shown on the product page',
  required = true,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const toolbarContainerRef = useRef<HTMLDivElement>(null);
  const savedSelectionRef = useRef<Range | null>(null);

  const [activePopover, setActivePopover] = useState<ActivePopover>(null);
  const [selectedFont, setSelectedFont] = useState<FontOption>(FONT_OPTIONS[0]); // Arial default as in screenshot
  const [selectedFontSize, setSelectedFontSize] = useState<string>('14px');
  const [currentTextColor, setCurrentTextColor] = useState<string>('#1E293B');
  const [currentBgColor, setCurrentBgColor] = useState<string>('#FFFF00');
  const [lineHeight, setLineHeight] = useState<string>('1.6');
  const [textDir, setTextDir] = useState<'ltr' | 'rtl'>('ltr');
  const [editorMinHeight, setEditorMinHeight] = useState<number>(Math.max(210, rows * 28));

  // Table Hover Grid State
  const [tableHoverRows, setTableHoverRows] = useState<number>(3);
  const [tableHoverCols, setTableHoverCols] = useState<number>(3);

  // Link Modal State
  const [linkText, setLinkText] = useState<string>('');
  const [linkUrl, setLinkUrl] = useState<string>('');
  const [linkNewTab, setLinkNewTab] = useState<boolean>(true);

  // Image Modal State
  const [imageTab, setImageTab] = useState<'UPLOAD' | 'URL'>('UPLOAD');
  const [imageUrlInput, setImageUrlInput] = useState<string>('');
  const [uploadedImageDataUrl, setUploadedImageDataUrl] = useState<string>('');
  const [imageWidthPercent, setImageWidthPercent] = useState<'100%' | '75%' | '50%' | '25%'>('100%');
  const [imageAltText, setImageAltText] = useState<string>('');

  // Video Modal State
  const [videoTab, setVideoTab] = useState<'URL' | 'UPLOAD'>('URL');
  const [videoUrlInput, setVideoUrlInput] = useState<string>('');
  const [uploadedVideoDataUrl, setUploadedVideoDataUrl] = useState<string>('');

  // Sync external `value` changes into contentEditable without resetting cursor during typing
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const normalizedIncoming = value || '';
    if (el.innerHTML !== normalizedIncoming) {
      // Only update if editor is not focused or if value was cleared/loaded externally
      if (document.activeElement !== el || normalizedIncoming === '') {
        // If plain text without HTML tags, preserve line breaks nicely
        if (normalizedIncoming && !/<[a-z][\s\S]*>/i.test(normalizedIncoming)) {
          el.innerHTML = normalizedIncoming
            .split('\n')
            .map((line) => `<p>${line || '<br>'}</p>`)
            .join('');
        } else {
          el.innerHTML = normalizedIncoming;
        }
      }
    }
  }, [value]);

  // Close popovers when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        toolbarContainerRef.current &&
        !toolbarContainerRef.current.contains(e.target as Node)
      ) {
        setActivePopover(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    if (savedSelectionRef.current) {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(savedSelectionRef.current);
      }
    }
  };

  const emitChange = () => {
    if (!editorRef.current) return;
    onChange(editorRef.current.innerHTML);
  };

  const runCmd = (command: string, arg?: string) => {
    restoreSelection();
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand(command, false, arg);
    saveSelection();
    emitChange();
  };

  const insertHtmlAtCursor = (html: string) => {
    restoreSelection();
    const el = editorRef.current;
    if (!el) return;

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const temp = document.createElement('div');
      temp.innerHTML = html;
      const frag = document.createDocumentFragment();
      let node: ChildNode | null = null;
      let lastNode: ChildNode | null = null;
      while ((node = temp.firstChild)) {
        lastNode = frag.appendChild(node);
      }
      range.insertNode(frag);
      if (lastNode) {
        const nextRange = range.cloneRange();
        nextRange.setStartAfter(lastNode);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
        savedSelectionRef.current = nextRange.cloneRange();
      }
    } else {
      el.innerHTML += html;
    }
    emitChange();
  };

  const handleApplyBlockStyle = (tag: 'P' | 'H1' | 'H2' | 'H3' | 'H4' | 'BLOCKQUOTE' | 'PRE') => {
    restoreSelection();
    document.execCommand('formatBlock', false, `<${tag}>`);
    saveSelection();
    emitChange();
    setActivePopover(null);
  };

  const handleApplyFontFamily = (font: FontOption) => {
    setSelectedFont(font);
    restoreSelection();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      document.execCommand('styleWithCSS', false, 'true');
      document.execCommand('fontName', false, font.name);
    } else if (editorRef.current) {
      editorRef.current.style.fontFamily = font.family;
    }
    saveSelection();
    emitChange();
    setActivePopover(null);
  };

  const handleApplyFontSize = (sizePt: string, cmdVal: string) => {
    setSelectedFontSize(sizePt);
    restoreSelection();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      const text = sel.toString();
      insertHtmlAtCursor(`<span style="font-size: ${sizePt};">${text}</span>`);
    } else {
      document.execCommand('fontSize', false, cmdVal);
    }
    saveSelection();
    emitChange();
    setActivePopover(null);
  };

  const handleApplyTextColor = (color: string) => {
    setCurrentTextColor(color);
    runCmd('foreColor', color);
  };

  const handleApplyBgColor = (color: string) => {
    setCurrentBgColor(color);
    restoreSelection();
    document.execCommand('styleWithCSS', false, 'true');
    if (!document.execCommand('hiliteColor', false, color)) {
      document.execCommand('backColor', false, color);
    }
    saveSelection();
    emitChange();
  };

  const handleInsertTable = (rCount: number, cCount: number) => {
    let rowsHtml = '';
    for (let r = 0; r < rCount; r++) {
      let cellsHtml = '';
      for (let c = 0; c < cCount; c++) {
        if (r === 0) {
          cellsHtml += `<th style="border:1px solid #cbd5e1;padding:8px 12px;background:#f8fafc;font-weight:600;text-align:left;">Header ${c + 1}</th>`;
        } else {
          cellsHtml += `<td style="border:1px solid #cbd5e1;padding:8px 12px;">Cell ${r}.${c + 1}</td>`;
        }
      }
      rowsHtml += `<tr>${cellsHtml}</tr>`;
    }
    const tableHtml = `<table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:13px;"><tbody>${rowsHtml}</tbody></table><p><br></p>`;
    insertHtmlAtCursor(tableHtml);
    setActivePopover(null);
  };

  const handleInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkUrl.trim()) return;
    const rawHref = /^https?:\/\//i.test(linkUrl.trim()) ? linkUrl.trim() : `https://${linkUrl.trim()}`;
    const display = linkText.trim() || rawHref;
    const targetAttr = linkNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
    insertHtmlAtCursor(
      `<a href="${rawHref}"${targetAttr} style="color:#2563eb;text-decoration:underline;font-weight:500;">${display}</a>&nbsp;`
    );
    setLinkText('');
    setLinkUrl('');
    setActivePopover(null);
  };

  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleInsertImage = () => {
    const rawSrc = imageTab === 'UPLOAD' ? uploadedImageDataUrl : imageUrlInput.trim();
    if (!rawSrc) return;
    const finalSrc = imageTab === 'URL' ? parseGoogleDriveImageUrl(rawSrc) : rawSrc;
    const alt = (imageAltText || 'Product Image').replace(/"/g, '&quot;');
    const imgHtml = `<div style="margin:12px 0;"><img src="${finalSrc}" alt="${alt}" style="max-width:${imageWidthPercent};width:${imageWidthPercent};height:auto;border-radius:10px;border:1px solid #e2e8f0;display:block;" /></div><p><br></p>`;
    insertHtmlAtCursor(imgHtml);
    setImageUrlInput('');
    setUploadedImageDataUrl('');
    setImageAltText('');
    setActivePopover(null);
  };

  const handleVideoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedVideoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleInsertVideo = () => {
    if (videoTab === 'UPLOAD') {
      if (!uploadedVideoDataUrl) return;
      const videoHtml = `<div style="margin:12px 0;"><video controls src="${uploadedVideoDataUrl}" style="max-width:100%;width:100%;border-radius:12px;border:1px solid #e2e8f0;background:#000;display:block;"></video></div><p><br></p>`;
      insertHtmlAtCursor(videoHtml);
    } else {
      const parsed = convertVideoUrlToEmbed(videoUrlInput);
      if (!parsed) return;
      if (parsed.type === 'iframe') {
        const iframeHtml = `<div style="margin:12px 0;position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:12px;border:1px solid #e2e8f0;background:#0f172a;"><iframe src="${parsed.src}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" allowfullscreen></iframe></div><p><br></p>`;
        insertHtmlAtCursor(iframeHtml);
      } else {
        const videoHtml = `<div style="margin:12px 0;"><video controls src="${parsed.src}" style="max-width:100%;width:100%;border-radius:12px;border:1px solid #e2e8f0;background:#000;display:block;"></video></div><p><br></p>`;
        insertHtmlAtCursor(videoHtml);
      }
    }
    setVideoUrlInput('');
    setUploadedVideoDataUrl('');
    setActivePopover(null);
  };

  const startResizeDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const startHeight = editorRef.current?.offsetHeight || editorMinHeight;
    const onMove = (moveEvent: MouseEvent) => {
      const next = Math.max(140, Math.min(720, startHeight + (moveEvent.clientY - startY)));
      setEditorMinHeight(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const defaultPlaceholder =
    placeholder ||
    (lang === 'bn'
      ? 'পণ্যের সম্পূর্ণ বিবরণ লিখুন — ফন্ট, কালার, ব্যাকগ্রাউন্ড কালার, টেবিল, ফটো বা ভিডিও যুক্ত করুন...'
      : 'Write full product details — customize Bangla & English fonts, text & background colors, tables, photos, and videos...');

  const editorCore = (
    <div
      ref={toolbarContainerRef}
      className="border border-slate-200 rounded-xl bg-white shadow-2xs overflow-visible"
    >
      {/* ====================================================================
          RICH TEXT TOOLBAR (EXACT VISUAL CLONE OF SCREENSHOT 55)
          NO Fullscreen, NO Code View, NO Help (?) Button
      ==================================================================== */}
      <div className="bg-[#F8FAFC] border-b border-slate-200 px-2 py-1.5 flex flex-wrap items-center gap-1 rounded-t-xl relative">
        {/* GROUP 1: Magic Style Wand + Font Size Dropdown */}
        <div className="inline-flex items-center bg-white border border-slate-200/90 rounded-md shadow-2xs relative">
          <button
            type="button"
            onClick={() => {
              saveSelection();
              setActivePopover(activePopover === 'STYLE' ? null : 'STYLE');
            }}
            title="Paragraph Style & Headings"
            data-testid="desc-toolbar-style-btn"
            className="px-2 py-1.5 text-slate-700 hover:bg-slate-50 flex items-center gap-0.5 text-xs font-medium cursor-pointer rounded-l-md border-r border-slate-200"
          >
            <Wand2 className="w-3.5 h-3.5 text-slate-700" />
            <ChevronDown className="w-3 h-3 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => {
              saveSelection();
              setActivePopover(activePopover === 'FONT_SIZE' ? null : 'FONT_SIZE');
            }}
            title="Text Size (ফন্ট সাইজ)"
            data-testid="desc-toolbar-fontsize-btn"
            className="px-1.5 py-1.5 text-slate-700 hover:bg-slate-50 flex items-center gap-0.5 text-[11px] font-medium cursor-pointer rounded-r-md"
          >
            <span>{selectedFontSize}</span>
            <ChevronDown className="w-3 h-3 text-slate-500" />
          </button>

          {/* Style Popover */}
          {activePopover === 'STYLE' && (
            <div className="absolute left-0 top-full mt-1.5 z-40 w-48 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 text-slate-800">
              <button
                type="button"
                onClick={() => handleApplyBlockStyle('P')}
                className="w-full text-left px-3.5 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
              >
                Normal Paragraph
              </button>
              <button
                type="button"
                onClick={() => handleApplyBlockStyle('BLOCKQUOTE')}
                className="w-full text-left px-3.5 py-1.5 text-xs italic text-slate-600 border-l-2 border-indigo-500 ml-2 hover:bg-slate-50 cursor-pointer"
              >
                Blockquote
              </button>
              <button
                type="button"
                onClick={() => handleApplyBlockStyle('H1')}
                className="w-full text-left px-3.5 py-1.5 text-base font-bold hover:bg-slate-50 cursor-pointer"
              >
                Heading 1
              </button>
              <button
                type="button"
                onClick={() => handleApplyBlockStyle('H2')}
                className="w-full text-left px-3.5 py-1.5 text-sm font-bold hover:bg-slate-50 cursor-pointer"
              >
                Heading 2
              </button>
              <button
                type="button"
                onClick={() => handleApplyBlockStyle('H3')}
                className="w-full text-left px-3.5 py-1.5 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Heading 3
              </button>
              <button
                type="button"
                onClick={() => handleApplyBlockStyle('H4')}
                className="w-full text-left px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:bg-slate-50 cursor-pointer"
              >
                Heading 4
              </button>
            </div>
          )}

          {/* Font Size Popover */}
          {activePopover === 'FONT_SIZE' && (
            <div className="absolute left-8 top-full mt-1.5 z-40 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 text-slate-800">
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                {lang === 'bn' ? 'টেক্সট সাইজ (Font Size)' : 'Text Size'}
              </div>
              {FONT_SIZES.map((fs) => (
                <button
                  key={fs.sizePt}
                  type="button"
                  onClick={() => handleApplyFontSize(fs.sizePt, fs.cmdVal)}
                  className="w-full text-left px-3.5 py-1.5 text-xs hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                >
                  <span>{fs.label}</span>
                  {selectedFontSize === fs.sizePt && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* GROUP 2: Bold (B) | Underline (U) | Clear Formatting (Eraser) */}
        <div className="inline-flex items-center bg-white border border-slate-200/90 rounded-md shadow-2xs divide-x divide-slate-200">
          <button
            type="button"
            onClick={() => runCmd('bold')}
            title="Bold (Ctrl+B)"
            data-testid="desc-toolbar-bold-btn"
            className="px-2 py-1.5 text-slate-800 hover:bg-slate-50 font-bold text-xs cursor-pointer flex items-center justify-center"
          >
            <Bold className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
          <button
            type="button"
            onClick={() => runCmd('underline')}
            title="Underline (Ctrl+U)"
            data-testid="desc-toolbar-underline-btn"
            className="px-2 py-1.5 text-slate-800 hover:bg-slate-50 text-xs cursor-pointer flex items-center justify-center"
          >
            <Underline className="w-3.5 h-3.5 stroke-[2.2]" />
          </button>
          <button
            type="button"
            onClick={() => runCmd('removeFormat')}
            title="Remove Font Style (ফরম্যাট মুছুন)"
            data-testid="desc-toolbar-clear-btn"
            className="px-2 py-1.5 text-slate-700 hover:bg-slate-50 text-xs cursor-pointer flex items-center justify-center"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* GROUP 3: Font Family Dropdown (Bangla + English Fonts) */}
        <div className="inline-flex items-center bg-white border border-slate-200/90 rounded-md shadow-2xs relative">
          <button
            type="button"
            onClick={() => {
              saveSelection();
              setActivePopover(activePopover === 'FONT_FAMILY' ? null : 'FONT_FAMILY');
            }}
            title="Font Family (বাংলা ও English ফন্ট)"
            data-testid="desc-toolbar-fontfamily-btn"
            className="px-2.5 py-1.5 text-slate-800 hover:bg-slate-50 text-xs font-medium cursor-pointer flex items-center gap-1 min-w-[78px] justify-between rounded-md"
            style={{ fontFamily: selectedFont.family }}
          >
            <span className="truncate max-w-[92px]">{selectedFont.name}</span>
            <ChevronDown className="w-3 h-3 text-slate-500 shrink-0" />
          </button>

          {activePopover === 'FONT_FAMILY' && (
            <div
              data-testid="desc-fontfamily-popover"
              className="absolute left-0 top-full mt-1.5 z-40 w-64 max-h-80 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 text-slate-800"
            >
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50/60 border-y border-indigo-100">
                বাংলা ফন্ট (Bengali Fonts)
              </div>
              {FONT_OPTIONS.filter((f) => f.group === 'bn').map((font) => (
                <button
                  key={font.name}
                  type="button"
                  onClick={() => handleApplyFontFamily(font)}
                  style={{ fontFamily: font.family }}
                  className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                >
                  <span>{font.label}</span>
                  <span className="text-[11px] text-slate-400 font-normal">{font.sample}</span>
                </button>
              ))}

              <div className="px-3 py-1 mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50 border-y border-slate-100">
                English Fonts
              </div>
              {FONT_OPTIONS.filter((f) => f.group === 'en').map((font) => (
                <button
                  key={font.name}
                  type="button"
                  onClick={() => handleApplyFontFamily(font)}
                  style={{ fontFamily: font.family }}
                  className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                >
                  <span>{font.label}</span>
                  {selectedFont.name === font.name ? (
                    <Check className="w-3.5 h-3.5 text-indigo-600" />
                  ) : (
                    <span className="text-[11px] text-slate-400">{font.sample}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* GROUP 4: Dual Color Picker (Background Color + Text Color) */}
        <div className="inline-flex items-center bg-white border border-slate-200/90 rounded-md shadow-2xs relative">
          <button
            type="button"
            onClick={() => {
              handleApplyTextColor(currentTextColor);
              handleApplyBgColor(currentBgColor);
            }}
            title="Apply Current Text & Highlight Color"
            className="px-2.5 py-1 text-xs font-bold cursor-pointer hover:bg-slate-50 rounded-l-md border-r border-slate-200 flex flex-col items-center justify-center"
          >
            <span
              className="leading-none text-[12px] font-serif px-1 rounded-xs"
              style={{ color: currentTextColor, backgroundColor: currentBgColor }}
            >
              A
            </span>
            <span
              className="w-4 h-[3px] mt-0.5 rounded-full"
              style={{ backgroundColor: currentBgColor === 'transparent' ? '#FACC15' : currentBgColor }}
            />
          </button>
          <button
            type="button"
            onClick={() => {
              saveSelection();
              setActivePopover(activePopover === 'COLOR' ? null : 'COLOR');
            }}
            title="Text Color & Background Color (টেক্সট ও ব্যাকগ্রাউন্ড কালার)"
            data-testid="desc-toolbar-color-btn"
            className="px-1.5 py-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer rounded-r-md"
          >
            <ChevronDown className="w-3 h-3" />
          </button>

          {/* Dual Color Picker Popover: Background Color + Text Color */}
          {activePopover === 'COLOR' && (
            <div
              data-testid="desc-color-popover"
              className="absolute left-0 top-full mt-1.5 z-40 w-[360px] sm:w-[410px] bg-white border border-slate-200 rounded-xl shadow-2xl p-3.5 grid grid-cols-2 gap-4 text-xs"
            >
              {/* Left Column: Background Color */}
              <div className="space-y-2">
                <div className="font-bold text-slate-800 text-[11px]">
                  {lang === 'bn' ? 'ব্যাকগ্রাউন্ড কালার (Background)' : 'Background Color'}
                </div>
                <button
                  type="button"
                  onClick={() => handleApplyBgColor('transparent')}
                  className="w-full py-1.5 px-2 border border-slate-200 rounded-md text-[11px] font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Transparent</span>
                </button>
                <div className="grid grid-cols-8 gap-1 pt-0.5">
                  {BG_COLORS.map((color, idx) => (
                    <button
                      key={`bg-${idx}`}
                      type="button"
                      onClick={() => handleApplyBgColor(color)}
                      title={`Highlight ${color}`}
                      style={{ backgroundColor: color }}
                      className="w-4 h-4 rounded-xs border border-slate-300/80 hover:scale-110 transition-transform cursor-pointer"
                    />
                  ))}
                </div>
                <label className="flex items-center justify-between pt-1.5 text-[11px] text-slate-600">
                  <span>Custom BG:</span>
                  <input
                    type="color"
                    value={currentBgColor === 'transparent' ? '#FFFF00' : currentBgColor}
                    onChange={(e) => handleApplyBgColor(e.target.value)}
                    className="w-6 h-5 border border-slate-200 rounded cursor-pointer"
                  />
                </label>
              </div>

              {/* Right Column: Text Color */}
              <div className="space-y-2 border-l border-slate-100 pl-3.5">
                <div className="font-bold text-slate-800 text-[11px]">
                  {lang === 'bn' ? 'টেক্সটের কালার (Text Color)' : 'Text Color'}
                </div>
                <button
                  type="button"
                  onClick={() => handleApplyTextColor('#1E293B')}
                  className="w-full py-1.5 px-2 border border-slate-200 rounded-md text-[11px] font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to default</span>
                </button>
                <div className="grid grid-cols-8 gap-1 pt-0.5">
                  {TEXT_COLORS.slice(0, 40).map((color, idx) => (
                    <button
                      key={`fg-${idx}`}
                      type="button"
                      onClick={() => handleApplyTextColor(color)}
                      title={`Text ${color}`}
                      style={{ backgroundColor: color }}
                      className="w-4 h-4 rounded-xs border border-slate-300/80 hover:scale-110 transition-transform cursor-pointer"
                    />
                  ))}
                </div>
                <label className="flex items-center justify-between pt-1.5 text-[11px] text-slate-600">
                  <span>Custom Text:</span>
                  <input
                    type="color"
                    value={currentTextColor}
                    onChange={(e) => handleApplyTextColor(e.target.value)}
                    className="w-6 h-5 border border-slate-200 rounded cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* GROUP 5: Bullet List | Numbered List | Paragraph Alignment & Indent Dropdown */}
        <div className="inline-flex items-center bg-white border border-slate-200/90 rounded-md shadow-2xs relative divide-x divide-slate-200">
          <button
            type="button"
            onClick={() => runCmd('insertUnorderedList')}
            title="Unordered Bullet List (বুলেট লিস্ট)"
            data-testid="desc-toolbar-ul-btn"
            className="px-2 py-1.5 text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center justify-center"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => runCmd('insertOrderedList')}
            title="Ordered Numbered List (নাম্বারিং লিস্ট)"
            data-testid="desc-toolbar-ol-btn"
            className="px-2 py-1.5 text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center justify-center"
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              saveSelection();
              setActivePopover(activePopover === 'PARAGRAPH' ? null : 'PARAGRAPH');
            }}
            title="Paragraph Alignment, Indentation & Line Settings"
            data-testid="desc-toolbar-paragraph-btn"
            className="px-2 py-1.5 text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-0.5 rounded-r-md"
          >
            <AlignLeft className="w-3.5 h-3.5" />
            <ChevronDown className="w-3 h-3 text-slate-500" />
          </button>

          {/* Paragraph Alignment & Indentation Popover (Matching Screenshot 55 Popover) */}
          {activePopover === 'PARAGRAPH' && (
            <div
              data-testid="desc-paragraph-popover"
              className="absolute left-0 top-full mt-1.5 z-40 bg-white border border-slate-200 rounded-lg shadow-xl p-2 space-y-2 min-w-[168px]"
            >
              {/* Top Row: 4 Alignment Buttons (Left, Center, Right, Justify) */}
              <div className="inline-flex items-center border border-slate-200 rounded-md divide-x divide-slate-200 bg-white w-full justify-between">
                <button
                  type="button"
                  onClick={() => runCmd('justifyLeft')}
                  title="Align Left"
                  className="flex-1 py-1.5 px-2.5 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => runCmd('justifyCenter')}
                  title="Align Center"
                  className="flex-1 py-1.5 px-2.5 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => runCmd('justifyRight')}
                  title="Align Right"
                  className="flex-1 py-1.5 px-2.5 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => runCmd('justifyFull')}
                  title="Justify Full"
                  className="flex-1 py-1.5 px-2.5 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <AlignJustify className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Second Row: Outdent & Indent Buttons (Exact match to Screenshot 55) + Direction */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center border border-slate-200 rounded-md divide-x divide-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() => runCmd('outdent')}
                    title="Outdent (Decrease Indent)"
                    className="py-1.5 px-2.5 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <Outdent className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => runCmd('indent')}
                    title="Indent (Increase Indent)"
                    className="py-1.5 px-2.5 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <Indent className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Line Direction Toggle (LTR / RTL) */}
                <div className="inline-flex items-center border border-slate-200 rounded-md divide-x divide-slate-200 bg-white text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setTextDir('ltr')}
                    className={`px-2 py-1 cursor-pointer ${
                      textDir === 'ltr' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    LTR
                  </button>
                  <button
                    type="button"
                    onClick={() => setTextDir('rtl')}
                    className={`px-2 py-1 cursor-pointer ${
                      textDir === 'rtl' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    RTL
                  </button>
                </div>
              </div>

              {/* Line Height Selector */}
              <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                <span>Line Spacing:</span>
                <div className="flex items-center gap-1">
                  {['1.2', '1.5', '1.8', '2.0'].map((lh) => (
                    <button
                      key={lh}
                      type="button"
                      onClick={() => setLineHeight(lh)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                        lineHeight === lh
                          ? 'bg-indigo-600 text-white font-bold'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {lh}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* GROUP 6: Table Insertion Dropdown */}
        <div className="inline-flex items-center bg-white border border-slate-200/90 rounded-md shadow-2xs relative">
          <button
            type="button"
            onClick={() => {
              saveSelection();
              setActivePopover(activePopover === 'TABLE' ? null : 'TABLE');
            }}
            title="Insert Table (টেবিল যুক্ত করুন)"
            data-testid="desc-toolbar-table-btn"
            className="px-2 py-1.5 text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-0.5 rounded-md"
          >
            <TableIcon className="w-3.5 h-3.5" />
            <ChevronDown className="w-3 h-3 text-slate-500" />
          </button>

          {activePopover === 'TABLE' && (
            <div
              data-testid="desc-table-popover"
              className="absolute left-0 top-full mt-1.5 z-40 bg-white border border-slate-200 rounded-xl shadow-xl p-3 space-y-2.5 w-52"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Insert Table</span>
                <span className="font-mono text-indigo-600">
                  {tableHoverRows} × {tableHoverCols}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {Array.from({ length: 6 }).map((_, rIdx) =>
                  Array.from({ length: 6 }).map((__, cIdx) => {
                    const r = rIdx + 1;
                    const c = cIdx + 1;
                    const active = r <= tableHoverRows && c <= tableHoverCols;
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onMouseEnter={() => {
                          setTableHoverRows(r);
                          setTableHoverCols(c);
                        }}
                        onClick={() => handleInsertTable(r, c)}
                        className={`w-6 h-5 rounded-xs border transition cursor-pointer ${
                          active
                            ? 'bg-indigo-100 border-indigo-500'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                        }`}
                      />
                    );
                  })
                )}
              </div>
              <button
                type="button"
                onClick={() => handleInsertTable(4, 2)}
                className="w-full py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold cursor-pointer text-center"
              >
                + Quick 4×2 Spec Table
              </button>
            </div>
          )}
        </div>

        {/* GROUP 7: Link | Photo (Upload + Link/Google Drive) | Video (Link + Upload) */}
        <div className="inline-flex items-center bg-white border border-slate-200/90 rounded-md shadow-2xs relative divide-x divide-slate-200">
          <button
            type="button"
            onClick={() => {
              saveSelection();
              setActivePopover(activePopover === 'LINK' ? null : 'LINK');
            }}
            title="Insert Link (লিংক যুক্ত করুন)"
            data-testid="desc-toolbar-link-btn"
            className="px-2 py-1.5 text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center justify-center rounded-l-md"
          >
            <LinkIcon className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              saveSelection();
              setActivePopover(activePopover === 'IMAGE' ? null : 'IMAGE');
            }}
            title="Insert Photo — File Upload or Google Drive / URL Link"
            data-testid="desc-toolbar-image-btn"
            className="px-2 py-1.5 text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center justify-center"
          >
            <ImageIcon className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              saveSelection();
              setActivePopover(activePopover === 'VIDEO' ? null : 'VIDEO');
            }}
            title="Insert Video — Link or File Upload"
            data-testid="desc-toolbar-video-btn"
            className="px-2 py-1.5 text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center justify-center rounded-r-md"
          >
            <VideoIcon className="w-3.5 h-3.5" />
          </button>

          {/* LINK POPOVER */}
          {activePopover === 'LINK' && (
            <div
              data-testid="desc-link-popover"
              className="absolute left-0 top-full mt-1.5 z-40 w-72 bg-white border border-slate-200 rounded-xl shadow-2xl p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-bold text-slate-800">
                  {lang === 'bn' ? 'লিংক যুক্ত করুন (Insert Link)' : 'Insert Hyperlink'}
                </span>
                <button
                  type="button"
                  onClick={() => setActivePopover(null)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {lang === 'bn' ? 'প্রদর্শনের টেক্সট (Text to display)' : 'Text to display'}
                  </label>
                  <input
                    type="text"
                    value={linkText}
                    onChange={(e) => setLinkText(e.target.value)}
                    placeholder="e.g. Size Chart / সাইজ গাইড"
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {lang === 'bn' ? 'ওয়েব লিংক (URL) *' : 'To what URL should this link go? *'}
                  </label>
                  <input
                    type="text"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={linkNewTab}
                    onChange={(e) => setLinkNewTab(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Open in new window</span>
                </label>
                <button
                  type="button"
                  onClick={handleInsertLink}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-xs cursor-pointer"
                >
                  {lang === 'bn' ? 'লিংক যুক্ত করুন' : 'Insert Link'}
                </button>
              </div>
            </div>
          )}

          {/* PHOTO / IMAGE POPOVER (Upload File OR Paste Google Drive / Image URL) */}
          {activePopover === 'IMAGE' && (
            <div
              data-testid="desc-image-popover"
              className="absolute left-0 top-full mt-1.5 z-40 w-80 bg-white border border-slate-200 rounded-xl shadow-2xl p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-bold text-slate-900">
                  {lang === 'bn' ? 'ডিসক্রিপশনে ফটো যুক্ত করুন (Insert Photo)' : 'Insert Photo in Description'}
                </span>
                <button
                  type="button"
                  onClick={() => setActivePopover(null)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Two Mode Switcher: Upload File vs Link/Google Drive */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setImageTab('UPLOAD')}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                    imageTab === 'UPLOAD'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'bn' ? 'ফাইল আপলোড (Upload)' : 'Upload from Files'}
                </button>
                <button
                  type="button"
                  onClick={() => setImageTab('URL')}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                    imageTab === 'URL'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'bn' ? 'গুগল ড্রাইভ / লিংক (URL)' : 'Image / Drive Link'}
                </button>
              </div>

              {imageTab === 'UPLOAD' ? (
                <div className="space-y-2.5">
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-indigo-200 rounded-xl p-4 bg-indigo-50/30 hover:bg-indigo-50/60 transition cursor-pointer">
                    <Upload className="w-5 h-5 text-indigo-600 mb-1" />
                    <span className="text-xs font-semibold text-slate-700">
                      {lang === 'bn' ? 'ডিভাইস থেকে ফটো সিলেক্ট করুন' : 'Select image file from device'}
                    </span>
                    <span className="text-[10px] text-slate-400">PNG, JPG, WEBP supported</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileSelect}
                      className="hidden"
                    />
                  </label>
                  {uploadedImageDataUrl && (
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg border border-slate-200">
                      <img
                        src={uploadedImageDataUrl}
                        alt="Preview"
                        className="w-12 h-12 rounded object-cover border border-slate-200"
                      />
                      <span className="text-[11px] text-emerald-700 font-semibold">
                        ✓ {lang === 'bn' ? 'ফটো আপলোড প্রস্তুত' : 'Image ready to insert'}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    {lang === 'bn'
                      ? 'গুগল ড্রাইভ লিংক অথবা যেকোনো ইমেজ লিংক দিন:'
                      : 'Paste Google Drive Link or Direct Image URL:'}
                  </label>
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="https://drive.google.com/... or https://.../image.jpg"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                  {imageUrlInput.trim() && (
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg border border-slate-200">
                      <img
                        src={parseGoogleDriveImageUrl(imageUrlInput.trim())}
                        alt="Link preview"
                        className="w-12 h-12 rounded object-cover border border-slate-200 bg-white"
                      />
                      <span className="text-[10px] text-slate-500">
                        {lang === 'bn'
                          ? 'গুগল ড্রাইভ ও ডিরেক্ট লিংক অটো-কনভার্ট হবে'
                          : 'Google Drive & direct image links supported'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Image Width Control */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  {lang === 'bn' ? 'ফটোর সাইজ (Width):' : 'Display Width:'}
                </span>
                <div className="inline-flex items-center gap-1">
                  {(['100%', '75%', '50%', '25%'] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setImageWidthPercent(w)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                        imageWidthPercent === w
                          ? 'bg-indigo-600 text-white font-bold'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={imageTab === 'UPLOAD' ? !uploadedImageDataUrl : !imageUrlInput.trim()}
                onClick={handleInsertImage}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-semibold rounded-lg text-xs cursor-pointer transition"
              >
                {lang === 'bn' ? 'ডিসক্রিপশনে ফটো যুক্ত করুন' : 'Insert Photo into Description'}
              </button>
            </div>
          )}

          {/* VIDEO POPOVER (Paste Video Link OR Upload Video File) */}
          {activePopover === 'VIDEO' && (
            <div
              data-testid="desc-video-popover"
              className="absolute left-0 top-full mt-1.5 z-40 w-80 bg-white border border-slate-200 rounded-xl shadow-2xl p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-bold text-slate-900">
                  {lang === 'bn' ? 'ডিসক্রিপশনে ভিডিও যুক্ত করুন (Insert Video)' : 'Insert Video in Description'}
                </span>
                <button
                  type="button"
                  onClick={() => setActivePopover(null)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setVideoTab('URL')}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                    videoTab === 'URL'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'bn' ? 'ভিডিও লিংক (URL / Drive)' : 'Video URL / Drive'}
                </button>
                <button
                  type="button"
                  onClick={() => setVideoTab('UPLOAD')}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                    videoTab === 'UPLOAD'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'bn' ? 'ফাইল আপলোড (Upload)' : 'Upload Video File'}
                </button>
              </div>

              {videoTab === 'URL' ? (
                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    {lang === 'bn'
                      ? 'YouTube, Google Drive, Vimeo অথবা Direct Video লিংক দিন:'
                      : 'Paste YouTube, Google Drive, Vimeo, or MP4 URL:'}
                  </label>
                  <input
                    type="text"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or Google Drive link"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                  />
                </div>
              ) : (
                <div className="space-y-2.5">
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-indigo-200 rounded-xl p-4 bg-indigo-50/30 hover:bg-indigo-50/60 transition cursor-pointer">
                    <Upload className="w-5 h-5 text-indigo-600 mb-1" />
                    <span className="text-xs font-semibold text-slate-700">
                      {lang === 'bn' ? 'ডিভাইস থেকে ভিডিও ফাইল সিলেক্ট করুন' : 'Select video file from device'}
                    </span>
                    <span className="text-[10px] text-slate-400">MP4, WEBM, MOV supported</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoFileSelect}
                      className="hidden"
                    />
                  </label>
                  {uploadedVideoDataUrl && (
                    <div className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                      ✓ {lang === 'bn' ? 'ভিডিও ফাইল যুক্ত করার জন্য প্রস্তুত' : 'Video file ready to embed'}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={videoTab === 'URL' ? !videoUrlInput.trim() : !uploadedVideoDataUrl}
                onClick={handleInsertVideo}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-semibold rounded-lg text-xs cursor-pointer transition"
              >
                {lang === 'bn' ? 'ডিসক্রিপশনে ভিডিও যুক্ত করুন' : 'Insert Video into Description'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ====================================================================
          EDITABLE RICH TEXT CANVAS
      ==================================================================== */}
      <div className="relative bg-white">
        {(!value || value === '<p><br></p>' || value === '<br>') && (
          <div className="pointer-events-none absolute top-3.5 left-4 right-4 text-xs text-slate-400 select-none">
            {defaultPlaceholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          dir={textDir}
          onInput={emitChange}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          onBlur={emitChange}
          data-testid="rich-description-editable"
          style={{
            minHeight: `${editorMinHeight}px`,
            fontFamily: selectedFont.family,
            lineHeight: lineHeight,
          }}
          className="w-full px-4 py-3.5 text-sm text-slate-800 focus:outline-none overflow-y-auto prose prose-sm max-w-none [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-indigo-400 [&_blockquote]:pl-3 [&_blockquote]:italic [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:text-base [&_h3]:font-bold [&_table]:w-full [&_table]:border-collapse"
        />
      </div>

      {/* ====================================================================
          BOTTOM RESIZE HANDLE BAR (EXACT MATCH TO SCREENSHOT 55)
      ==================================================================== */}
      <div
        onMouseDown={startResizeDrag}
        title="Drag to resize editor height"
        className="h-3.5 bg-[#F8FAFC] border-t border-slate-200 rounded-b-xl flex flex-col items-center justify-center gap-[1.5px] cursor-ns-resize select-none hover:bg-slate-100 transition-colors"
      >
        <span className="w-5 h-[1px] bg-slate-400/80 rounded-full" />
        <span className="w-5 h-[1px] bg-slate-400/80 rounded-full" />
        <span className="w-5 h-[1px] bg-slate-400/80 rounded-full" />
      </div>
    </div>
  );

  if (!showCardWrapper) {
    return editorCore;
  }

  return (
    <div
      data-testid="product-description-card"
      className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-visible"
    >
      {/* Card Header matching Screenshot 55 */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3.5">
        <div className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#3B82F6] flex items-center justify-center shrink-0">
          <AlignLeft className="w-4 h-4 stroke-[2.2]" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-0.5">
            <span>{label}</span>
            {required && <span className="text-rose-500">*</span>}
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>
        </div>
      </div>

      {/* Card Body containing the Rich Text Editor */}
      <div className="p-5 sm:p-6">{editorCore}</div>
    </div>
  );
};
