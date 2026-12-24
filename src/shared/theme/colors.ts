export interface Palette {
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  primary: string;
  onPrimary: string;
  der: string;
  die: string;
  das: string;
  error: string;
  /** The red line down the middle of a vocabulary notebook. */
  centerLine: string;
  /** Ruled lines and thin borders. Decorative, never the only sign of anything. */
  rule: string;
  /** Behind the word that is open. */
  highlight: string;
  /** What the user marks in a text. */
  yellow: string;
  green: string;
  blue: string;
  red: string;
  purple: string;
  backdrop: string;
  /** The closed notebook on the log-in page. */
  cover: string;
  spine: string;
  coverLabel: string;
}

export const light: Palette = {
  background: '#F3F6F8',
  surface: '#FFFFFF',
  text: '#17233F',
  textSecondary: '#55617A',
  primary: '#2447C5',
  onPrimary: '#FFFFFF',
  der: '#1D5FBF',
  die: '#C0304A',
  das: '#1F7A4D',
  error: '#C0304A',
  centerLine: '#C0304A',
  rule: '#D3DCE6',
  highlight: '#E4F26B',
  yellow: '#FFE58A',
  green: '#BDEBC4',
  blue: '#BFDDFF',
  red: '#FFC9C9',
  purple: '#E2CDFF',
  backdrop: 'rgba(23, 35, 63, 0.35)',
  cover: '#2447C5',
  spine: '#1D3AA3',
  coverLabel: '#FFFFFF',
};

export const dark: Palette = {
  background: '#10151F',
  surface: '#1A2130',
  text: '#E8EDF6',
  textSecondary: '#9BA7BD',
  primary: '#8FA8FF',
  onPrimary: '#10151F',
  der: '#7FB2FF',
  die: '#FF8FA0',
  das: '#6FD3A0',
  error: '#FF8FA0',
  centerLine: '#FF8FA0',
  rule: '#2C374A',
  highlight: '#4A5414',
  yellow: '#5C4A00',
  green: '#1F5134',
  blue: '#1F4477',
  red: '#6E2A33',
  purple: '#4B3578',
  backdrop: 'rgba(0, 0, 0, 0.55)',
  cover: '#1A2130',
  spine: '#0B0F17',
  coverLabel: '#10151F',
};
