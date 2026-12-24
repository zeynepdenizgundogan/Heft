import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

import { useReducedMotion } from '@/shared/lib/useReducedMotion';
import { spacing } from '@/shared/theme';

import { useSize, type Size } from '../hooks/useSize.web';
import { useTurning } from '../hooks/useTurning.web';
import { sectionAt } from '../model/sections';
import { SectionText } from './SectionText.web';
import { areaStyle, REST_MS, type TextProps } from './textProps.web';
import { findPlace, firstPlace } from './textOnScreen.web';

/**
 * Between two screens. The next one starts outside of the window, because a mouse next to the text
 * marks the nearest one.
 */
const gapFor = ({ width }: Size) => Math.max(spacing.xxl, window.innerWidth - width);

const style: CSSProperties = { ...areaStyle, overflow: 'hidden', touchAction: 'pan-y pinch-zoom' };

/**
 * A section of the book, as screens next to each other. The browser divides the text: every column
 * is as large as the screen.
 */
export function PagedText(props: TextProps) {
  const { ref, title, parts, sections, pictures, fontSize, selected, marks, onSelect, place, onPlace } = props;
  const reducedMotion = useReducedMotion();
  const area = useRef<HTMLDivElement>(null);
  const size = useSize(area);
  const gap = useMemo(() => (size ? gapFor(size) : 0), [size]);
  const [index, setIndex] = useState(() => sectionAt(sections, place().part));
  /** Where to go when another section is there. */
  const landing = useRef<'start' | 'end' | null>(null);
  const screen = useRef(0);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(rest.current), []);

  const screens = () => {
    const { scrollWidth, clientWidth } = area.current!;
    return Math.max(1, Math.round((scrollWidth + gap) / (clientWidth + gap)));
  };
  const show = (next: number, smooth: boolean) => {
    const element = area.current!;
    screen.current = next;
    element.scrollTo({ left: next * (element.clientWidth + gap), behavior: smooth ? 'smooth' : 'instant' });
  };
  const tell = () => {
    const element = area.current!;
    const ahead = screen.current * (element.clientWidth + gap) - element.scrollLeft;
    const now = firstPlace(element, ahead);
    if (now) onPlace(now, index === sections.length - 1 && screen.current === screens() - 1);
  };

  // Another size of the text or of the screen divides the text in another way.
  useLayoutEffect(() => {
    const element = area.current!;
    if (!size) return;
    const land = landing.current;
    landing.current = null;
    if (land) {
      show(land === 'start' ? 0 : screens() - 1, false);
      return tell();
    }
    const now = findPlace(element, place());
    if (now) show(Math.floor((element.scrollLeft + now.left + 1) / (element.clientWidth + gap)), false);
    // The others are new each time, but do not move the text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, fontSize, size]);

  const step = (direction: 1 | -1) => {
    const next = screen.current + direction;
    if (next >= 0 && next < screens()) {
      show(next, !reducedMotion);
      tell();
    } else if (sections[index + direction]) {
      landing.current = direction === 1 ? 'start' : 'end';
      setIndex(index + direction);
    } else tell();
  };
  useImperativeHandle(ref, () => ({ step }));
  const swipe = useTurning(step);

  // Something else moved the text, for example the focus went to a word on another screen.
  const align = () => {
    const element = area.current;
    if (!element) return;
    const nearest = Math.round(element.scrollLeft / (element.clientWidth + gap));
    if (nearest === screen.current) return;
    show(nearest, false);
    tell();
  };

  return (
    <div
      ref={area}
      role="region"
      aria-label={title}
      tabIndex={0}
      style={style}
      {...swipe}
      onScroll={() => {
        clearTimeout(rest.current);
        rest.current = setTimeout(align, REST_MS);
      }}>
      {size && (
        <div style={{ height: size.height, columnWidth: size.width, columnGap: gap, columnFill: 'auto' }}>
          <SectionText
            key={index}
            section={sections[index]!}
            parts={parts}
            pictures={pictures}
            fontSize={fontSize}
            room={size}
            selected={selected}
            marks={marks}
            onSelect={onSelect}
          />
        </div>
      )}
    </div>
  );
}
