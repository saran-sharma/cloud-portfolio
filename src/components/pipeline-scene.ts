/** Drawing for the hero pipeline. Each frame depends only on the clock, so one frame can also stand alone as a still. */
const LANES = 7; // the metrics layer has seven domains
const SPEED = 34; // CSS pixels per second

const COLORS = { raw: "#6f86b5", bronze: "#c98a56", silver: "#c6cfdd", failed: "#ec7f72", line: "#2b3f69" };
const GOLD = ["#f2be4a", "#d9a438", "#f8d27c", "#b98a2e"];

/** Five rows of three for each digit, written in the Gold rows around New Year. */
const DIGITS = ["75557", "26227", "71747", "71717", "55711", "74717", "74757", "71111", "75757", "75717"];
const BRIGHT = "#fff6dc";
const DIM = "#8a6722";

/** From 31 December to 7 January, the year to celebrate. Otherwise undefined. */
export const newYear = (date: Date): string | undefined => {
  const [month, day] = [date.getMonth(), date.getDate()];
  if (month === 11 && day === 31) return String(date.getFullYear() + 1);
  return month === 0 && day <= 7 ? String(date.getFullYear()) : undefined;
};

/** Whether a Gold cell belongs to the year, which repeats along the lanes. */
const inYear = (year: string, id: number, lane: number) => {
  const width = year.length * 4 + 4;
  const column = ((id % width) + width) % width;
  const digit = year[Math.floor(column / 4)];
  if (!digit || column % 4 === 3 || lane < 1 || lane > 5) return false;
  return Boolean(Number(DIGITS[Number(digit)][lane - 1]) & (4 >> (column % 4)));
};

/** A repeatable value from 0 to 1 for a row, so rows keep their place and shade between frames. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const smooth = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

export type PipelineSize = { width: number; height: number; /** Where the Bronze, Silver and Gold stages start. */ gates: [number, number, number] };

export const drawPipeline = (context: CanvasRenderingContext2D, { width, height, gates }: PipelineSize, seconds: number, year?: string) => {
  const [bronze, silver, gold] = gates;
  const pitch = Math.max(12, Math.min(26, height / 11));
  const middle = height * 0.42;
  const travelled = (seconds * SPEED) / pitch;
  const square = (x: number, y: number, size: number, color: string, alpha = 1) => {
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x - size / 2, y - size / 2, size, size, size * 0.18);
    context.fill();
  };

  context.clearRect(0, 0, width, height);

  // Gates
  [COLORS.bronze, COLORS.silver, GOLD[0]].forEach((color, index) => {
    context.globalAlpha = 1;
    context.fillStyle = COLORS.line;
    context.fillRect(gates[index], 0, 1, height);
    context.fillStyle = color;
    context.fillRect(gates[index] - 1, middle - pitch * 3.5, 3, pitch * 7);
  });

  // Rows: scattered when raw, in lanes once validated, a solid block in Gold
  const settle = (silver - bronze) * 0.55;
  for (let column = -4; column < width / pitch + 4; column++) {
    const id = column - Math.floor(travelled);
    for (let lane = 0; lane < LANES; lane++) {
      const seed = id * LANES + lane;
      const base = (column + (travelled % 1)) * pitch;
      const loose = 1 - smooth((base - (silver - settle)) / settle);
      const x = base + (noise(seed) - 0.5) * pitch * 5 * loose;
      const lined = middle + (lane - (LANES - 1) / 2) * pitch;
      const stray = height * (0.04 + 0.8 * noise(seed + 0.37));
      const y = lined + (stray - lined) * loose;
      if (x < bronze) square(x, y, pitch * 0.26, COLORS.raw, 0.85);
      else if (x < silver) square(x, y, pitch * 0.34, COLORS.bronze);
      else if (x < gold) square(x, y, pitch * 0.42, COLORS.silver);
      else {
        const plain = GOLD[Math.floor(noise(seed + 0.71) * GOLD.length)];
        square(x, y, pitch * (0.42 + 0.42 * smooth((x - gold) / (pitch * 1.5))), year ? (inYear(year, id, lane) ? BRIGHT : DIM) : plain);
      }
    }
  }

  // Rows that fail validation drop out at the Silver gate
  const floor = height - pitch * 0.6;
  for (let index = 0; index < 5; index++) {
    const progress = (seconds / 4 + index / 5) % 1;
    const fall = smooth(progress / 0.7);
    const start = middle + (index - 2) * pitch;
    square(silver + pitch * (0.4 + fall * (1 + index * 0.75)), start + (floor - start) * fall * fall, pitch * 0.42, COLORS.failed, Math.min(1, progress * 8) * (1 - smooth((progress - 0.85) / 0.15)));
  }
  context.globalAlpha = 1;
};
