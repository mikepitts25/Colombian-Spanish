/** Decorative lighting only. All interface colors follow the selected app theme. */
export const cafeColors = {
  sunsetWash: '#F9AE55',
  lamplight: '#FFD36B',
  steam: '#FFF7E6',
} as const;

// Decorative hillside colors never sit behind text.
const day = {
  sun: '#F7BD52',
  far: '#9DC7AB',
  near: '#519580',
  leaves: '#195747',
  gold: '#FFCB62',
  blue: '#6AA6C4',
  coral: '#EE8961',
  tile: '#A74C33',
  window: '#FFF4D6',
};
const night = { ...day, far: '#426F68', near: '#2D574A', leaves: '#87C3A6' };
export const puebloColors = { light: day, dark: night };
