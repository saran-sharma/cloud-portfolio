import {
  BoxGeometry, BufferGeometry, CanvasTexture, ExtrudeGeometry, Group, Mesh, MeshLambertMaterial, Path, Shape, ShapePath,
  SRGBColorSpace, type ColorRepresentation, type Object3D,
} from "three";
import { letters } from "./letters";

export const FONT = "'Cabinet Grotesk', 'DM Sans', sans-serif";

export const colours = {
  ink: "#141b33", cream: "#f6efe0", blue: "#1f4fc4", red: "#e0452b", yellow: "#f4b73b", green: "#2f8f78", sky: "#8dbbe4",
  bronze: "#a9592b", silver: "#aab4c4", gold: "#f0a81c",
} as const;

const materials = new Map<string, MeshLambertMaterial>();
export const paper = (colour: ColorRepresentation) => {
  const key = String(colour);
  let material = materials.get(key);
  if (!material) materials.set(key, (material = new MeshLambertMaterial({ color: colour, toneMapped: false })));
  return material;
};

const withShadow = <T extends Mesh>(mesh: T) => { mesh.castShadow = true; mesh.receiveShadow = true; return mesh; };

export const box = (width: number, height: number, depth: number, colour: ColorRepresentation) =>
  withShadow(new Mesh(new BoxGeometry(width, height, depth), paper(colour)));

export const polygon = (points: [number, number][]) => {
  const shape = new Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
};

export const cutHoles = (shape: Shape, holes: [number, number, number, number][]) => {
  for (const [x, y, w, h] of holes) {
    const hole = new Path();
    hole.moveTo(x, y); hole.lineTo(x, y + h); hole.lineTo(x + w, y + h); hole.lineTo(x + w, y); hole.closePath();
    shape.holes.push(hole);
  }
  return shape;
};

export const letterShapes = (letter: string, height: number) => {
  const path = new ShapePath();
  const tokens = letters[letter].path.split(" ");
  const next = () => Number(tokens.shift()) * height;
  while (tokens.length) {
    const command = tokens.shift();
    if (command === "M") path.moveTo(next(), next());
    else if (command === "L") path.lineTo(next(), next());
    else if (command === "Q") path.quadraticCurveTo(next(), next(), next(), next());
    else if (command === "C") path.bezierCurveTo(next(), next(), next(), next(), next(), next());
  }
  return path.toShapes();
};

/** Quick rise with a small overshoot, like stiff card snapping upright. */
const spring = (t: number) => { const u = t - 1; return t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.1 * u * u * u + 1.1 * u * u; };

/**
 * A cut-out hinged along its bottom edge. Folded, it lies flat on the page behind the hinge; standing, it is upright.
 * `delay` and `length` are fractions of the scene's own 0 to 1 progress, so pieces rise one after another.
 */
export class Popup {
  readonly pivot = new Group();
  constructor(parent: Object3D, private delay: number, private length: number, x: number, y: number, z: number) {
    this.pivot.position.set(x, y, z);
    parent.add(this.pivot);
  }
  add(shape: Shape | Shape[], colour: ColorRepresentation, thickness = 0.05, z = 0) {
    const geometry: BufferGeometry = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 24 });
    const mesh = withShadow(new Mesh(geometry, paper(colour)));
    mesh.position.z = z;
    this.pivot.add(mesh);
    return this;
  }
  update(progress: number) {
    const t = spring(Math.min(1, Math.max(0, (progress - this.delay) / this.length)));
    this.pivot.rotation.x = -(Math.PI / 2) * (1 - t);
    this.pivot.scale.z = 0.08 + 0.92 * Math.min(1, t);
    this.pivot.visible = progress > 0;
  }
}

export const print = (width: number, height: number, draw: (context: CanvasRenderingContext2D) => void, background: string = colours.cream) => {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = background; context.fillRect(0, 0, width, height);
    context.textBaseline = "alphabetic";
    draw(context);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};
