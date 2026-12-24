import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

import { spacing } from '@/shared/theme';

import { useSize } from '../hooks/useSize.web';
import { sectionAt } from '../model/sections';
import { SectionText } from './SectionText.web';
import { areaStyle, REST_MS, type TextProps } from './textProps.web';
import { findPlace, firstPlace } from './textOnScreen.web';

const style: CSSProperties = {
  ...areaStyle,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  // We keep the place ourselves, because not every browser does.
  overflowAnchor: 'none',
};

/** The whole book below each other. Only the section on the screen and those next to it are there. */
export function ScrolledText(props: TextProps) {
  const { title, parts, sections, pictures, fontSize, selected, onSelect, place, onPlace } = props;
  const area = useRef<HTMLDivElement>(null);
  const size = useSize(area);
  const [middle, setMiddle] = useState(() => sectionAt(sections, place().part));
  /** How far below the top the place is. */
  const below = useRef(0);
  const placedAt = useRef(0);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(rest.current), []);

  // Other sections, a larger text or a turned device must not move what the user reads.
  useLayoutEffect(() => {
    const element = area.current!;
    const now = findPlace(element, place());
    if (now) element.scrollTop += now.top - below.current;
    placedAt.current = element.scrollTop;
    // `place` is new each time, but does not move the text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [middle, fontSize, size]);

  const look = () => {
    const element = area.current;
    // Putting the text where it belongs is not reading on.
    if (!element || element.scrollTop === placedAt.current) return;
    const now = firstPlace(element);
    if (!now) return;
    const section = sectionAt(sections, now.part);
    // Below the last line there is only a gap.
    const isBottom = element.scrollTop + element.clientHeight >= element.scrollHeight - spacing.xxl;
    below.current = findPlace(element, now)!.top;
    onPlace(now, isBottom && middle + 1 >= sections.length - 1);
    setMiddle(section);
  };

  const first = Math.max(0, middle - 1);
  return (
    <div
      ref={area}
      role="region"
      aria-label={title}
      tabIndex={0}
      style={style}
      onScroll={() => {
        clearTimeout(rest.current);
        rest.current = setTimeout(look, REST_MS);
      }}>
      {size &&
        sections
          .slice(first, middle + 2)
          .map((section) => (
            <SectionText
              key={section.start}
              section={section}
              parts={parts}
              pictures={pictures}
              fontSize={fontSize}
              room={size}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
    </div>
  );
}
