import React, { useEffect, useRef, useState } from 'react';
import { fontStyleToCss, useStore } from '../context/StoreContext';
import { computeSnapAlignment, type RectBox } from '../utils/storeLogic';

export function useCopyText(copyKey: string): string {
  const { activeCopy } = useStore();
  return activeCopy[copyKey] ?? '';
}

export function useHasCopy(copyKey: string): boolean {
  const text = useCopyText(copyKey);
  return text.trim().length > 0;
}

export function useHasAnyCopy(keys: string[]): boolean {
  const { activeCopy } = useStore();
  return keys.some((k) => (activeCopy[k] ?? '').trim().length > 0);
}

interface EditableTextProps {
  copyKey: string;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div';
  className?: string;
  renderContent?: (text: string) => React.ReactNode;
}

/**
 * Renders an editable storefront copy field.
 * - If deleted / empty, returns null immediately (even in visualEditMode).
 * - In visualEditMode:
 *   - Single click / drag selects and moves the text freely with live snap alignment guides.
 *   - Double-click opens direct inline text editing right on the page.
 *   - Supports custom font family, font size, and color overrides.
 */
export function EditableText({
  copyKey,
  as = 'span',
  className = '',
  renderContent,
}: EditableTextProps) {
  const {
    activeCopy,
    activeVisualStyles,
    visualEditMode,
    selectedEdit,
    setSelectedEdit,
    updateDraftCopy,
    updateDraftVisualStyle,
    snapEnabled,
    setActiveGuides,
  } = useStore();

  const elRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const [inlineEditing, setInlineEditing] = useState(false);
  const [inlineValue, setInlineValue] = useState('');

  const text = activeCopy[copyKey] ?? '';

  useEffect(() => {
    if (!visualEditMode) {
      setInlineEditing(false);
    }
  }, [visualEditMode]);

  useEffect(() => {
    if (inlineEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [inlineEditing]);

  // Complete removal when deleted / empty (even in edit mode)
  if (text.trim() === '' && !inlineEditing) {
    return null;
  }

  const styleOverride = activeVisualStyles[copyKey];
  const isSelected =
    visualEditMode && selectedEdit?.kind === 'copy' && selectedEdit.key === copyKey;

  const offsetX = styleOverride?.offsetX ?? 0;
  const offsetY = styleOverride?.offsetY ?? 0;
  const hasOffset = offsetX !== 0 || offsetY !== 0;

  const customColorStyles: React.CSSProperties = styleOverride?.color
    ? {
        color: styleOverride.color,
        WebkitTextFillColor: styleOverride.color,
        backgroundImage: 'none',
        background: 'none',
      }
    : {};

  const inlineStyle: React.CSSProperties = {
    fontFamily: fontStyleToCss(styleOverride?.fontFamily),
    fontSize: styleOverride?.fontSize ? `${styleOverride.fontSize}px` : undefined,
    transform: hasOffset ? `translate(${offsetX}px, ${offsetY}px)` : undefined,
    display: hasOffset || visualEditMode ? 'inline-block' : undefined,
    position: hasOffset || visualEditMode ? 'relative' : undefined,
    zIndex: isSelected ? 35 : hasOffset ? 15 : undefined,
    ...customColorStyles,
  };

  const commitInline = () => {
    setInlineEditing(false);
    updateDraftCopy(copyKey, inlineValue);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!visualEditMode || inlineEditing) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedEdit({ kind: 'copy', key: copyKey });

    const el = elRef.current;
    if (!el) return;

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startOffsetX = styleOverride?.offsetX ?? 0;
    const startOffsetY = styleOverride?.offsetY ?? 0;

    const rect = el.getBoundingClientRect();
    const baseRect: RectBox = {
      left: rect.left - startOffsetX,
      right: rect.right - startOffsetX,
      top: rect.top - startOffsetY,
      bottom: rect.bottom - startOffsetY,
      centerX: rect.left + rect.width / 2 - startOffsetX,
      centerY: rect.top + rect.height / 2 - startOffsetY,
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

    const onMove = (moveEvent: PointerEvent) => {
      const rawDx = startOffsetX + (moveEvent.clientX - startClientX);
      const rawDy = startOffsetY + (moveEvent.clientY - startClientY);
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
      updateDraftVisualStyle(copyKey, { offsetX: snappedDx, offsetY: snappedDy });
    };

    const onUp = () => {
      setActiveGuides([]);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleClick = (e: React.MouseEvent) => {
    if (!visualEditMode) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedEdit({ kind: 'copy', key: copyKey });
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (!visualEditMode) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedEdit({ kind: 'copy', key: copyKey });
    setInlineValue(text);
    setInlineEditing(true);
  };

  const editClasses = visualEditMode
    ? `cursor-move transition-shadow ${
        isSelected
          ? 'ring-2 ring-[#2E90FA] ring-offset-2 ring-offset-[#090A0E] rounded-xs'
          : 'hover:ring-1 hover:ring-white/50 hover:ring-offset-1 hover:ring-offset-[#090A0E] rounded-xs'
      }`
    : '';

  const Tag = as;

  if (visualEditMode && inlineEditing) {
    return (
      <Tag
        ref={elRef as React.RefObject<never>}
        style={inlineStyle}
        onClick={(e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className={`${className} ring-2 ring-[#38BDF8] bg-[#090A0E]/95 rounded-xs`.trim()}
      >
        <textarea
          ref={inputRef}
          rows={text.length > 45 ? 3 : 1}
          value={inlineValue}
          onChange={(e) => setInlineValue(e.target.value)}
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
          className="min-w-[160px] w-full bg-[#090A0E] text-[#F3F4F6] border border-[#2E90FA] px-2 py-1 text-inherit font-inherit leading-inherit focus:outline-none resize-y"
        />
      </Tag>
    );
  }

  return (
    <Tag
      ref={elRef as React.RefObject<never>}
      data-editable-rect={copyKey}
      style={inlineStyle}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      title={visualEditMode ? 'Чирж зөөнө үү · Хоёр товшиж засна уу' : undefined}
      className={`${className} ${editClasses}`.trim()}
    >
      {renderContent ? renderContent(text) : text}
    </Tag>
  );
}

interface EditableActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  copyKey: string;
  children?: React.ReactNode;
}

/**
 * Clickable button wrapper bound to an editable copy key.
 * - Automatically hides the ENTIRE button box if the copy text is deleted/empty (even in edit mode).
 * - In visualEditMode, clicking selects the text instead of triggering the button's normal action.
 */
export function EditableActionButton({
  copyKey,
  onClick,
  className = '',
  children,
  ...rest
}: EditableActionButtonProps) {
  const { visualEditMode, setSelectedEdit } = useStore();
  const hasCopy = useHasCopy(copyKey);

  if (!hasCopy) return null;

  return (
    <button
      {...rest}
      onClick={(e) => {
        if (visualEditMode) {
          e.preventDefault();
          e.stopPropagation();
          setSelectedEdit({ kind: 'copy', key: copyKey });
          return;
        }
        onClick?.(e);
      }}
      className={className}
    >
      <EditableText copyKey={copyKey} as="span" />
      {children}
    </button>
  );
}
