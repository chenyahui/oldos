const apple =
  '<svg viewBox="0 0 15 16"><path d="M7 4V2h2V1h2v2H9v1zM2 5h4v1h3V5h4v1h1v1h-2v4h2v2h-1v1h-1v1H9v-1H6v1H3v-1H2v-2H1V7h1z"/></svg>';
const sheet = "M4 1H21L28 8V31H4ZM21 1V8H28";
const folderPath = "M1 6H4V4H15L17 6H31V28H1ZM1 9H31";
const face = "M11 12v3m9-3v3m-5-4v6h2m-6 2 2 2h5l2-2";
const art = {
  disk: [
    "M2 2H27L30 5V30H2ZM7 2V13H24V2M6 30V17H26V30M10 20H22M10 23H22M10 26H19",
    "M16 3h5v8h-5zM3 26h2v2H3zM27 26h2v2h-2z",
  ],
  trash: [
    "M6 7H26L24 30H8ZM4 4H28V7H4ZM12 4V2H20V4M10 10L11 27M14 10V27M18 10V27M22 10L21 27M5 8H27",
    "M23 9h2l-2 20h-2z",
  ],
  folder: [folderPath],
  system: [folderPath + "M8 10h15v14H8z" + face],
  write: [
    "M2 1H22V30H2ZM5 5H19M5 8H19M5 11H16M5 14H14M5 17H12M5 20H10M5 26H17M12 23L14 17L27 4L31 8L18 21ZM14 17L18 21M25 6L29 10M16 19L27 8",
    "M12 23l1-4 3 3zM26 5l2-2 4 4-2 2z",
  ],
  paint: [
    "M3 12Q11 3 20 8L14 16Q11 21 19 20L26 13Q34 24 20 29Q6 33 2 23Q0 18 3 12ZM17 16L27 1Q31 0 30 3L19 17L14 19Z",
    "M5 15h4v4H5zM8 11h4v3H8zM7 22h4v3H7zM14 24h4v3h-4zM21 21h4v3h-4zM14 19l3-6 3 3z",
  ],
  text: [sheet + "M8 11H23M8 14H23M8 17H20M8 21H23M8 24H19"],
  drawing: [
    sheet + "M7 12H25V25H7ZM7 22L13 16L17 20L20 17L25 22",
    "M18 13h3v3h-3zM8 23l5-6 2 2-4 5H8z",
  ],
  clip: [
    "M4 4H28V31H4ZM7 7H25V28H7ZM10 3H13V1H19V3H22V8H10ZM10 12H22M10 15H22M10 18H19",
  ],
  finder: ["M3 2H27V30H3ZM6 5H24V23H6Z" + face + "M17 27H24"],
};
function icon(type) {
  const [line, fill = ""] = art[type];
  return `<svg viewBox="0 0 32 32"><path transform="translate(.5 .5)" d="${line}" fill="white" fill-rule="nonzero" stroke="black"/><path d="${fill}"/></svg>`;
}
