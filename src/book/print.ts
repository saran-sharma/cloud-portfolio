import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { portfolio } from "@/data/portfolio";
import { PLATES } from "./timeline";

/** Everything printed in or on the book, drawn once on canvases. */
export const SERIF = "'Newsreader', Georgia, serif";
const PAPER = "#f4eee0"; const INK = "#2b2320"; const RUST = "#8a3b20";
/** Pixels of a page: 250 to one unit of the model. */
const W = 1100; const H = 1650;

type Context = CanvasRenderingContext2D;
const canvas = (width: number, height: number, draw: (g: Context) => void) => {
  const element = document.createElement("canvas");
  element.width = width; element.height = height;
  const g = element.getContext("2d");
  if (g) draw(g);
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8;
  return texture;
};
const type = (g: Context, size: number, style = "400") => { g.font = `${style} ${size}px ${SERIF}`; };
const fit = (g: Context, text: string, size: number, room: number, style = "400") => {
  type(g, size, style);
  const width = g.measureText(text).width;
  if (width > room) type(g, Math.floor((size * room) / width), style);
};

/** Warm paper that darkens where it curves into the spine. Phones get smaller pages, which saves half of the memory. */
const page = (side: "left" | "right", draw: (g: Context) => void, scale = window.innerWidth <= 760 ? 0.75 : 1) => canvas(W * scale, H * scale, (g) => {
  g.scale(scale, scale);
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  g.textBaseline = "alphabetic"; g.fillStyle = INK;
  draw(g);
  const spine = side === "left" ? W : 0; const away = side === "left" ? -1 : 1;
  const shade = g.createLinearGradient(spine, 0, spine + away * 190, 0);
  shade.addColorStop(0, "rgba(58,32,14,.62)"); shade.addColorStop(0.25, "rgba(70,42,20,.26)"); shade.addColorStop(1, "rgba(70,42,20,0)");
  g.fillStyle = shade; g.fillRect(0, 0, W, H);
});

/** The emblem of the book: a skyline over a viaduct, 640 wide and 520 high, drawn from its top left corner. */
const emblem = (g: Context, x: number, y: number, scale: number, colour: string) => {
  g.save(); g.translate(x, y); g.scale(scale, scale);
  g.strokeStyle = colour; g.fillStyle = colour; g.lineWidth = 7;
  [[30, 78, 130], [120, 72, 230], [206, 76, 170], [294, 84, 310], [390, 70, 200], [472, 78, 260], [560, 72, 146]].forEach(([left, width, height]) => {
    g.strokeRect(left, 330 - height, width, height);
    for (let row = 330 - height + 22; row < 310; row += 32) for (const at of [0.22, 0.6]) g.fillRect(left + width * at, row, width * 0.17, 15);
  });
  g.fillRect(0, 330, 662, 10); g.fillRect(0, 350, 662, 4); g.fillRect(0, 512, 662, 7);
  for (let i = 0; i < 3; i++) {
    const middle = 116 + i * 215;
    g.beginPath(); g.moveTo(middle - 82, 512); g.lineTo(middle - 82, 462); g.arc(middle, 462, 82, Math.PI, 0); g.lineTo(middle + 82, 512); g.stroke();
  }
  g.restore();
};

const spaced = (g: Context, text: string, x: number, y: number, gap: number) => {
  const widths = [...text].map((letter) => g.measureText(letter).width + gap);
  let at = x - (widths.reduce((sum, width) => sum + width, 0) - gap) / 2;
  [...text].forEach((letter, i) => { g.fillText(letter, at + widths[i] / 2, y); at += widths[i]; });
};

/** Size of the printed part of the front cover, in model units. */
export const COVER = { width: 4.05, depth: 6.72 };
/** Gold on the front cover. Only its opacity is used; the metal comes from the material. */
export const coverPrint = () => canvas(1024, 1700, (g) => {
  g.clearRect(0, 0, 1024, 1700); g.strokeStyle = g.fillStyle = "#fff"; g.textAlign = "center";
  g.lineWidth = 11; g.strokeRect(62, 72, 900, 1556); g.lineWidth = 4; g.strokeRect(88, 98, 848, 1504);
  type(g, 218, "500"); g.fillText(portfolio.profile.name, 512, 400);
  type(g, 92, "italic 400"); g.fillText("Selected Work", 512, 530);
  g.fillRect(432, 590, 160, 6);
  emblem(g, 512 - 331 * 1.12, 770, 1.12, "#fff");
  type(g, 44, "500"); spaced(g, "DATA PLATFORMS", 512, 1510, 12);
});
export const spinePrint = () => canvas(1024, 160, (g) => {
  g.clearRect(0, 0, 1024, 160); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  type(g, 118, "500"); g.fillText(portfolio.profile.name, 512, 84);
  for (const x of [60, 76, 944, 960]) g.fillRect(x, 0, 6, 160);
});

/** Hundreds of sheets seen from the side. */
export const edgePrint = () => {
  const texture = canvas(256, 256, (g) => {
    g.fillStyle = "#d8c9a8"; g.fillRect(0, 0, 256, 256);
    // A fixed sequence, so the book looks the same on every visit.
    let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < 256; y += 2) {
      const tone = random();
      g.fillStyle = tone < 0.42 ? `rgba(92,62,32,${0.16 + tone * 0.6})` : `rgba(255,248,228,${(tone - 0.42) * 0.7})`;
      g.fillRect(0, y, 256, 1 + Math.round(random()));
    }
  });
  texture.wrapS = RepeatWrapping; return texture;
};
export const bandPrint = () => {
  const texture = canvas(8, 8, (g) => { g.fillStyle = "#efe3c8"; g.fillRect(0, 0, 8, 8); g.fillStyle = "#a31521"; g.fillRect(0, 0, 4, 8); });
  texture.wrapS = RepeatWrapping; return texture;
};

export const blankPage = (side: "left" | "right") => page(side, () => undefined, 0.25);
export const titlePage = () => page("right", (g) => {
  g.textAlign = "center"; const x = 565;
  type(g, 176); g.fillText(portfolio.profile.name, x, 560);
  g.fillStyle = RUST; type(g, 80, "italic 400"); g.fillText("Selected Work", x, 690);
  g.fillRect(x - 70, 760, 140, 4); g.fillStyle = INK;
  fit(g, portfolio.profile.role, 62, 800); g.fillText(portfolio.profile.role, x, 880);
  type(g, 46, "italic 400"); g.fillText("nine case studies, three pop-up scenes", x, 1390);
});

/** One spread for each case study, in the order of SCENES. The buildings cover the upper two thirds of both pages. */
export const SPREADS = [
  { slug: "metrics-platform", chapter: "Chapter one", title: ["The Metrics", "Platform"], figure: "3,499", caption: "pairs reconciled" },
  { slug: "dataset-onboarding", chapter: "Chapter two", title: ["Onboarding", "& Backfills"], figure: "Billions", caption: "of rows backfilled" },
  { slug: "pim-access-review", chapter: "Chapter three", title: ["PIM & Access", "Review"], figure: "ISO 27001", caption: "audit evidence automated" },
] as const;
const FIRST_PAGE = 12;
const folio = (g: Context, x: number, number: number) => { type(g, 38); g.textAlign = "center"; g.fillText(String(number), x, 1605); };
const findProject = (slug: string) => portfolio.projects.find((project) => project.slug === slug)!;
/** Sets text in lines and returns the height below the last one. */
const paragraph = (g: Context, text: string, x: number, y: number, room: number, leading: number) => {
  let line = "";
  for (const word of text.split(" ")) {
    const longer = line ? `${line} ${word}` : word;
    if (g.measureText(longer).width > room) { g.fillText(line, x, y); line = word; y += leading; } else line = longer;
  }
  g.fillText(line, x, y);
  return y + leading;
};

export const chapterPage = (index: number) => page("left", (g) => {
  const { chapter, title } = SPREADS[index];
  g.fillStyle = RUST; type(g, 58, "italic 400"); g.fillText(chapter, 96, 1215);
  g.fillStyle = INK; type(g, 148);
  const widest = Math.max(...title.map((text) => g.measureText(text).width));
  if (widest > 850) type(g, Math.floor((148 * 850) / widest));
  title.forEach((text, i) => g.fillText(text, 92, 1360 + i * 148));
  folio(g, 110, FIRST_PAGE + index * 2);
});
export const factPage = (index: number) => page("right", (g) => {
  const { slug, figure, caption } = SPREADS[index]; const left = 385; const room = 615;
  fit(g, figure, 168, room); g.fillText(figure, left, 1290);
  g.fillStyle = RUST; fit(g, caption, 70, room, "italic 400"); g.fillText(caption, left + 4, 1375); g.fillStyle = INK;
  // The case study's own words, set in small type like the text of a book.
  type(g, 33); paragraph(g, findProject(slug).myPart, left + 4, 1445, room, 44);
  folio(g, W - 110, FIRST_PAGE + index * 2 + 1);
});

/* Printed chapters */

const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
/** Every case study in reading order, with its page number. */
export const CONTENTS = [
  ...SPREADS.map(({ slug }, i) => ({ slug: slug as string, page: FIRST_PAGE + i * 2 })),
  ...PLATES.flat().map((slug, i) => ({ slug: slug as string, page: FIRST_PAGE + SPREADS.length * 2 + i })),
];
export const contentsPage = () => page("left", (g) => {
  emblem(g, 500 - 331 * 0.5, 150, 0.5, "#54423a");
  g.textAlign = "center"; type(g, 104); g.fillText("Contents", 500, 560);
  CONTENTS.forEach(({ slug, page: number }, i) => {
    const y = 690 + i * 92; const { title } = findProject(slug);
    g.textAlign = "right"; g.fillStyle = INK; type(g, 46); g.fillText(String(number), 905, y);
    g.textAlign = "left"; g.fillStyle = RUST; type(g, 46, "italic 400"); g.fillText(String(i + 1), 95, y);
    g.fillStyle = INK; fit(g, title, 46, 670); g.fillText(title, 150, y);
    // Dots lead the eye to the page number.
    for (let x = 160 + g.measureText(title).width + 14; x < 835; x += 18) g.fillRect(x, y - 4, 4, 4);
  });
});

type Drawing = (g: Context) => void;
const path = (g: Context, points: number[][], close = false) => {
  g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath(); g.stroke();
};
const ring = (g: Context, x: number, y: number, radius: number, from = 0, to = Math.PI * 2) => { g.beginPath(); g.arc(x, y, radius, from, to); g.stroke(); };
const drum = (g: Context, x: number, y: number, width: number, height: number, bands: number) => {
  const r = width / 2; const curve = (at: number, to: number) => { g.beginPath(); g.ellipse(x + r, at, r, r * 0.3, 0, 0, to); g.stroke(); };
  curve(y, Math.PI * 2); path(g, [[x, y], [x, y + height]]); path(g, [[x + width, y], [x + width, y + height]]);
  for (let i = 1; i <= bands; i++) curve(y + (height * i) / bands, Math.PI);
};
const arrow = (g: Context, x: number, y: number, length: number) => { path(g, [[x, y], [x + length, y]]); path(g, [[x + length - 24, y - 20], [x + length, y], [x + length - 24, y + 20]]); };
const roundBox = (g: Context, x: number, y: number, width: number, height: number, radius: number) => { g.beginPath(); g.roundRect(x, y, width, height, radius); g.stroke(); };

/** Line drawings in the style of the cover, each on a field of 800 by 460. */
const DRAWINGS: Record<(typeof PLATES)[number][number], Drawing> = {
  // A dial, the monthly columns and a steady pulse.
  "operational-health-cost": (g) => {
    ring(g, 190, 240, 170, Math.PI, 0); path(g, [[0, 240], [380, 240]]);
    for (let i = 1; i < 8; i++) { const a = Math.PI + (Math.PI * i) / 8; path(g, [[190 + Math.cos(a) * 138, 240 + Math.sin(a) * 138], [190 + Math.cos(a) * 160, 240 + Math.sin(a) * 160]]); }
    path(g, [[190, 236], [270, 130]]); ring(g, 190, 236, 12);
    [150, 110, 128, 84, 66].forEach((height, i) => { g.strokeRect(450 + i * 72, 240 - height, 44, height); for (let y = 240 - height + 16; y < 236; y += 16) path(g, [[450 + i * 72, y], [494 + i * 72, y]]); });
    path(g, [[0, 380], [230, 380], [262, 330], [300, 440], [336, 350], [362, 380], [800, 380]]);
  },
  // A magnifying glass over a log, with one spike in view.
  "incident-intelligence": (g) => {
    for (let i = 0; i < 9; i++) path(g, [[40, 40 + i * 46], [i % 3 === 1 ? 560 : 700, 40 + i * 46]]);
    g.fillStyle = PAPER; g.beginPath(); g.arc(420, 210, 158, 0, Math.PI * 2); g.fill(); g.fillStyle = INK;
    ring(g, 420, 210, 158); ring(g, 420, 210, 138);
    path(g, [[290, 250], [360, 250], [388, 226], [418, 110], [448, 300], [472, 250], [550, 250]]); ring(g, 418, 110, 13);
    path(g, [[525, 332], [655, 448], [682, 420], [548, 304]], true);
  },
  // One old drum, and the layered storage it moves to.
  "storage-modernization": (g) => {
    drum(g, 40, 110, 200, 270, 2); arrow(g, 290, 250, 130);
    drum(g, 480, 60, 140, 130, 3); drum(g, 650, 60, 140, 130, 3); drum(g, 480, 270, 140, 130, 3); drum(g, 650, 270, 140, 130, 3);
  },
  // Sources flow into the lake, through processing, into a report.
  "azure-data-platform": (g) => {
    [60, 190, 320].forEach((y) => { g.strokeRect(0, y, 100, 76); path(g, [[0, y + 24], [100, y + 24]]); path(g, [[100, y + 38], [160, y + 38], [160, 228], [196, 228]]); });
    ring(g, 300, 228, 100);
    for (let i = 0; i < 4; i++) { g.beginPath(); for (let x = -80; x <= 80; x += 4) g.lineTo(300 + x, 208 + i * 24 + Math.sin(x / 13) * 6); g.stroke(); }
    arrow(g, 402, 228, 62);
    for (let i = 0; i < 8; i++) { const a = (Math.PI * i) / 4; path(g, [[540 + Math.cos(a) * 58, 228 + Math.sin(a) * 58], [540 + Math.cos(a) * 80, 228 + Math.sin(a) * 80]]); }
    ring(g, 540, 228, 58); ring(g, 540, 228, 22); arrow(g, 622, 228, 40);
    g.strokeRect(676, 130, 124, 196); [60, 110, 84].forEach((height, i) => g.strokeRect(694 + i * 32, 306 - height, 22, height));
  },
  // A conversation, a guarded doorway and the services behind it.
  "copilot-mcp-integration": (g) => {
    roundBox(g, 0, 90, 230, 160, 26); path(g, [[50, 250], [50, 300], [104, 250]]); [68, 116, 164].forEach((x) => ring(g, x, 170, 9));
    path(g, [[230, 170], [310, 170]]);
    roundBox(g, 312, 80, 180, 180, 14); ring(g, 402, 150, 26); path(g, [[402, 176], [402, 226]]); path(g, [[402, 206], [424, 206]]); path(g, [[402, 224], [418, 224]]);
    [40, 170, 300].forEach((y) => { roundBox(g, 600, y, 200, 90, 8); ring(g, 634, y + 45, 9); path(g, [[664, y + 45], [770, y + 45]]); path(g, [[492, 170], [546, 170], [546, y + 45], [600, y + 45]]); });
  },
  // A phone with a training plan, and a dumbbell.
  "gymflow-ai": (g) => {
    roundBox(g, 60, 0, 230, 440, 30); path(g, [[140, 30], [210, 30]]);
    for (let i = 0; i < 4; i++) { roundBox(g, 88, 74 + i * 82, 44, 44, 8); path(g, [[152, 88 + i * 82], [262, 88 + i * 82]]); path(g, [[152, 108 + i * 82], [226, 108 + i * 82]]); if (i < 2) path(g, [[98, 96 + i * 82], [108, 106 + i * 82], [124, 84 + i * 82]]); }
    [[390, 130], [432, 190], [708, 190], [750, 130]].forEach(([x, height]) => roundBox(g, x, 220 - height / 2, 36, height, 8));
    g.strokeRect(468, 206, 240, 28); path(g, [[370, 220], [390, 220]]); path(g, [[786, 220], [806, 220]]);
  },
};

/** One of the case studies without buildings: a drawing, the title and the project's own summary. */
export const platePage = (index: number) => {
  const slug = PLATES.flat()[index]; const right = index % 2 === 1;
  return page(right ? "right" : "left", (g) => {
    const { title, summary } = findProject(slug); const x = right ? 165 : 95; const room = 840;
    g.save(); g.translate(x + 20, 170); g.strokeStyle = "#54423a"; g.lineWidth = 6; g.lineJoin = g.lineCap = "round"; DRAWINGS[slug](g); g.restore();
    g.fillStyle = RUST; type(g, 60, "italic 400"); g.fillText(`Chapter ${NUMBERS[SPREADS.length + index]}`, x, 780);
    g.fillStyle = INK; type(g, 104); const below = paragraph(g, title, x - 3, 900, room, 112);
    type(g, 51); paragraph(g, summary, x, below + 5, room, 70);
    folio(g, right ? W - 110 : 110, CONTENTS[SPREADS.length + index].page);
  });
};
