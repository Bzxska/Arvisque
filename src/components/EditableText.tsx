import React, { useRef } from 'react';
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
}

/**
 * Renders an editable storefront copy field.
 * - If deleted / empty, returns null immediately (even in visualEditMode).
 * - In visualEditMode, clicking selects the field and suppresses parent button/link navigation.
 * - Supports drag-to-reposition with live snap alignment guides.
 */
export function EditableText({ copyKey, as = 'span', className = '' }: EditableTextProps) {
  const {
    activeCopy,
    activeVisualStyles,
    visualEditMode,
    selectedEdit,
    setSelectedEdit,
    updateDraftVisualStyle,
    snapEnabled,
    setActiveGuides,
  } = useStore();

  const elRef = useRef<HTMLElement | null>(null);
  const text = activeCopy[copyKey] ?? '';

  // Complete removal when deleted / empty (even in edit mode)
  if (text.trim() === '') {
    return null;
  }

  const styleOverride = activeVisualStyles[copyKey];
  const isSelected =
    visualEditMode && selectedEdit?.kind === 'copy' && selectedEdit.key === copyKey;

  const offsetX = styleOverride?.offsetX ?? 0;
  const offsetY = styleOverride?.offsetY ?? 0;

  const inlineStyle: React.CSSProperties = {
    fontFamily: fontStyleToCss(styleOverride?.fontFamily),
    fontSize: styleOverride?.fontSize ? `${styleOverride.fontSize}px` : undefined,
    transform:
      offsetX !== 0 || offsetY !== 0 ? `translate(${offsetX}px, ${offsetY}px)` : undefined,
    display: offsetX !== 0 || offsetY !== 0 || visualEditMode ? 'inline-block' : undefined,
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!visualEditMode) return;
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
    // Recover base (untransformed) rect for origin axis snapping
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

  const editClasses = visualEditMode
    ? `cursor-move transition-shadow ${
        isSelected
          ? 'ring-2 ring-[#2E90FA] ring-offset-2 ring-offset-[#090A0E] rounded-xs'
          : 'hover:ring-1 hover:ring-white/50 hover:ring-offset-1 hover:ring-offset-[#090A0E] rounded-xs'
      }`
    : '';

  const Tag = as;

  return (
    <Tag
      ref={elRef as React.RefObject<never>}
      data-editable-rect={copyKey}
      style={inlineStyle}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className={`${className} ${editClasses}`.trim()}
    >
      {text}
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
