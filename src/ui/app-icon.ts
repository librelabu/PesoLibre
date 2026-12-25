/** The app's icon in its colors. After a change to these or the picture, run scripts/icons.mjs and see AppIcon.java. */

import picture from '../../scripts/icon.svg';
import colors from './icons.json';

export type Icon = (typeof colors)[number];

export const ICONS: Icon[] = colors;

export const findIcon = (id: string): Icon => ICONS.find((icon) => icon.id === id) ?? ICONS[0];

/** The part of the picture that shows on a home screen, as the address of an image. */
export function iconPicture(icon: Icon): string {
  const svg = picture
    .replace(/\{(\w+)\}/g, (_, part) => icon[part as keyof Icon])
    .replace('viewBox="0 0 108 108"', 'viewBox="16 16 76 76"');
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
