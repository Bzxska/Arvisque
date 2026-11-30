import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Plus, RotateCcw, Save, Search, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { EDITABLE_COPY_FIELDS } from '../../data/defaults';
import { saveStoreConfig } from '../../lib/firestoreService';
import type { SizeChartMode, SizeChartRow, StoreConfig } from '../../types/store';

export function AdminContentAndChartsTab({
  storeConfig,
  showToast,
}: {
  storeConfig: StoreConfig;
  showToast: (msg: string) => void;
}) {
  const {
    enterVisualEditMode,
    lastDeletedText,
    recordCopyDeletionOutsideVisual,
    consumeDeletedInAdmin,
  } = useStore();

  const [copyDraft, setCopyDraft] = useState<Record<string, string>>(storeConfig.copy);
  const [chartsDraft, setChartsDraft] = useState<Record<SizeChartMode, SizeChartRow[]>>(
    storeConfig.sizeCharts
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [activeChartMode, setActiveChartMode] = useState<SizeChartMode>('tops');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCopyDraft(storeConfig.copy);
    setChartsDraft(storeConfig.sizeCharts);
  }, [storeConfig.copy, storeConfig.sizeCharts]);

  const allSections = useMemo(
    () => Array.from(new Set(EDITABLE_COPY_FIELDS.map((f) => f.section))),
    []
  );

  const groupedFields = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<string, typeof EDITABLE_COPY_FIELDS>();
    for (const f of EDITABLE_COPY_FIELDS) {
      if (!q && selectedSection !== 'all' && f.section !== selectedSection) {
        continue;
      }
      const currentVal = copyDraft[f.key] ?? '';
      if (
        q &&
        !f.label.toLowerCase().includes(q) &&
        !f.section.toLowerCase().includes(q) &&
        !currentVal.toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = map.get(f.section) || [];
      list.push(f);
      map.set(f.section, list);
    }
    return Array.from(map.entries());
  }, [searchQuery, selectedSection, copyDraft]);

  const handleCopyChange = (key: string, nextVal: string) => {
    const prevVal = copyDraft[key] ?? '';
    if (nextVal.trim() === '' && prevVal.trim() !== '') {
      recordCopyDeletionOutsideVisual(key, prevVal, storeConfig.visualStyles?.[key]);
    }
    setCopyDraft((prev) => ({ ...prev, [key]: nextVal }));
  };

  const handleDeleteField = (key: string) => {
    const prevVal = copyDraft[key] ?? '';
    if (prevVal.trim() !== '') {
      recordCopyDeletionOutsideVisual(key, prevVal, storeConfig.visualStyles?.[key]);
    }
    setCopyDraft((prev) => ({ ...prev, [key]: '' }));
  };

  const handleUndoSingleDeleted = () => {
    const restored = consumeDeletedInAdmin();
    if (!restored) return;
    if (restored.kind === 'copy' && restored.key) {
      setCopyDraft((prev) => ({ ...prev, [restored.key!]: restored.text }));
      showToast('Сая устгасан текстийг сэргээлээ.');
    }
  };

  const updateChartRow = (
    mode: SizeChartMode,
    rowIndex: number,
    patch: Partial<SizeChartRow>
  ) => {
    setChartsDraft((prev) => ({
      ...prev,
      [mode]: (prev[mode] || []).map((r, i) => (i === rowIndex ? { ...r, ...patch } : r)),
    }));
  };

  const addChartRow = (mode: SizeChartMode) => {
    const template: SizeChartRow =
      mode === 'bottoms'
        ? {
            size: 'XXL',
            minHeight: 185,
            maxHeight: 196,
            minWeight: 90,
            maxWeight: 110,
            waist: 94,
            thigh: 40,
            length: 112,
            inseam: 79,
          }
        : mode === 'accessories'
        ? {
            size: 'L',
            minHeight: 150,
            maxHeight: 205,
            minWeight: 45,
            maxWeight: 120,
            circumference: 60,
            notes: 'Том хэмжээ',
          }
        : {
            size: 'XXL',
            minHeight: 185,
            maxHeight: 196,
            minWeight: 90,
            maxWeight: 110,
            chest: 70,
            shoulder: 66,
            length: 78,
            sleeve: 66,
          };
    setChartsDraft((prev) => ({
      ...prev,
      [mode]: [...(prev[mode] || []), template],
    }));
  };

  const removeChartRow = (mode: SizeChartMode, rowIndex: number) => {
    setChartsDraft((prev) => ({
      ...prev,
      [mode]: (prev[mode] || []).filter((_, i) => i !== rowIndex),
    }));
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await saveStoreConfig({
        ...storeConfig,
        copy: copyDraft,
        sizeCharts: chartsDraft,
      });
      showToast('Дэлгүүрийн текст болон хэмжээний хүснэгтийг хадгаллаа.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Хадгалахад алдаа гарлаа.');
    } finally {
      setSaving(false);
    }
  };

  const currentRows = chartsDraft[activeChartMode] || [];

  return (
    <div className="space-y-6">
      {/* Live Visual Editor Launch Banner */}
      <div className="bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#38BDF8]">
            ВИЗУАЛ ЗАСВАРЛАГЧ
          </p>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F3F4F6]">
            Шууд дэлгэц дээрх текст засварлагч
          </h2>
          <p className="text-xs text-[#A1A6B3]">
            Дэлгүүрийн бодит нүүр, цуглуулга, хэмжээ хуудсан дээр шууд дарж текст, фонт, хэмжээ, байрлал болон нэмэлт текст блок засах.
          </p>
        </div>

        <button
          type="button"
          onClick={() => enterVisualEditMode('home')}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2E90FA] hover:bg-[#38BDF8] text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0"
        >
          <Eye className="w-4 h-4" />
          <span>Шууд дэлгэц дээр засах</span>
        </button>
      </div>

      {/* Storefront Copy Editor */}
      <section className="bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#272A34] pb-4">
          <div>
            <h3 className="font-display text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[#F3F4F6]">
              Дэлгүүрийн бичвэрүүд
            </h3>
            <p className="text-xs text-[#A1A6B3] mt-0.5">
              Хэсгээр шүүж эсвэл хайж засаад хадгална уу
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lastDeletedText?.kind === 'copy' && (
              <button
                type="button"
                onClick={handleUndoSingleDeleted}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Сая устгасан текстийг сэргээх</span>
              </button>
            )}

            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="w-4 h-4 text-[#A1A6B3] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Талбар эсвэл текст хайх..."
                className="w-full bg-[#090A0E] border border-[#272A34] pl-9 pr-3 py-2 text-xs text-[#F3F4F6] placeholder:text-[#A1A6B3]/60 focus:outline-none focus:border-[#2E90FA]"
              />
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F3F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Хадгалж байна...' : 'Өөрчлөлт хадгалах'}</span>
            </button>
          </div>
        </div>

        {/* Section Filter Pills */}
        {!searchQuery.trim() && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedSection('all')}
              className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                selectedSection === 'all'
                  ? 'bg-[#2E90FA] text-white border-[#38BDF8] font-semibold'
                  : 'bg-[#090A0E] text-[#A1A6B3] border-[#272A34] hover:text-[#F3F4F6]'
              }`}
            >
              Бүх хэсэг ({EDITABLE_COPY_FIELDS.length})
            </button>
            {allSections.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSelectedSection(sec)}
                className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                  selectedSection === sec
                    ? 'bg-[#2E90FA] text-white border-[#38BDF8] font-semibold'
                    : 'bg-[#090A0E] text-[#A1A6B3] border-[#272A34] hover:text-[#F3F4F6]'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-4">
          {groupedFields.map(([section, fields]) => (
            <div
              key={section}
              className="bg-[#090A0E]/70 border border-[#272A34] p-5 space-y-4"
            >
              <h4 className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#38BDF8] border-b border-[#272A34] pb-2.5">
                {section}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {fields.map((field) => {
                  const val = copyDraft[field.key] ?? '';
                  return (
                    <div
                      key={field.key}
                      className={field.multiline ? 'md:col-span-2 space-y-1.5' : 'space-y-1.5'}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`copy-${field.key}`}
                          className="text-xs text-[#A1A6B3] font-medium"
                        >
                          {field.label}
                        </label>
                        {val.trim() !== '' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteField(field.key)}
                            className="inline-flex items-center gap-1 text-[11px] text-[#A1A6B3] hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Устгах</span>
                          </button>
                        )}
                      </div>
                      {field.multiline ? (
                        <textarea
                          id={`copy-${field.key}`}
                          rows={2}
                          value={val}
                          onChange={(e) => handleCopyChange(field.key, e.target.value)}
                          placeholder="Хоосон бол дэлгүүрээс хайрцагтай нь нуугдана"
                          className="w-full bg-[#111319] border border-[#272A34] px-3.5 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
                        />
                      ) : (
                        <input
                          id={`copy-${field.key}`}
                          type="text"
                          value={val}
                          onChange={(e) => handleCopyChange(field.key, e.target.value)}
                          placeholder="Хоосон бол дэлгүүрээс хайрцагтай нь нуугдана"
                          className="w-full bg-[#111319] border border-[#272A34] px-3.5 py-2 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#2E90FA]"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Store-Wide Size Chart Editor */}
      <section className="bg-[#111319]/90 border border-[#272A34] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#272A34] pb-4">
          <div>
            <h3 className="font-display text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[#F3F4F6]">
              Ангиллын хэмжээний хүснэгтүүд
            </h3>
            <p className="text-xs text-[#A1A6B3] mt-0.5">
              Дээд хувцас, футболк, өмд, нэмэлт хэрэгслийн ерөнхий хэмжээний хүснэгтийг удирдах
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['tops', 'Дээд хувцас'],
                ['tees', 'Футболк'],
                ['bottoms', 'Өмд'],
                ['accessories', 'Нэмэлт хэрэгсэл'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setActiveChartMode(mode)}
                className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer ${
                  activeChartMode === mode
                    ? 'bg-[#F4F4F6] text-[#090A0E] border-[#F4F4F6] font-semibold'
                    : 'bg-[#111319] text-[#A1A1AA] border-[#272A34] hover:text-[#F4F4F6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-[#111319] border border-[#272A34] p-6 sm:p-7 space-y-5 overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-[#272A34] text-[#A1A1AA]">
                <th className="py-3 pr-2">Хэмжээ</th>
                <th className="py-3 px-2">Өндөр (мин–макс)</th>
                <th className="py-3 px-2">Жин (мин–макс)</th>
                {activeChartMode === 'bottoms' ? (
                  <>
                    <th className="py-3 px-2">Бүсэлхий</th>
                    <th className="py-3 px-2">Гуя</th>
                    <th className="py-3 px-2">Урт</th>
                    <th className="py-3 px-2">Дотор урт</th>
                  </>
                ) : activeChartMode === 'accessories' ? (
                  <>
                    <th className="py-3 px-2">Тойрог</th>
                    <th className="py-3 px-2">Тайлбар</th>
                  </>
                ) : (
                  <>
                    <th className="py-3 px-2">Цээж</th>
                    <th className="py-3 px-2">Мөр</th>
                    <th className="py-3 px-2">Урт</th>
                    <th className="py-3 px-2">Ханцуй</th>
                  </>
                )}
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#272A34]">
              {currentRows.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 pr-2">
                    <input
                      type="text"
                      value={row.size}
                      onChange={(e) =>
                        updateChartRow(activeChartMode, idx, { size: e.target.value })
                      }
                      className="w-14 bg-[#090A0E] border border-[#272A34] px-2 py-1.5 text-[#F4F4F6]"
                    />
                  </td>
                  <td className="py-2.5 px-2 whitespace-nowrap">
                    <input
                      type="number"
                      value={row.minHeight}
                      onChange={(e) =>
                        updateChartRow(activeChartMode, idx, {
                          minHeight: Number(e.target.value),
                        })
                      }
                      className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                    />
                    <span className="mx-1 text-[#A1A1AA]">–</span>
                    <input
                      type="number"
                      value={row.maxHeight}
                      onChange={(e) =>
                        updateChartRow(activeChartMode, idx, {
                          maxHeight: Number(e.target.value),
                        })
                      }
                      className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                    />
                  </td>
                  <td className="py-2.5 px-2 whitespace-nowrap">
                    <input
                      type="number"
                      value={row.minWeight}
                      onChange={(e) =>
                        updateChartRow(activeChartMode, idx, {
                          minWeight: Number(e.target.value),
                        })
                      }
                      className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                    />
                    <span className="mx-1 text-[#A1A1AA]">–</span>
                    <input
                      type="number"
                      value={row.maxWeight}
                      onChange={(e) =>
                        updateChartRow(activeChartMode, idx, {
                          maxWeight: Number(e.target.value),
                        })
                      }
                      className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                    />
                  </td>
                  {activeChartMode === 'bottoms' ? (
                    <>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          value={row.waist ?? 0}
                          onChange={(e) =>
                            updateChartRow(activeChartMode, idx, {
                              waist: Number(e.target.value),
                            })
                          }
                          className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          value={row.thigh ?? 0}
                          onChange={(e) =>
                            updateChartRow(activeChartMode, idx, {
                              thigh: Number(e.target.value),
                            })
                          }
                          className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          value={row.length ?? 0}
                          onChange={(e) =>
                            updateChartRow(activeChartMode, idx, {
                              length: Number(e.target.value),
                            })
                          }
                          className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          value={row.inseam ?? 0}
                          onChange={(e) =>
                            updateChartRow(activeChartMode, idx, {
                              inseam: Number(e.target.value),
                            })
                          }
                          className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                        />
                      </td>
                    </>
                  ) : activeChartMode === 'accessories' ? (
                    <>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          value={row.circumference ?? 58}
                          onChange={(e) =>
                            updateChartRow(activeChartMode, idx, {
                              circumference: Number(e.target.value),
                            })
                          }
                          className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="text"
                          value={row.notes || ''}
                          onChange={(e) =>
                            updateChartRow(activeChartMode, idx, { notes: e.target.value })
                          }
                          className="w-48 bg-[#090A0E] border border-[#272A34] px-2 py-1.5 font-sans text-[#F4F4F6]"
                        />
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          value={row.chest ?? 0}
                          onChange={(e) =>
                            updateChartRow(activeChartMode, idx, {
                              chest: Number(e.target.value),
                            })
                          }
                          className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          value={row.shoulder ?? 0}
                          onChange={(e) =>
                            updateChartRow(activeChartMode, idx, {
                              shoulder: Number(e.target.value),
                            })
                          }
                          className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          value={row.length ?? 0}
                          onChange={(e) =>
                            updateChartRow(activeChartMode, idx, {
                              length: Number(e.target.value),
                            })
                          }
                          className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          value={row.sleeve ?? 0}
                          onChange={(e) =>
                            updateChartRow(activeChartMode, idx, {
                              sleeve: Number(e.target.value),
                            })
                          }
                          className="w-16 bg-[#090A0E] border border-[#272A34] px-1.5 py-1.5 text-[#F4F4F6]"
                        />
                      </td>
                    </>
                  )}
                  <td className="py-2.5 pl-2">
                    <button
                      type="button"
                      aria-label="Мөр устгах"
                      onClick={() => removeChartRow(activeChartMode, idx)}
                      className="text-[#A1A1AA] hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex items-center justify-between pt-4 border-t border-[#272A34]">
            <button
              type="button"
              onClick={() => addChartRow(activeChartMode)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#272A34] bg-[#090A0E] hover:border-[#F4F4F6]/40 text-[#F4F4F6] text-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Хэмжээний мөр нэмэх</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAll}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#F4F4F6] hover:bg-white disabled:opacity-50 text-[#090A0E] text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Хадгалж байна...' : 'Хүснэгт хадгалах'}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
