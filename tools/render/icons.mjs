// Self-drawn inline SVG icons in the style of the old GUI symbols (16 x 16
// grid, dark outline, flat colours). No copied graphics. Colours are SVG
// presentation attributes, never style attributes.
//
// Every icon is decorative (aria-hidden); the button or text next to it
// carries the name.

const OUT = '#202020';

function svg(cls, body) {
  return `<svg class="${cls}" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">${body}</svg>`;
}

const SHAPES = {
  // Green check: dark outline under a light green stroke.
  check: `<path d="M2.5 8.5 6.2 12 13.5 3.5" fill="none" stroke="${OUT}" stroke-width="3.6" stroke-linecap="square"/><path d="M2.5 8.5 6.2 12 13.5 3.5" fill="none" stroke="#3cb43c" stroke-width="2" stroke-linecap="square"/>`,
  // Green arrow pointing left.
  back: `<path d="M1.5 8 7.5 2.5V5.5H14.5V10.5H7.5V13.5Z" fill="#3cb43c" stroke="${OUT}" stroke-width="1" stroke-linejoin="round"/>`,
  // Yellow arrow pointing up.
  exit: `<path d="M8 1.5 13.5 7.5H10.5V14.5H5.5V7.5H2.5Z" fill="#f2c80f" stroke="${OUT}" stroke-width="1" stroke-linejoin="round"/>`,
  // Red cross.
  cancel: `<path d="M3 3 13 13M13 3 3 13" stroke="${OUT}" stroke-width="4" stroke-linecap="square"/><path d="M3 3 13 13M13 3 3 13" stroke="#d42020" stroke-width="2.2" stroke-linecap="square"/>`,
  // Floppy disk.
  save: `<path d="M1.5 1.5H12.5L14.5 3.5V14.5H1.5Z" fill="#2b4f8a" stroke="${OUT}" stroke-width="1"/><rect x="4" y="2" width="7" height="4.5" fill="#d8d8d8"/><rect x="8.5" y="2.6" width="1.6" height="3.2" fill="#2b4f8a"/><rect x="3.5" y="9" width="9" height="5" fill="#ffffff"/>`,
  // Printer.
  print: `<rect x="4" y="1.5" width="8" height="5" fill="#ffffff" stroke="${OUT}" stroke-width="1"/><rect x="1.5" y="6" width="13" height="6" fill="#b8b8b8" stroke="${OUT}" stroke-width="1"/><rect x="4" y="10" width="8" height="4.5" fill="#ffffff" stroke="${OUT}" stroke-width="1"/><rect x="12" y="7.5" width="1.5" height="1" fill="#3cb43c"/>`,
  // Binoculars.
  find: `<circle cx="4.5" cy="10.5" r="3.5" fill="#5a6f8f" stroke="${OUT}" stroke-width="1"/><circle cx="11.5" cy="10.5" r="3.5" fill="#5a6f8f" stroke="${OUT}" stroke-width="1"/><rect x="2.5" y="3" width="4" height="5" fill="#3a4a63" stroke="${OUT}" stroke-width="1"/><rect x="9.5" y="3" width="4" height="5" fill="#3a4a63" stroke="${OUT}" stroke-width="1"/><rect x="6.5" y="5" width="3" height="2.5" fill="#3a4a63" stroke="${OUT}" stroke-width="1"/><circle cx="4.5" cy="10.5" r="1.5" fill="#b9d3f0"/><circle cx="11.5" cy="10.5" r="1.5" fill="#b9d3f0"/>`,
  // Yellow question mark.
  help: `<path d="M5 5.5C5 3.3 6.4 2 8.2 2 10.2 2 11.5 3.3 11.5 5 11.5 7.4 8.8 7.6 8.8 10" fill="none" stroke="${OUT}" stroke-width="4" stroke-linecap="square"/><path d="M5 5.5C5 3.3 6.4 2 8.2 2 10.2 2 11.5 3.3 11.5 5 11.5 7.4 8.8 7.6 8.8 10" fill="none" stroke="#f2c80f" stroke-width="2" stroke-linecap="square"/><rect x="7" y="12" width="3.6" height="3" fill="#f2c80f" stroke="${OUT}" stroke-width="1"/>`,
  // Clock with a green check: execute.
  execute: `<circle cx="7" cy="8" r="6" fill="#ffffff" stroke="${OUT}" stroke-width="1.2"/><path d="M7 4V8H10" fill="none" stroke="${OUT}" stroke-width="1.4"/><path d="M9.5 12.5 11.5 14.5 15 10" fill="none" stroke="${OUT}" stroke-width="3"/><path d="M9.5 12.5 11.5 14.5 15 10" fill="none" stroke="#3cb43c" stroke-width="1.6"/>`,
  // Value help (F4): a small list with a selection arrow.
  valuehelp: `<rect x="1.5" y="1.5" width="13" height="13" fill="#ffffff" stroke="${OUT}" stroke-width="1"/><rect x="3.5" y="4" width="6" height="1.5" fill="${OUT}"/><rect x="3.5" y="7.25" width="6" height="1.5" fill="${OUT}"/><rect x="3.5" y="10.5" width="6" height="1.5" fill="#2b4f8a"/><path d="M11 6.5 13.5 9 11 11.5Z" fill="#2b4f8a"/>`,
  // Menu (three bars) for the narrow-screen menu button.
  menu: `<rect x="2" y="3" width="12" height="2" fill="${OUT}"/><rect x="2" y="7" width="12" height="2" fill="${OUT}"/><rect x="2" y="11" width="12" height="2" fill="${OUT}"/>`,
  // Window controls of the title bar (decorative).
  minimise: '<rect x="3" y="11" width="8" height="2" fill="#000000"/>',
  maximise: '<rect x="2.5" y="2.5" width="10" height="9" fill="none" stroke="#000000" stroke-width="1"/><rect x="2.5" y="2.5" width="10" height="2" fill="#000000"/>',
  close: '<path d="M3.5 3.5 11.5 11.5M11.5 3.5 3.5 11.5" stroke="#000000" stroke-width="2"/>',
  // A small screen symbol at the left of the title bar.
  screen: '<rect x="1.5" y="2.5" width="13" height="9" fill="#c0c0c0" stroke="#ffffff" stroke-width="1"/><rect x="3" y="4" width="10" height="6" fill="#008080"/><rect x="5" y="12" width="6" height="2" fill="#c0c0c0"/>',
};

// Traffic lights: a different shape per colour, never colour alone.
const LIGHTS = {
  check: `<circle cx="8" cy="8" r="7" fill="#2e9e2e" stroke="${OUT}" stroke-width="1"/><path d="M4.3 8.3 7 11 11.8 5" fill="none" stroke="#ffffff" stroke-width="2"/>`,
  triangle: `<path d="M8 1.2 15 14.5H1Z" fill="#f2c80f" stroke="${OUT}" stroke-width="1" stroke-linejoin="round"/><rect x="7.1" y="5.5" width="1.8" height="5" fill="${OUT}"/><rect x="7.1" y="11.5" width="1.8" height="1.8" fill="${OUT}"/>`,
  cross: `<rect x="1" y="1" width="14" height="14" rx="1.5" fill="#d42020" stroke="${OUT}" stroke-width="1"/><path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" stroke="#ffffff" stroke-width="2.2"/>`,
};

export const icon = (name) => svg(`icon icon-${name}`, SHAPES[name]);

// shape: check | triangle | cross.
export const trafficLight = (shape) => svg(`traffic-light traffic-light-${shape}`, LIGHTS[shape]);

// Message type symbols of the status bar: E (red cross), W (yellow
// triangle), S (green check).
export const messageIcon = (type) =>
  svg(`msg-icon msg-icon-${type.toLowerCase()}`, LIGHTS[{ E: 'cross', W: 'triangle', S: 'check' }[type]]);
