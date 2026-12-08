/** The two breakpoints, for the few places JavaScript needs them. Mirrors the media queries in the .scss files. */
export const BREAKPOINTS = {
  /** Phones: max-width 720px */
  mobile: '(max-width: 720px)',
  /** Phones and tablets: max-width 1024px. Filters become a drawer, the header links a burger menu. */
  tablet: '(max-width: 1024px)',
} as const;
