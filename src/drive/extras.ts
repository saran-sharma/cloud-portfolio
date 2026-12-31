import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DataTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Points, PointsMaterial, RepeatWrapping, RingGeometry, SRGBColorSpace,
} from "three";

export const canvasTexture = (width: number, height: number, paint: (g: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const g = canvas.getContext("2d"); if (g) paint(g);
  const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8;
  return texture;
};

/** Small waves as a normal map that repeats without a seam. */
export const waves = () => {
  const size = 256; const data = new Uint8Array(size * size * 4);
  const swell = [[1, 2, 1, 0], [3, 1, 0.6, 1.7], [2, 5, 0.45, 4], [7, 3, 0.25, 2.2], [5, 11, 0.17, 0.8], [13, 8, 0.12, 5], [19, 23, 0.06, 1]];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let dx = 0; let dy = 0;
    for (const [fx, fy, height, shift] of swell) {
      const slope = Math.cos(((x * fx + y * fy) / size) * Math.PI * 2 + shift) * height;
      dx += slope * fx; dy += slope * fy;
    }
    const at = (y * size + x) * 4;
    data[at] = 128 + dx * 9; data[at + 1] = 128 + dy * 9; data[at + 2] = 235; data[at + 3] = 255;
  }
  const texture = new DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = RepeatWrapping; texture.generateMipmaps = true; texture.needsUpdate = true;
  return texture;
};

/** A road sign over the lane, printed on both sides. */
export const gantry = (number: string, name: string, accent: string, half: number, steel: MeshStandardMaterial) => {
  const group = new Group(); const add = (geometry: BufferGeometry, material: MeshStandardMaterial | MeshBasicMaterial, x: number, y: number, z: number) => {
    const mesh = new Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; group.add(mesh); return mesh;
  };
  const post = new CylinderGeometry(0.16, 0.2, 7.6, 12); const beam = new CylinderGeometry(0.12, 0.12, half * 2, 10); beam.rotateX(Math.PI / 2);
  add(post, steel, 0, 3.8, -half); add(post, steel, 0, 3.8, half); add(beam, steel, 0, 7.5, 0); add(beam, steel, 0, 6.1, 0);
  const face = canvasTexture(1024, 256, (g) => {
    g.fillStyle = "#0d2036"; g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = "#e9eef5"; g.lineWidth = 8; g.strokeRect(14, 14, 996, 228);
    g.fillStyle = accent; g.fillRect(40, 52, 152, 152);
    g.fillStyle = "#08111f"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 104px Supreme, sans-serif"; g.fillText(number, 116, 134);
    g.fillStyle = "#f4f7fb"; g.textAlign = "left"; let size = 118;
    do { g.font = `700 ${size}px Supreme, sans-serif`; size -= 4; } while (g.measureText(name).width > 760);
    g.fillText(name, 226, 136);
  });
  const board = new MeshBasicMaterial({ map: face, color: "#d8dde6" });
  const plate = new PlaneGeometry(9.6, 2.4);
  for (const side of [-1, 1]) { const mesh = add(plate, board, side * 0.16, 6.9, 0); mesh.rotation.y = (side * Math.PI) / 2; }
  return group;
};

/** The lit bay to stop in. */
export const bay = (accent: string, radius: number) => {
  const group = new Group(); const glow = { color: new Color(accent).multiplyScalar(1.5), transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide };
  const ring = new Mesh(new RingGeometry(radius - 0.35, radius, 64), new MeshBasicMaterial({ ...glow, opacity: 0.85 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05;
  const fade = canvasTexture(4, 128, (g) => { const shade = g.createLinearGradient(0, 0, 0, 128); shade.addColorStop(0, "#000"); shade.addColorStop(1, "#fff"); g.fillStyle = shade; g.fillRect(0, 0, 4, 128); });
  const wall = new Mesh(new CylinderGeometry(radius, radius, 2.4, 64, 1, true), new MeshBasicMaterial({ ...glow, map: fade, opacity: 0.32 })); wall.position.y = 1.2;
  group.add(ring, wall);
  return { group, pulse: (seconds: number) => { wall.material.opacity = 0.2 + 0.08 * Math.sin(seconds * 2.4); wall.scale.y = 1 + 0.12 * Math.sin(seconds * 2.4); } };
};

const SPARKS = 90;
const COLOURS = ["#ffd27a", "#ff6f91", "#7ad7ff", "#fff3d0", "#9dffcf"];
/** Fireworks over the sea and the skyline. */
export const fireworks = (shells: number) => {
  const total = shells * SPARKS; const position = new Float32Array(total * 3).fill(-999); const colour = new Float32Array(total * 3); const speed = new Float32Array(total * 3);
  const born = new Float32Array(shells).fill(-99); const base = Array.from({ length: shells }, () => new Color());
  const spark = canvasTexture(32, 32, (g) => { const shade = g.createRadialGradient(16, 16, 0, 16, 16, 16); shade.addColorStop(0, "#fff"); shade.addColorStop(0.3, "#bbb"); shade.addColorStop(1, "#000"); g.fillStyle = shade; g.fillRect(0, 0, 32, 32); });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3)); geometry.setAttribute("color", new BufferAttribute(colour, 3));
  const material = new PointsMaterial({ map: spark, size: 2, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false });
  const points = new Points(geometry, material); points.frustumCulled = false;
  let next = 0; let shell = 0;
  return {
    points, dispose: () => { geometry.dispose(); material.dispose(); spark.dispose(); },
    update: (seconds: number, dt: number, at: { x: number; z: number; heading: number }) => {
      if (seconds > next) {
        next = seconds + 0.35 + Math.random() * 0.9;
        const angle = at.heading + (Math.random() - 0.5) * 1.5; const far = 150 + Math.random() * 90;
        const [x, y, z] = [at.x + Math.sin(angle) * far, 75 + Math.random() * 45, at.z + Math.cos(angle) * far]; const power = 17 + Math.random() * 13;
        born[shell] = seconds; base[shell].set(COLOURS[Math.floor(Math.random() * COLOURS.length)]).multiplyScalar(1.5);
        for (let i = 0; i < SPARKS; i++) {
          const up = 1 - (2 * (i + 0.5)) / SPARKS; const flat = Math.sqrt(1 - up * up); const round = i * 2.39996; const push = power * (0.85 + Math.random() * 0.2); const k = (shell * SPARKS + i) * 3;
          position.set([x, y, z], k); speed.set([Math.cos(round) * flat * push, up * push, Math.sin(round) * flat * push], k);
        }
        shell = (shell + 1) % shells;
      }
      const drag = Math.exp(-0.9 * dt);
      for (let s = 0; s < shells; s++) {
        const life = Math.max(0, 1 - (seconds - born[s]) / 2.6);
        for (let i = 0; i < SPARKS; i++) {
          const k = (s * SPARKS + i) * 3;
          for (let a = 0; a < 3; a++) { speed[k + a] *= drag; position[k + a] += speed[k + a] * dt; colour[k + a] = base[s].toArray()[a] * life * life; }
          speed[k + 1] -= 6 * dt;
        }
      }
      geometry.attributes.position.needsUpdate = true; geometry.attributes.color.needsUpdate = true;
    },
  };
};

/** A tree one metre high: a forked trunk and a crown of small leaves. The leaves are shaded as if the crown were round. */
export const tree = (leaves: number, seed: number) => {
  let state = seed; const random = () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
  const wood: number[] = []; const woodNormal: number[] = []; const position: number[] = []; const normal: number[] = []; const colour: number[] = [];
  const limb = (a: number[], b: number[], ra: number, rb: number) => {
    for (let i = 0; i < 7; i++) {
      const [s, t] = [i, i + 1].map((k) => (k / 7) * Math.PI * 2); const at = (o: number[], r: number, k: number) => [o[0] + Math.cos(k) * r, o[1], o[2] + Math.sin(k) * r];
      for (const [corner, k] of [[at(a, ra, s), s], [at(b, rb, s), s], [at(b, rb, t), t], [at(a, ra, s), s], [at(b, rb, t), t], [at(a, ra, t), t]] as const) { wood.push(...corner); woodNormal.push(Math.cos(k), 0, Math.sin(k)); }
    }
  };
  limb([0, 0, 0], [0.01, 0.38, 0], 0.03, 0.021);
  const clumps = Array.from({ length: 11 }, (_, i) => { const turn = i * 2.4; const out = i ? 0.1 + random() * 0.13 : 0; return { x: Math.cos(turn) * out, y: 0.5 + (i / 11) * 0.34 + random() * 0.06, z: Math.sin(turn) * out, r: 0.13 + random() * 0.05 }; });
  clumps.forEach(({ x, y, z }) => limb([0.01, 0.3 + random() * 0.1, 0], [x, y, z], 0.013, 0.004));
  const shades = ["#50682f", "#61783a", "#3f5729", "#74843d"].map((shade) => new Color(shade));
  for (let i = 0; i < leaves; i++) {
    const { x, y, z, r } = clumps[i % clumps.length]; const up = random() * 2 - 1; const round = random() * Math.PI * 2; const flat = Math.sqrt(1 - up * up); const far = r * (0.62 + random() * 0.45);
    const out = [Math.cos(round) * flat, up, Math.sin(round) * flat]; const c = [x + out[0] * far, y + out[1] * far * 0.85, z + out[2] * far];
    const size = (0.017 + random() * 0.016) * Math.sqrt(1000 / Math.max(1000, leaves)); const lean = [random() - 0.5, random() - 0.5, random() - 0.5]; const u = [out[2] + lean[0], lean[1], -out[0] + lean[2]]; const v = [out[1] * u[2] - out[2] * u[1] + lean[2], out[2] * u[0] - out[0] * u[2] + lean[0], out[0] * u[1] - out[1] * u[0] + lean[1]];
    const ul = Math.hypot(...u) || 1; const vl = Math.hypot(...v) || 1; const point = (a: number, b: number) => c.map((base, k) => base + (u[k] / ul) * a * size + (v[k] / vl) * b * size * 1.7);
    const n = [c[0] * 2.2 + out[0] * 0.5, (c[1] - 0.55) * 2 + out[1] * 0.5 + 0.25, c[2] * 2.2 + out[2] * 0.5]; const nl = Math.hypot(...n) || 1; const shade = shades[Math.floor(random() * 4)]; const deep = 0.55 + 0.45 * Math.min(1, Math.max(0, (c[1] - 0.4) / 0.45));
    // A pointed leaf spray: two triangles that share their long edge.
    for (const corner of [point(0, -1), point(1, 0), point(0, 1), point(0, -1), point(0, 1), point(-1, 0)]) { position.push(...corner); normal.push(n[0] / nl, n[1] / nl, n[2] / nl); colour.push(shade.r * deep, shade.g * deep, shade.b * deep); }
  }
  const make = (points: number[], normals: number[], colours?: number[]) => {
    const geometry = new BufferGeometry(); geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3)); geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
    if (colours) geometry.setAttribute("color", new BufferAttribute(new Float32Array(colours), 3)); return geometry;
  };
  const leaf = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.75, emissive: "#1a2410", emissiveIntensity: 0.5 });
  // Both sides of a leaf take the light of the crown, or half of them would be black.
  leaf.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);"); };
  return [{ geometry: make(wood, woodNormal), material: new MeshStandardMaterial({ color: "#4a3a2d", roughness: 0.95 }) }, { geometry: make(position, normal, colour), material: leaf }];
};
