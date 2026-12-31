/* eslint-env node */
// Original 24-unit monoline glyphs; PNGs are bundled so no SVG runtime is needed.
const fs = require('fs');
const { Resvg } = require(process.env.BARRIO_RESVG_MODULE || '@resvg/resvg-js');
const paths = {
  home: '<path d="m3 10 9-7 9 7v10H6V10m4 10v-7h4v7"/>',
  study: '<path d="M12 5C9 3 5 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v15"/>',
  progress: '<path d="M5 20v-7m7 7V8m7 12V3M3 21h19"/>',
  settings:
    '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="white"/><circle cx="15" cy="17" r="3" fill="white"/>',
  audio: '<path d="M10 5 5 9H2v6h3l5 4V5m5 3c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',
  add: '<path d="M12 4v16M4 12h16"/>',
  back: '<path d="m12 4-8 8 8 8M4 12h17"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  quiz: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
  retry: '<path d="M4 10a8.3 8.3 0 1 1 1.6 7M4 5v5h5"/>',
  phrases:
    '<path d="M8 18 3 21V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4H8ZM8 9h8m-8 4h5"/>',
  saved: '<path d="m12 2.5 3 6.1 6.7 1-4.9 4.7 1.2 6.7-6-3.2L6 21l1.2-6.7-4.9-4.7 6.7-1Z"/>',
  decks: '<rect x="3" y="8" width="15" height="13" rx="2.5"/><path d="M7 4h11a3 3 0 0 1 3 3v9"/>',
  people:
    '<circle cx="9" cy="8" r="4"/><path d="M2 20v-1a6 6 0 0 1 6-5h2a6 6 0 0 1 6 5v1m0-16a4 4 0 0 1 0 8m2 2c3 .8 4 3 4 6"/>',
  bus: '<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 7h16M4 13h16M7 19v2m10-2v2M8 16h1m6 0h1"/>',
  coffee:
    '<path d="M3 9h14v4a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Zm14 0h2a3 3 0 0 1 0 6h-2M3 21h16M7 6c-2-2 2-2 0-4m6 4c-2-2 2-2 0-4"/>',
  health: '<path d="M12 21 4 13C-1 7 6 0 12 6c6-6 13 1 8 7Zm-6-10h3l2-3 2 7 2-4h3"/>',
  leaf: '<path d="M5 18C0 5 15 7 21 3c0 11-2 20-16 15Zm-2 3 13-11"/>',
  work: '<rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12c6 2 14 2 20 0m-10 1v3"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  music:
    '<path d="M9 17V6l12-3v11M9 10l12-3"/><ellipse cx="6" cy="18" rx="3" ry="2.6"/><ellipse cx="18" cy="15" rx="3" ry="2.6"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 5h4m-3 14h2"/>',
};
for (const [name, content] of Object.entries(paths)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
  fs.writeFileSync(`${__dirname}/${name}.svg`, svg);
  fs.writeFileSync(
    `${__dirname}/${name}.png`,
    new Resvg(svg, { fitTo: { mode: 'width', value: 96 } }).render().asPng(),
  );
}
