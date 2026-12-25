/** Charts drawn as SVG. They are drawn again whenever their width changes. */

import { sum } from '../data/model';
import type { Point } from '../data/model';
import type { Gain } from '../data/muscle-stats';
import { showNumber, showSets } from '../data/units';
import { h, svg } from './dom';
import { percent, shortDate } from './words';

const LABEL = 12;

/** One value on a line chart. */
interface Mark {
  time: number;
  value: number;
  /** What to say when it is picked. */
  text: string;
}

interface Line {
  marks: Mark[];
  /** The level of the dashed line. */
  reference: number;
  scale: (value: number) => string;
  low: number;
  high: number;
}

function line(marks: Mark[], reference: number, scale: (value: number) => string, others: number[] = []): Line {
  const values = [reference, ...marks.map((m) => m.value), ...others];
  return { marks, reference, scale, low: Math.min(...values), high: Math.max(...values) };
}

/** An exercise that never had any weight is measured by its reps in total. */
export const onlyReps = (points: Point[], best: Point): boolean => [...points, best].every((p) => p.weight === 0);

/** An exercise's results over time, with the PR as a dashed line. */
export function resultLine(points: Point[], best: Point, timed: boolean): Line {
  const reps = onlyReps(points, best);
  const value = (p: Point): number => (reps ? sum(p.reps) : p.weight);
  const marks = points.map((p) => ({ time: p.time, value: value(p), text: showSets(p.weight, p.reps, timed) }));
  return line(marks, value(best), !reps ? showNumber : timed ? (n) => `${n} s` : String);
}

/** A muscle's progress from where it started. The other values are ones that have to fit on the same scale. */
export const progressLine = (gains: Gain[], others: number[] = []): Line =>
  line(
    gains.map((g) => ({ time: g.time, value: g.value, text: percent(g.value) })),
    0,
    percent,
    others,
  );

function drawnToFit(style: string, draw: (el: HTMLElement, width: number, height: number) => void): HTMLElement {
  const el = h('div', { class: `chart ${style}` });
  new ResizeObserver(() => {
    if (el.clientWidth > 0) draw(el, el.clientWidth, el.clientHeight);
  }).observe(el);
  return el;
}

const drawing = (width: number, height: number, ...children: SVGElement[]): SVGElement =>
  svg('svg', { width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' }, ...children);

function label(x: number, y: number, value: string, anchor: 'start' | 'middle' | 'end' = 'start', style = ''): SVGElement {
  return svg('text', { x, y, 'text-anchor': anchor, class: style }, value);
}

function widthOf(value: string): number {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return value.length * LABEL * 0.6;
  context.font = `bold ${LABEL}px Nunito, sans-serif`;
  return context.measureText(value).width;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function places(l: Line, box: Box): { x: (time: number) => number; y: (value: number) => number } {
  const first = l.marks[0].time;
  const span = l.marks[l.marks.length - 1].time - first;
  return {
    x: (time) => (span === 0 ? (box.left + box.right) / 2 : box.left + ((box.right - box.left) * (time - first)) / span),
    // All the same: a flat line at the bottom.
    y: (value) =>
      l.high <= l.low ? box.bottom : box.bottom - ((box.bottom - box.top) * (value - l.low)) / (l.high - l.low),
  };
}

function path(l: Line, x: (time: number) => number, y: (value: number) => number): SVGElement {
  return svg('path', { class: 'line', d: 'M' + l.marks.map((m) => `${x(m.time)},${y(m.value)}`).join('L') });
}

/** Just the line, to go next to its name and number. */
export function sparkline(l: Line): HTMLElement {
  return drawnToFit('spark', (el, width, height) => {
    const { x, y } = places(l, { left: 5, right: width - 5, top: 6, bottom: height - 6 });
    const end = l.marks[l.marks.length - 1];
    const dot = svg('circle', { class: 'dot', cx: x(end.time), cy: y(end.value), r: 4.25 });
    el.replaceChildren(drawing(width, height, path(l, x, y), dot));
  });
}

/** The full chart. Slide a finger across it to read one workout. */
export function lineChart(l: Line, says: string): HTMLElement {
  let picked = l.marks.length - 1;
  const el = drawnToFit('large', draw);
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', says);

  function box(width: number, height: number): Box {
    const widest = Math.max(...[l.reference, l.low, l.high].map((v) => widthOf(l.scale(v))));
    return { left: widest + 12, right: width - 10, top: 34, bottom: height - LABEL - 20 };
  }

  function draw(_: HTMLElement, width: number, height: number): void {
    const area = box(width, height);
    const { x, y } = places(l, area);
    const level = (value: number, dashed: boolean): SVGElement[] => [
      svg('path', { class: dashed ? 'guide dashed' : 'guide', d: `M${area.left},${y(value)}H${area.right}` }),
      label(0, y(value) + LABEL * 0.35, l.scale(value)),
    ];
    const first = l.marks[0];
    const latest = l.marks[l.marks.length - 1];
    const mark = l.marks[picked];
    const reading = `${shortDate(mark.time)}  ·  ${mark.text}`;
    const readingWidth = widthOf(reading);
    const readingX = Math.max(0, Math.min(x(mark.time) - readingWidth / 2, width - readingWidth));
    el.replaceChildren(
      drawing(
        width,
        height,
        ...(y(l.low) - y(l.reference) > LABEL ? level(l.low, false) : []),
        ...(y(l.reference) - y(l.high) > LABEL ? level(l.high, false) : []),
        ...level(l.reference, true),
        label(area.left, height - 3, shortDate(first.time)),
        ...(l.marks.length > 1 ? [label(area.right, height - 3, shortDate(latest.time), 'end')] : []),
        path(l, x, y),
        svg('circle', { class: 'dot', cx: x(mark.time), cy: y(mark.value), r: 6 }),
        label(readingX, LABEL + 2, reading, 'start', 'reading'),
      ),
    );
  }

  const pick = (e: PointerEvent): void => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const at = e.clientX - el.getBoundingClientRect().left;
    const { x } = places(l, box(el.clientWidth, el.clientHeight));
    const distance = l.marks.map((m) => Math.abs(x(m.time) - at));
    picked = distance.indexOf(Math.min(...distance));
    draw(el, el.clientWidth, el.clientHeight);
  };
  el.addEventListener('pointerdown', pick);
  el.addEventListener('pointermove', pick);
  return el;
}

/** Workouts per week, oldest first, ending with this week. */
export function weekBars(counts: number[], goal: number): HTMLElement {
  const el = drawnToFit('weeks', (_, width, height) => {
    const most = Math.max(goal, ...counts);
    const top = LABEL + 8;
    const bottom = height - LABEL - 10;
    const slot = width / counts.length;
    const column = (i: number, y: number, style: string): SVGElement =>
      svg('rect', { class: style, x: slot * i + 3, y, width: slot - 6, height: bottom - y, rx: 5 });
    const bars = counts.flatMap((n, i) =>
      n === 0
        ? [column(i, top, 'track')]
        : [
            column(i, top, 'track'),
            column(i, bottom - ((bottom - top) * n) / most, 'fill'),
            label(slot * (i + 0.5), top - 5, String(n), 'middle'),
          ],
    );
    el.replaceChildren(
      drawing(
        width,
        height,
        ...bars,
        label(0, height - 3, `${counts.length - 1} weeks ago`),
        label(width, height - 3, 'This week', 'end'),
      ),
    );
  });
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `Workouts per week, oldest first: ${counts.join(' ')}`);
  return el;
}
