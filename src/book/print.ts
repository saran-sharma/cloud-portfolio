import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { portfolio } from "@/data/portfolio";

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

/** Warm paper that darkens where it curves into the spine. Phones get smaller pages, which saves most of the memory. */
const page = (side: "left" | "right", draw: (g: Context) => void, scale = window.innerWidth <= 760 ? 0.6 : 1) => canvas(W * scale, H * scale, (g) => {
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
  type(g, 46, "italic 400"); g.fillText("nine case studies, nine pop-up scenes", x, 1390);
});

/** One spread for each case study, in the order of SCENES. The buildings cover the upper two thirds of both pages. */
export const SPREADS = [
  { slug: "metrics-platform", chapter: "Chapter one", title: ["The Metrics", "Platform"], figure: "3,499", caption: "pairs reconciled" },
  { slug: "dataset-onboarding", chapter: "Chapter two", title: ["Onboarding", "& Backfills"], figure: "Billions", caption: "of rows backfilled" },
  { slug: "pim-access-review", chapter: "Chapter three", title: ["PIM & Access", "Review"], figure: "ISO 27001", caption: "audit evidence automated" },
  { slug: "operational-health-cost", chapter: "Chapter four", title: ["Operational", "Health & Cost"], figure: "Monthly", caption: "cost reports, automated" },
  { slug: "incident-intelligence", chapter: "Chapter five", title: ["AI Incident", "Intelligence"], figure: "KQL + GPT", caption: "an engineer validates" },
  { slug: "storage-modernization", chapter: "Chapter six", title: ["Azure Storage", "Modernization"], figure: "Gen1 to Gen2", caption: "assessed and planned" },
  { slug: "azure-data-platform", chapter: "Chapter seven", title: ["Azure Data", "Platform"], figure: "End to end", caption: "from sources to reports" },
  { slug: "copilot-mcp-integration", chapter: "Chapter eight", title: ["Copilot Studio", "+ MCP"], figure: "Entra ID", caption: "secures the MCP server" },
  { slug: "gymflow-ai", chapter: "Chapter nine", title: ["GymFlow", "AI"], figure: "App + API", caption: "now in pilot validation" },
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

/** Every case study in reading order, with its page number. */
export const CONTENTS = SPREADS.map(({ slug }, i) => ({ slug, page: FIRST_PAGE + i * 2 }));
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
