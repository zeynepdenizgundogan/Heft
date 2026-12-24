import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import type { View } from 'react-native';

import type { TextRange } from '@/data';

/** On an iPhone, touching "Add to notebook" ends the marking just before the button is pressed. */
const KEEP_MS = 400;
const PART = '[data-part]';

export const isMarking = () => window.getSelection()?.isCollapsed === false;

/** The browser marks the text, with the same handles as everywhere on the device. We only read it. */
export function useSelectedRange(area: RefObject<ComponentRef<typeof View> | null>) {
  const [range, setRange] = useState<TextRange | null>(null);

  useEffect(() => {
    // On the web a View is an element of the page.
    const element = area.current as unknown as HTMLElement | null;
    if (!element) return;
    let timer: ReturnType<typeof setTimeout>;
    const read = () => {
      const marked = rangeIn(element);
      clearTimeout(timer);
      if (marked) setRange(marked);
      else timer = setTimeout(() => setRange(null), KEEP_MS);
    };
    document.addEventListener('selectionchange', read);
    element.addEventListener('mousedown', letMouseMark, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('selectionchange', read);
      element.removeEventListener('mousedown', letMouseMark, true);
    };
  }, [area]);

  const clear = () => {
    window.getSelection()?.removeAllRanges();
    setRange(null);
  };
  return { range, clear };
}

function rangeIn(element: HTMLElement): TextRange | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return null;
  const marked = selection.getRangeAt(0);
  const parts = [...element.querySelectorAll<HTMLElement>(PART)].filter((part) => marked.intersectsNode(part));
  const [first, last] = [parts[0], parts.at(-1)];
  if (!first || !last) return null;
  const start = first.contains(marked.startContainer)
    ? lengthBefore(first, marked.startContainer, marked.startOffset)
    : 0;
  const end = last.contains(marked.endContainer)
    ? lengthBefore(last, marked.endContainer, marked.endOffset)
    : (last.textContent ?? '').length;
  return {
    start: { part: Number(first.dataset.part), offset: start },
    end: { part: Number(last.dataset.part), offset: end },
  };
}

/** How many characters of the part come before a place in it. */
function lengthBefore(part: HTMLElement, node: Node, offset: number): number {
  const before = document.createRange();
  before.setStart(part, 0);
  before.setEnd(node, offset);
  return before.toString().length;
}

/** A mouse can't mark text from an element that takes the focus, which every word does. */
function letMouseMark({ target }: MouseEvent) {
  const word = target instanceof Element && target.closest(PART) ? target.closest('[tabindex]') : null;
  const tabIndex = word?.getAttribute('tabindex');
  if (!word || !tabIndex) return;
  word.removeAttribute('tabindex');
  setTimeout(() => word.setAttribute('tabindex', tabIndex));
}
