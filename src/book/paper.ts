import { BoxGeometry, CanvasTexture, Mesh, MeshLambertMaterial, SRGBColorSpace, type ColorRepresentation } from "three";

export const FONT = "'DM Sans', sans-serif";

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
