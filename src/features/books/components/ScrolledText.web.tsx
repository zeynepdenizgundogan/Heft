import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

import { isMarking } from '@/features/sentences';
import { spacing } from '@/shared/theme';

import { useSize } from '../hooks/useSize.web';
import { sectionAt, type Section } from '../model/sections';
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

const around = (section: number, sections: Section[]) => ({
  section,
  first: Math.max(0, section - 1),
  last: Math.min(sections.length - 1, section + 1),
});

/** The whole book below each other. Only the section on the screen and some next to it are there. */
export function ScrolledText(props: TextProps) {
  const { title, parts, sections, pictures, fontSize, selected, marks, onSelect, place, onPlace } = props;
  const area = useRef<HTMLDivElement>(null);
  const size = useSize(area);
  const [shown, setShown] = useState(() => around(sectionAt(sections, place().part), sections));
  /** How far below the top the place is. */
  const below = useRef(0);
  const placedAt = useRef(0);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(rest.current), []);

  /** Short chapters need more of them, so that there is always something to scroll to. */
  const fill = () => {
    const { scrollTop, scrollHeight, clientHeight } = area.current!;
    if (shown.last < sections.length - 1 && scrollHeight - scrollTop < 2 * clientHeight) {
      setShown({ ...shown, last: shown.last + 1 });
    } else if (shown.first > 0 && scrollTop < clientHeight) {
      setShown({ ...shown, first: shown.first - 1 });
    }
  };

  // Other sections, a larger text or a turned device must not move what the user reads.
  useLayoutEffect(() => {
    const element = area.current!;
    const now = findPlace(element, place());
    if (now) element.scrollTop += now.top - below.current;
    placedAt.current = element.scrollTop;
    if (size) fill();
    // The others are new each time, but do not move the text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, fontSize, size]);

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
    onPlace(now, isBottom && shown.last === sections.length - 1);
    if (section === shown.section) fill();
    else {
      const next = around(section, sections);
      // What is being marked must stay on the page.
      setShown(
        isMarking()
          ? { section, first: Math.min(shown.first, next.first), last: Math.max(shown.last, next.last) }
          : next,
      );
    }
  };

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
          .slice(shown.first, shown.last + 1)
          .map((section) => (
            <SectionText
              key={section.start}
              section={section}
              parts={parts}
              pictures={pictures}
              fontSize={fontSize}
              room={size}
              selected={selected}
              marks={marks}
              onSelect={onSelect}
            />
          ))}
    </div>
  );
}
