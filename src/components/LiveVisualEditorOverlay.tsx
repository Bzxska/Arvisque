import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Magnet,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { fontStyleToCss, useStore } from '../context/StoreContext';
import { EDITABLE_COPY_FIELDS } from '../data/defaults';
import { computeSnapAlignment, type RectBox } from '../utils/storeLogic';
import type { CustomTextBlock, FontStyleKey } from '../types/store';

const FONT_OPTIONS: { key: FontStyleKey; label: string }[] = [
  { key: 'sans', label: 'Manrope (Үндсэн)' },
  { key: 'display', label: 'Manrope (Том гарчиг)' },
  { key: 'mono', label: 'JetBrains Mono (Техник)' },
];

const TEXT_COLOR_SWATCHES = [
  { label: 'Цагаан', value: '#F3F4F6' },
  { label: 'Саарал', value: '#A1A6B3' },
  { label: 'Цэнхэр', value: '#38BDF8' },
  { label: 'Кобальт', value: '#2E90FA' },
  { label: 'Алтлаг', value: '#FBBF24' },
  { label: 'Ногоон', value: '#34D399' },
];

export function CustomTextBlocksLayer({
  currentView,
}: {
  currentView: 'home' | 'collection' | 'made' | 'sizing';
}) {
  const {
    activeCustomBlocks,
    visualEditMode,
    selectedEdit,
    setSelectedEdit,
    updateCustomTextBlock,
    snapEnabled,
    setActiveGuides,
  } = useStore();

  const blocks = activeCustomBlocks.filter(
    (b) => b.view === currentView && b.text.trim().length > 0
  );

  if (blocks.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-x-clip">
      {blocks.map((block) => (
        <DraggableCustomBlock
          key={block.id}
          block={block}
          visualEditMode={visualEditMode}
          isSelected={
            visualEditMode &&
            selectedEdit?.kind === 'customBlock' &&
            selectedEdit.id === block.id
          }
          onSelect={() => setSelectedEdit({ kind: 'customBlock', id: block.id })}
          onMove={(x, y) => updateCustomTextBlock(block.id, { x, y })}
          onUpdateText={(text) => updateCustomTextBlock(block.id, { text })}
          snapEnabled={snapEnabled}
          setActiveGuides={setActiveGuides}
        />
      ))}
    </div>
  );
}

function DraggableCustomBlock({
  block,
  visualEditMode,
  isSelected,
  onSelect,
  onMove,
  onUpdateText,
  snapEnabled,
  setActiveGuides,
}: {
  block: CustomTextBlock;
  visualEditMode: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
  onUpdateText: (text: string) => void;
  snapEnabled: boolean;
  setActiveGuides: (g: ReturnType<typeof computeSnapAlignment>['guides']) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const [inlineEditing, setInlineEditing] = useState(false);
  const [inlineVal, setInlineVal] = useState(block.text);

  useEffect(() => {
    if (!visualEditMode) setInlineEditing(false);
  }, [visualEditMode]);

  useEffect(() => {
    if (inlineEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [inlineEditing]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!visualEditMode || inlineEditing) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect();

    const el = ref.current;
    if (!el) return;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startX = block.x;
    const startY = block.y;

    const rect = el.getBoundingClientRect();
    const baseRect: RectBox = {
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
      centerX: rect.left + rect.width / 2,
      centerY: rect.top + rect.height / 2,
    };

    const siblingNodes = document.querySelectorAll<HTMLElement>('[data-editable-rect]');
    const siblingRects: RectBox[] = [];
    siblingNodes.forEach((node) => {
      if (node === el) return;
      const r = node.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      siblingRects.push({
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        centerX: r.left + r.width / 2,
        centerY: r.top + r.height / 2,
      });
    });

    const pageCenterX = window.innerWidth / 2;

    const handleMove = (mv: PointerEvent) => {
      const rawDx = mv.clientX - startClientX;
      const rawDy = mv.clientY - startClientY;
      const { snappedDx, snappedDy, guides } = computeSnapAlignment(
        rawDx,
        rawDy,
        baseRect,
        pageCenterX,
        siblingRects,
        snapEnabled,
        7
      );
      setActiveGuides(guides);
      onMove(Math.max(0, startX + snappedDx), Math.max(0, startY + snappedDy));
    };

    const handleUp = () => {
      setActiveGuides([]);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const commitInline = () => {
    setInlineEditing(false);
    onUpdateText(inlineVal);
  };

  return (
    <div
      ref={ref}
      data-editable-rect={`custom-${block.id}`}
      onPointerDown={handlePointerDown}
      onClick={(e) => {
        if (!visualEditMode) return;
        e.preventDefault();
        e.stopPropagation();
        onSelect();
      }}
      onDoubleClick={(e) => {
        if (!visualEditMode) return;
        e.preventDefault();
        e.stopPropagation();
        onSelect();
        setInlineVal(block.text);
        setInlineEditing(true);
      }}
      title={visualEditMode ? 'Чирж зөөнө үү · Хоёр товшиж засна уу' : undefined}
      style={{
        left: `${block.x}px`,
        top: `${block.y}px`,
        fontFamily: fontStyleToCss(block.fontFamily),
        fontSize: `${block.fontSize}px`,
        color: block.color || '#FAFAFA',
      }}
      className={`absolute whitespace-pre-wrap select-none ${
        visualEditMode
          ? `pointer-events-auto cursor-move px-2 py-1 ${
              isSelected
                ? 'ring-2 ring-[#2E90FA] bg-black/60 z-40'
                : 'hover:ring-1 hover:ring-white/60 bg-black/25'
            }`
          : 'pointer-events-none'
      }`}
    >
      {visualEditMode && inlineEditing ? (
        <textarea
          ref={inputRef}
          rows={2}
          value={inlineVal}
          onChange={(e) => setInlineVal(e.target.value)}
          onBlur={commitInline}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              setInlineEditing(false);
            } else if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              commitInline();
            }
          }}
          className="min-w-[180px] bg-[#090A0E] text-[#F3F4F6] border border-[#2E90FA] px-2 py-1 text-inherit font-inherit focus:outline-none"
        />
      ) : (
        block.text
      )}
    </div>
  );
}

export function LiveVisualEditorOverlay() {
  const {
    visualEditMode,
    view,
    navigate,
    draftCopy,
    draftVisualStyles,
    draftCustomBlocks,
    selectedEdit,
    setSelectedEdit,
    snapEnabled,
    setSnapEnabled,
    activeGuides,
    lastDeletedText,
    updateDraftCopy,
    deleteDraftCopy,
    updateDraftVisualStyle,
    addCustomTextBlock,
    updateCustomTextBlock,
    deleteCustomTextBlock,
    undoLastDeletedText,
    saveVisualEdits,
    savingVisualEdits,
    exitVisualEditMode,
  } = useStore();

  if (!visualEditMode) return null;

  const currentStorefrontView: 'home' | 'collection' | 'made' | 'sizing' =
    view === 'collection' || view === 'made' || view === 'sizing' ? view : 'home';

  const viewBlockCount = draftCustomBlocks.filter(
    (b) => b.view === currentStorefrontView
  ).length;

  const selectedCopyKey = selectedEdit?.kind === 'copy' ? selectedEdit.key : null;
  const selectedCopyMeta = selectedCopyKey
    ? EDITABLE_COPY_FIELDS.find((f) => f.key === selectedCopyKey)
    : null;
  const selectedCopyValue = selectedCopyKey ? draftCopy[selectedCopyKey] ?? '' : '';
  const selectedCopyStyle = selectedCopyKey ? draftVisualStyles[selectedCopyKey] || {} : {};

  const selectedBlock =
    selectedEdit?.kind === 'customBlock'
      ? draftCustomBlocks.find((b) => b.id === selectedEdit.id) || null
      : null;

  const nudge = (dx: number, dy: number) => {
    if (selectedCopyKey) {
      updateDraftVisualStyle(selectedCopyKey, {
        offsetX: (selectedCopyStyle.offsetX ?? 0) + dx,
        offsetY: (selectedCopyStyle.offsetY ?? 0) + dy,
      });
    } else if (selectedBlock) {
      updateCustomTextBlock(selectedBlock.id, {
        x: Math.max(0, selectedBlock.x + dx),
        y: Math.max(0, selectedBlock.y + dy),
      });
    }
  };

  const activeColor = selectedCopyKey
    ? selectedCopyStyle.color || '#F3F4F6'
    : selectedBlock?.color || '#F3F4F6';

  return (
    <>
      {/* Live Alignment Guides Overlay */}
      {activeGuides.length > 0 && (
        <div className="fixed inset-0 pointer-events-none z-[75]">
          {activeGuides.map((g, i) =>
            g.orientation === 'vertical' ? (
              <div
                key={`v-${i}`}
                style={{ left: `${g.position}px` }}
                className={`absolute top-0 bottom-0 w-px ${
                  g.kind === 'center'
                    ? 'bg-[#2E90FA]'
                    : g.kind === 'origin'
                    ? 'border-l border-dashed border-amber-400'
                    : 'bg-emerald-400'
                }`}
              />
            ) : (
              <div
                key={`h-${i}`}
                style={{ top: `${g.position}px` }}
                className={`absolute left-0 right-0 h-px ${
                  g.kind === 'origin'
                    ? 'border-t border-dashed border-amber-400'
                    : 'bg-emerald-400'
                }`}
              />
            )
          )}
        </div>
      )}

      {/* Top Live Visual Editor Control Bar */}
      <div className="fixed top-0 left-0 right-0 z-[80] bg-[#111319]/95 backdrop-blur-md border-b border-[#272A34] px-4 py-2 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono font-semibold text-[#F4F4F6] uppercase tracking-wider whitespace-nowrap">
            Шууд Текст Засварлагч
          </span>
          <div className="flex items-center bg-[#090A0E] border border-[#272A34] p-0.5">
            {(
              [
                ['home', 'Нүүр'],
                ['collection', 'Цуглуулга'],
                ['made', 'Бүтээлүүд'],
                ['sizing', 'Хэмжээ'],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  setSelectedEdit(null);
                  navigate(v);
                }}
                className={`px-3 py-1 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  currentStorefrontView === v
                    ? 'bg-[#F4F4F6] text-[#090A0E]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="hidden xl:inline text-[11px] text-[#A1A6B3]">
            Аливаа текстийг чирж зөөнө үү · Хоёр товшиж шууд засна уу
          </span>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSnapEnabled(!snapEnabled)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border transition-colors whitespace-nowrap cursor-pointer ${
              snapEnabled
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-[#272A34] bg-[#090A0E] text-[#A1A1AA]'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span>Тэгшлэгч: {snapEnabled ? 'АСААЛТТАЙ' : 'УНТРААЛТТАЙ'}</span>
          </button>

          <button
            type="button"
            onClick={() => addCustomTextBlock(currentStorefrontView)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#272A34] bg-[#090A0E] hover:border-[#F4F4F6]/40 text-[#F4F4F6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Текст блок ({viewBlockCount}/30)</span>
          </button>

          {lastDeletedText && (
            <button
              type="button"
              onClick={undoLastDeletedText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Сая устгасан текстийг сэргээх</span>
            </button>
          )}

          <button
            type="button"
            disabled={savingVisualEdits}
            onClick={saveVisualEdits}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F4F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            {savingVisualEdits ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savingVisualEdits ? 'Хадгалж байна...' : 'Хадгалах'}</span>
          </button>

          <button
            type="button"
            onClick={exitVisualEditMode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#272A34] hover:border-[#F4F4F6]/40 text-[#F4F4F6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Админ руу буцах</span>
          </button>
        </div>
      </div>

      {/* Floating Inspector Drawer for Selected Text / Custom Block */}
      {(selectedCopyKey || selectedBlock) && (
        <div className="fixed bottom-5 right-5 z-[80] w-[360px] max-w-[calc(100vw-2rem)] bg-[#111319] border border-[#272A34] p-5 space-y-4 text-xs shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#272A34] pb-3">
            <div>
              <p className="text-[11px] font-mono text-zinc-400">
                {selectedCopyKey ? selectedCopyMeta?.section || 'Дэлгүүрийн текст' : 'Нэмэлт текст блок'}
              </p>
              <p className="font-semibold text-white text-sm">
                {selectedCopyKey ? selectedCopyMeta?.label || selectedCopyKey : 'Чөлөөт текст блок'}
              </p>
            </div>
            <button
              type="button"
              aria-label="Засварлагч хаах"
              onClick={() => setSelectedEdit(null)}
              className="p-1.5 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Text Input */}
          <div className="space-y-1.5">
            <label className="block text-zinc-400">
              Текст (хоосон болговол текст болон хайрцаг бүрэн устана)
            </label>
            <textarea
              rows={3}
              value={selectedCopyKey ? selectedCopyValue : selectedBlock?.text || ''}
              onChange={(e) => {
                if (selectedCopyKey) {
                  updateDraftCopy(selectedCopyKey, e.target.value);
                } else if (selectedBlock) {
                  updateCustomTextBlock(selectedBlock.id, { text: e.target.value });
                }
              }}
              className="w-full bg-[#090A0E] border border-[#272A34] px-3 py-2 text-sm text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
            />
          </div>

          {/* Font Family & Size */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-[#A1A1AA]">Фонтын төрөл</label>
              <select
                value={
                  selectedCopyKey
                    ? selectedCopyStyle.fontFamily || 'sans'
                    : selectedBlock?.fontFamily || 'display'
                }
                onChange={(e) => {
                  const val = e.target.value as FontStyleKey;
                  if (selectedCopyKey) {
                    updateDraftVisualStyle(selectedCopyKey, { fontFamily: val });
                  } else if (selectedBlock) {
                    updateCustomTextBlock(selectedBlock.id, { fontFamily: val });
                  }
                }}
                className="w-full bg-[#090A0E] border border-[#272A34] px-2.5 py-2 text-xs text-[#F4F4F6] focus:outline-none focus:border-[#F4F4F6]/60"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[#A1A1AA]">
                Хэмжээ:{' '}
                <span className="font-mono text-[#F4F4F6]">
                  {selectedCopyKey
                    ? selectedCopyStyle.fontSize
                      ? `${selectedCopyStyle.fontSize}px`
                      : 'Авто'
                    : `${selectedBlock?.fontSize ?? 20}px`}
                </span>
              </label>
              <input
                type="range"
                min={11}
                max={72}
                value={
                  selectedCopyKey
                    ? selectedCopyStyle.fontSize ?? 16
                    : selectedBlock?.fontSize ?? 20
                }
                onChange={(e) => {
                  const px = Math.max(11, Math.min(72, Number(e.target.value)));
                  if (selectedCopyKey) {
                    updateDraftVisualStyle(selectedCopyKey, { fontSize: px });
                  } else if (selectedBlock) {
                    updateCustomTextBlock(selectedBlock.id, { fontSize: px });
                  }
                }}
                className="w-full accent-[#F4F4F6]"
              />
            </div>
          </div>

          {/* Text Color Picker */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[#A1A1AA]">
              <span>Текстийн өнгө</span>
              {selectedCopyKey && selectedCopyStyle.color && (
                <button
                  type="button"
                  onClick={() => updateDraftVisualStyle(selectedCopyKey, { color: undefined })}
                  className="text-[11px] text-[#38BDF8] hover:underline cursor-pointer"
                >
                  Үндсэн өнгө
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {TEXT_COLOR_SWATCHES.map((sw) => (
                <button
                  key={sw.value}
                  type="button"
                  title={sw.label}
                  aria-label={`${sw.label} өнгө`}
                  onClick={() => {
                    if (selectedCopyKey) {
                      updateDraftVisualStyle(selectedCopyKey, { color: sw.value });
                    } else if (selectedBlock) {
                      updateCustomTextBlock(selectedBlock.id, { color: sw.value });
                    }
                  }}
                  style={{ backgroundColor: sw.value }}
                  className={`w-6 h-6 border cursor-pointer ${
                    activeColor.toLowerCase() === sw.value.toLowerCase()
                      ? 'border-[#2E90FA] ring-1 ring-[#2E90FA]'
                      : 'border-[#272A34]'
                  }`}
                />
              ))}
              <label className="inline-flex items-center gap-1.5 ml-auto px-2 py-1 bg-[#090A0E] border border-[#272A34] text-[11px] text-[#A1A6B3] cursor-pointer">
                <input
                  type="color"
                  aria-label="Өөр өнгө сонгох"
                  value={activeColor}
                  onChange={(e) => {
                    const c = e.target.value;
                    if (selectedCopyKey) {
                      updateDraftVisualStyle(selectedCopyKey, { color: c });
                    } else if (selectedBlock) {
                      updateCustomTextBlock(selectedBlock.id, { color: c });
                    }
                  }}
                  className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                />
                <span>Өөр өнгө</span>
              </label>
            </div>
          </div>

          {/* Position Nudge Controls */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[#A1A1AA]">
              <span>Байрлал шилжүүлэх (чирэх эсвэл товч)</span>
              <span className="font-mono text-[#F4F4F6] tabular-nums">
                X:{' '}
                {selectedCopyKey ? selectedCopyStyle.offsetX ?? 0 : selectedBlock?.x ?? 0}px · Y:{' '}
                {selectedCopyKey ? selectedCopyStyle.offsetY ?? 0 : selectedBlock?.y ?? 0}px
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              <button
                type="button"
                aria-label="Зүүн тийш шилжүүлэх"
                onClick={(e) => nudge(e.shiftKey ? -10 : -2, 0)}
                className="flex items-center justify-center py-2 bg-[#090A0E] border border-[#272A34] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Дээш шилжүүлэх"
                onClick={(e) => nudge(0, e.shiftKey ? -10 : -2)}
                className="flex items-center justify-center py-2 bg-[#090A0E] border border-[#272A34] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Доош шилжүүлэх"
                onClick={(e) => nudge(0, e.shiftKey ? 10 : 2)}
                className="flex items-center justify-center py-2 bg-[#090A0E] border border-[#272A34] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Баруун тийш шилжүүлэх"
                onClick={(e) => nudge(e.shiftKey ? 10 : 2, 0)}
                className="flex items-center justify-center py-2 bg-[#090A0E] border border-[#272A34] hover:border-[#F4F4F6]/40 text-[#F4F4F6] cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Анхны байрлал руу буцаах"
                aria-label="Байрлал тэглэх"
                onClick={() => {
                  if (selectedCopyKey) {
                    updateDraftVisualStyle(selectedCopyKey, { offsetX: 0, offsetY: 0 });
                  } else if (selectedBlock) {
                    updateCustomTextBlock(selectedBlock.id, { x: 40, y: 160 });
                  }
                }}
                className="flex items-center justify-center py-2 bg-[#090A0E] border border-[#272A34] hover:border-[#38BDF8] text-[#A1A6B3] hover:text-[#F4F4F6] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Delete Button */}
          <div className="pt-2 border-t border-[#272A34] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                if (selectedCopyKey) {
                  deleteDraftCopy(selectedCopyKey);
                } else if (selectedBlock) {
                  deleteCustomTextBlock(selectedBlock.id);
                }
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-red-950/60 hover:bg-red-900/70 border border-red-500/30 text-red-200 font-medium transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Устгах (хайрцагтай нь арилгах)</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
