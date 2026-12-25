/** Colour themes, shared with ConjuLibre. The style sheet names a role, such as --ink, and never a colour. */

const ROLES = ['bg', 'paper', 'ink', 'sub', 'line', 'ui', 'selected', 'on-ui', 'accent', 'mark1', 'mark2', 'mark3'] as const;
type Role = (typeof ROLES)[number];

export interface Theme {
  id: string;
  name: string;
  dark: boolean;
  colors: Record<Role, string>;
}

/** The colours are in the order of the roles. The last three are the wordmark. */
function theme(id: string, name: string, dark: boolean, list: string): Theme {
  const values = list.split(' ');
  return { id, name, dark, colors: Object.fromEntries(ROLES.map((r, i) => [r, `#${values[i]}`])) as Theme['colors'] };
}

export const THEMES: Theme[] = [
  theme('light', 'Light', false, 'f5f4ef ffffff 192b28 566963 dedfd6 176c55 e4f2e9 ffffff a64232 176c55 397b58 a64232'),
  theme('dark', 'Dark', true, '121413 1d2120 eef2ef a9b5af 353d3a 6fd3ab 1f3d33 121413 ffc078 6fd3ab b5dc8a ffc078'),
  theme('amoled', 'AMOLED', true, '000000 101216 f4f7fb aeb6c5 292e36 76e4ed 14323a 000000 ffc88a 76e4ed 72e9a2 a8b7ff'),
  theme('high-contrast', 'High contrast', false, 'ffffff ffffff 000000 2e2e2e 000000 0033cc dce5ff ffffff 94005c 0033cc 5a1fa8 94005c'),
  theme('solarized-light', 'Solarized light', false, 'fdf6e3 eee8d5 324d55 526b70 d3cbb9 176a9b dce9e7 ffffff a05012 176a9b 426a14 a05012'),
  theme('solarized-dark', 'Solarized dark', true, '002b36 073642 eee8d5 a5b8b8 31535b 64b9ef 124755 002b36 e8b757 64b9ef b2cb56 e8b757'),
  theme('nord', 'Nord', true, '242933 2e3440 eceff4 b9c3d3 485468 88c0d0 344b59 242933 ebcb8b 88c0d0 b8d7e5 a3be8c'),
  theme('dracula', 'Dracula', true, '21222c 282a36 f8f8f2 b9bed4 45475a bd93f9 44345f 21222c ffb86c bd93f9 ff79c6 8be9fd'),
  theme('vice', 'Vice', true, '170e29 261839 fff0f8 cfb9dd 533660 ff91cc 4d254a 170e29 ffb777 ffb777 ff91cc 8d8cff'),
  theme('princess', 'Princess', false, 'ffdcec fff8fc 561036 85456a f5b8d5 b8145a ffd3e6 ffffff 8a35ad b8145a b0218a 8a35ad'),
];

/** "system", or an unknown name, follows the phone's light or dark setting. */
export const findTheme = (id: string, phoneIsDark: boolean): Theme =>
  THEMES.find((t) => t.id === id) ?? THEMES[phoneIsDark ? 1 : 0];

/** Red for what deletes something: the button, its background, and the text when the button is filled. */
const DANGER = {
  light: { danger: '#b3261e', 'danger-soft': '#b3261e14', 'on-danger': '#ffffff' },
  dark: { danger: '#ff8f87', 'danger-soft': '#ff8f871a', 'on-danger': '#2b0806' },
};

export function wearTheme(theme: Theme): void {
  const root = document.documentElement;
  for (const role of ROLES) root.style.setProperty(`--${role}`, theme.colors[role]);
  const danger = DANGER[theme.dark ? 'dark' : 'light'];
  for (const [name, color] of Object.entries(danger)) root.style.setProperty(`--${name}`, color);
  root.style.colorScheme = theme.dark ? 'dark' : 'light';
}
