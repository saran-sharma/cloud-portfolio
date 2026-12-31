import {
  ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DynamicDrawUsage, Fog, Group, HalfFloatType, HemisphereLight, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Quaternion, RepeatWrapping, RingGeometry, Scene, SRGBColorSpace, Vector2, Vector3,
  WebGLRenderer, WebGLRenderTarget, type BufferGeometry, type Material,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { Game } from "./engine";
import { BOARD, PROBLEMS, TOOLS, pointAt, type ProblemId, type ToolId } from "./levels";
import { isTall, type View } from "./view";

const modelsUrl = new URL("../assets/game/models.glb", import.meta.url).href;
const BELT = 0.94;
/** Height at which each tool's moving part sits, and where its beam starts. */
const HEADS: Record<ToolId, [head: number, beam: number]> = { gate: [0.5, 0.67], merge: [0.5, 0.68], spark: [0.52, 0.98], watermark: [0.52, 0.72], monitor: [0.42, 0.94], cicd: [0.42, 0.8] };
const SPINS: Partial<Record<ToolId, number>> = { spark: 1.6, watermark: 0.9, cicd: 1.2 };
const CLEAN = "#ffd766";
const MOST = 90;
const SPARKS = 220;

const texture = (width: number, height: number, paint: (g: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height; const g = canvas.getContext("2d")!; paint(g);
  const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  return { map, repaint: (again: (g: CanvasRenderingContext2D) => void) => { again(g); map.needsUpdate = true; } };
};
const worldX = (x: number) => x - BOARD.width / 2;
const worldZ = (y: number) => y - BOARD.height / 2;

type Options = { canvas: HTMLCanvasElement; game: Game; rich: boolean; calm: boolean; cancelled: () => boolean };

export const createBoard = async ({ canvas, game, rich, calm, cancelled }: Options): Promise<View | null> => {
  const renderer = new WebGLRenderer({ canvas, antialias: !rich, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new Scene(); scene.background = new Color("#0a0f20"); scene.fog = new Fog("#0a0f20", 24, 46);
  const camera = new PerspectiveCamera(36, 1, 0.5, 80);
  const trash: { dispose: () => void }[] = []; const keep = <T extends { dispose: () => void }>(item: T) => { trash.push(item); return item; };
  const dispose = () => {
    scene.traverse((object) => { if (object instanceof Mesh) { object.geometry.dispose(); if (object instanceof InstancedMesh) object.dispose(); [object.material].flat().forEach((material: Material) => material.dispose()); } });
    trash.forEach((item) => item.dispose()); renderer.dispose();
  };

  try {
    const [file] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(modelsUrl), document.fonts?.load("700 60px Supreme").catch(() => undefined)]);
    if (cancelled()) { dispose(); return null; }
    const room = new RoomEnvironment(); const generator = new PMREMGenerator(renderer); const environment = keep(generator.fromScene(room, 0.03)); generator.dispose(); room.dispose();
    scene.environment = environment.texture; scene.environmentIntensity = 0.55;

    scene.add(new HemisphereLight("#9db4ff", "#1a1430", 0.7));
    const key = new DirectionalLight("#fff1dc", 2.4); key.position.set(-7, 15, 6); key.castShadow = true; key.shadow.mapSize.setScalar(rich ? 2048 : 1024);
    Object.assign(key.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 1, far: 34 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; scene.add(key);
    const [endX, endY] = game.level.path[game.level.path.length - 1]; const [startX, startY] = game.level.path[0];
    const goalLight = new PointLight("#ffc94d", 14, 7); goalLight.position.set(worldX(endX), 1.6, worldZ(endY)); scene.add(goalLight);
    const sourceLight = new PointLight("#38d6ff", 14, 7); sourceLight.position.set(worldX(startX) + 1, 1.6, worldZ(startY)); scene.add(sourceLight);

    // Models. The two coloured materials are copied for every tool and problem.
    const nodes = new Map<string, Object3D>(); file.scene.updateMatrixWorld(true); file.scene.traverse((object) => { if (object.name && !nodes.has(object.name)) nodes.set(object.name, object); });
    const inks = new Map<string, MeshStandardMaterial>();
    const ink = (material: MeshStandardMaterial, colour: string, ghost = false) => {
      if (material.name !== "glow" && material.name !== "tint") { if (material.name === "glass") { material.transparent = true; material.opacity = 0.35; } return material; }
      const name = `${material.name} ${colour} ${ghost}`; const made = inks.get(name); if (made) return made;
      const fresh = keep(material.clone()); fresh.color.set(colour);
      if (material.name === "glow") { fresh.emissive.set(colour); fresh.emissiveIntensity = 1.5; } else { fresh.emissive.set(colour); fresh.emissiveIntensity = 0.12; }
      if (ghost) { fresh.transparent = true; fresh.opacity = 0.3; fresh.depthWrite = false; }
      inks.set(name, fresh); return fresh;
    };
    const parts = (name: string) => { const found: { geometry: BufferGeometry; material: MeshStandardMaterial; matrix: Matrix4 }[] = []; nodes.get(name)!.traverse((object) => { if (object instanceof Mesh) found.push({ geometry: object.geometry, material: object.material as MeshStandardMaterial, matrix: object.matrixWorld.clone() }); }); return found; };
    const model = (name: string, colour: string) => {
      const group = new Group();
      for (const { geometry, material, matrix } of parts(name)) { const mesh = new Mesh(geometry, ink(material, colour)); mesh.applyMatrix4(matrix); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); }
      return group;
    };
    const crowd = (name: string, colour: string, most: number, ghost = false) => {
      const meshes = parts(name).map(({ geometry, material, matrix }) => { const mesh = new InstancedMesh(geometry, ink(material, colour, ghost), most); mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.castShadow = !ghost; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh); return { mesh, matrix }; });
      const whole = new Matrix4(); let count = 0;
      return {
        start: () => { count = 0; },
        add: (place: Matrix4) => { if (count >= most) return; for (const { mesh, matrix } of meshes) mesh.setMatrixAt(count, whole.multiplyMatrices(place, matrix)); count++; },
        end: () => { for (const { mesh } of meshes) { mesh.count = count; mesh.instanceMatrix.needsUpdate = true; } },
      };
    };

    // The room
    const tiles = texture(256, 256, (g) => { g.fillStyle = "#1b2440"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#202b4b"; g.fillRect(3, 3, 250, 250); g.fillStyle = "#1d2745"; for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) g.fillRect(28 + i * 36, 28 + k * 36, 18, 5); });
    tiles.map.wrapS = tiles.map.wrapT = RepeatWrapping; tiles.map.repeat.set(60, 60); keep(tiles.map);
    const floor = new Mesh(new PlaneGeometry(90, 90), new MeshStandardMaterial({ map: tiles.map, color: "#7d86a8", roughness: 0.6, metalness: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.02, 0); floor.receiveShadow = true; scene.add(floor);
    const racks = crowd("rack", "#ffffff", 80); racks.start(); const helper = new Object3D();
    const rack = (x: number, z: number, turn: number) => { helper.position.set(x, 0, z); helper.rotation.set(0, turn, 0); helper.scale.setScalar(1); helper.updateMatrix(); racks.add(helper.matrix); };
    for (let i = 0; i < 24; i++) { if (i % 8 === 7) continue; rack(i - 11.5, -6.6, 0); }
    for (let i = 0; i < 22; i++) { if (i % 7 === 6) continue; rack(-10.9, i - 9, Math.PI / 2); }
    racks.end();

    // The pipeline: a belt with moving arrows between lit rails
    const arrows = texture(128, 128, (g) => { g.fillStyle = "#141b30"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#3f64b4"; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(46, 40); g.lineTo(74, 64); g.lineTo(46, 88); g.stroke(); });
    arrows.map.wrapS = arrows.map.wrapT = RepeatWrapping; keep(arrows.map);
    const beltInk = keep(new MeshStandardMaterial({ map: arrows.map, roughness: 0.55, metalness: 0.2 })); const sideInk = keep(new MeshStandardMaterial({ color: "#2a3558", roughness: 0.35, metalness: 0.7 }));
    const railInk = keep(new MeshStandardMaterial({ color: "#2f6bff", emissive: "#3f7dff", emissiveIntensity: 1.3 }));
    const { path } = game.level;
    path.slice(1).forEach(([bx, by], i) => {
      const [ax, ay] = path[i]; const length = Math.hypot(bx - ax, by - ay); const angle = Math.atan2(by - ay, bx - ax);
      const run = new Group(); run.position.set(worldX((ax + bx) / 2), 0, worldZ((ay + by) / 2)); run.rotation.y = -angle; scene.add(run);
      const inner = length - (i ? BELT / 2 : 0) - (i < path.length - 2 ? BELT / 2 : 0); const shift = ((i ? BELT / 2 : 0) - (i < path.length - 2 ? BELT / 2 : 0)) / 2;
      const body = new Mesh(new BoxGeometry(length + BELT, 0.12, BELT), sideInk); body.position.y = 0.04; body.receiveShadow = true;
      const top = new PlaneGeometry(inner, BELT * 0.86); const uv = top.getAttribute("uv"); for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * inner); 
      const belt = new Mesh(top, beltInk); belt.rotation.x = -Math.PI / 2; belt.position.set(shift, 0.106, 0); belt.receiveShadow = true;
      run.add(body, belt);
      for (const side of [-1, 1]) { const rail = new Mesh(new BoxGeometry(inner, 0.07, 0.035), railInk); rail.position.set(shift, 0.12, side * BELT * 0.48); run.add(rail); }
      if (i < path.length - 2) { const disc = new Mesh(new CylinderGeometry(BELT * 0.46, BELT * 0.46, 0.03, 40), sideInk); disc.position.set(worldX(bx), 0.105, worldZ(by)); disc.receiveShadow = true; scene.add(disc); const ring = new Mesh(new RingGeometry(BELT * 0.4, BELT * 0.44, 40), railInk); ring.rotation.x = -Math.PI / 2; ring.position.set(worldX(bx), 0.124, worldZ(by)); scene.add(ring); }
    });

    // Where rows come from, and the dashboard they must reach
    const facing: Object3D[] = [];
    const sign = (width: number, height: number, map: CanvasTexture, colour: string) => {
      const group = new Group(); const frame = new Mesh(new BoxGeometry(width + 0.14, height + 0.14, 0.12), sideInk); frame.castShadow = true;
      const face = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map, toneMapped: false })); face.position.z = 0.065;
      const strip = new Mesh(new BoxGeometry(width + 0.14, 0.05, 0.14), new MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 1.6 })); strip.position.y = -height / 2 - 0.09;
      const post = new Mesh(new BoxGeometry(0.16, 1.4, 0.12), sideInk); post.position.set(0, -height / 2 - 0.7, -0.06); group.add(frame, face, strip, post); scene.add(group); facing.push(group);
      return group;
    };
    const paintGoal = (g: CanvasRenderingContext2D, trust: number, alarm: boolean) => {
      g.fillStyle = alarm ? "#5a1020" : "#0d1630"; g.fillRect(0, 0, 384, 256); g.fillStyle = "#fff"; g.font = "700 38px Supreme, DM Sans, sans-serif"; g.textAlign = "left"; g.fillText("DASHBOARD", 26, 56);
      g.fillStyle = trust > 60 ? "#ffc94d" : trust > 30 ? "#ff9a3d" : "#ff5a5a"; g.font = "700 82px Supreme, DM Sans, sans-serif"; g.fillText(`${trust}%`, 26, 142);
      g.fillStyle = "#a9b8e0"; g.font = "500 28px Supreme, DM Sans, sans-serif"; g.fillText("trusted", 246, 140);
      for (let i = 0; i < 11; i++) { const height = (26 + ((i * 37) % 42)) * (0.35 + trust / 155); g.fillStyle = i / 11 < trust / 100 ? "#ffc94d" : "#3a4468"; g.fillRect(26 + i * 31, 234 - height, 20, height); }
    };
    const goal = texture(384, 256, (g) => paintGoal(g, game.trust, false)); keep(goal.map); const goalSign = sign(2.1, 1.4, goal.map, "#ffc94d");
    const source = texture(384, 160, (g) => { g.fillStyle = "#0d1630"; g.fillRect(0, 0, 384, 160); g.fillStyle = "#38d6ff"; g.font = "700 56px Supreme, DM Sans, sans-serif"; g.textAlign = "center"; g.fillText("SOURCES", 192, 74); g.fillStyle = "#a9b8e0"; g.font = "500 30px Supreme, DM Sans, sans-serif"; g.fillText("raw rows in", 192, 122); }); keep(source.map); const sourceSign = sign(1.75, 0.73, source.map, "#38d6ff");
    // Signs stand behind the belt as the camera sees it.
    const placeSigns = (tall: boolean) => {
      goalSign.position.set(worldX(tall ? endX - 0.5 : endX - 0.35), 1.3, worldZ(endY) + (tall ? (endY > 4.5 ? -1.85 : 1.85) : -1.3)); sourceSign.position.set(worldX(tall ? 0.2 : 0.55), 1.1, worldZ(startY) + (tall ? (startY > 4.5 ? -1.6 : 1.6) : -1.05));
      facing.forEach((group) => { group.rotation.set(tall ? -0.95 : -0.6, tall ? Math.PI / 2 : 0, 0, "YXZ"); });
    };

    // Places to build
    const pads = crowd("pad", "#ffc94d", game.pads.length); pads.start(); for (const [x, y] of game.pads) { helper.position.set(worldX(x), 0, worldZ(y)); helper.rotation.set(0, 0, 0); helper.scale.setScalar(1.05); helper.updateMatrix(); pads.add(helper.matrix); } pads.end();
    type Standing = { kind: ToolId; tier: number; group: Group; head: Group; rings: Group[]; grow: number; kick: number };
    const standing: (Standing | null)[] = game.pads.map(() => null);
    const raise = (pad: number, kind: ToolId): Standing => {
      const { colour } = TOOLS[kind]; const group = new Group(); const head = new Group(); head.position.y = HEADS[kind][0]; head.add(model(`${kind}_head`, colour)); group.add(model(kind, colour), head);
      const rings = [0, 1].map((i) => { const ring = model("tier", colour); ring.position.y = 0.2 + i * 0.14; ring.visible = false; group.add(ring); return ring; });
      group.position.set(worldX(game.pads[pad][0]), 0.05, worldZ(game.pads[pad][1])); scene.add(group);
      return { kind, tier: 1, group, head, rings, grow: 0, kick: 0 };
    };

    // Rows on the belt
    const kinds = Object.fromEntries((Object.keys(PROBLEMS) as ProblemId[]).map((kind) => [kind, crowd(kind, PROBLEMS[kind].colour, MOST)])) as Record<ProblemId, ReturnType<typeof crowd>>;
    const clean = crowd("clean", CLEAN, MOST); const ghost = crowd("hidden", PROBLEMS.hidden.colour, MOST, true); const crowds = [...Object.values(kinds), clean, ghost];
    const flatInk = () => new MeshBasicMaterial({ toneMapped: false });
    const bar = (colour: string | null) => { const mesh = new InstancedMesh(new PlaneGeometry(1, 1), flatInk(), MOST); if (colour) mesh.material.color.set(colour); mesh.frustumCulled = false; mesh.count = 0; scene.add(mesh); return mesh; };
    const backs = bar("#0a0f20"); const fills = bar(null); fills.renderOrder = 1; const tone = new Color();
    const popped = new Map<number, number>();

    // Beams, sparks and the reach of a tool
    const beamShape = keep(new CylinderGeometry(0.028, 0.028, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5));
    const beams = Array.from({ length: 26 }, () => { const mesh = new Mesh(beamShape, new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false })); mesh.visible = false; scene.add(mesh); return { mesh, life: 0, wide: 1 }; }); let nextBeam = 0;
    const waves = Array.from({ length: 8 }, () => { const mesh = new Mesh(new RingGeometry(0.82, 1, 40), new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false })); mesh.rotation.x = -Math.PI / 2; mesh.visible = false; scene.add(mesh); return { mesh, life: 0, reach: 1 }; }); let nextWave = 0;
    const sparks = new InstancedMesh(new BoxGeometry(0.06, 0.06, 0.06), flatInk(), SPARKS); sparks.frustumCulled = false; scene.add(sparks);
    const bits = Array.from({ length: SPARKS }, (_, i) => { sparks.setColorAt(i, tone.set("#fff")); return { position: new Vector3(), velocity: new Vector3(), life: 0 }; }); let nextBit = 0;
    const burst = (x: number, y: number, z: number, colour: string, count: number) => {
      if (calm) return;
      for (let i = 0; i < count; i++) { const at = nextBit++ % SPARKS; const bit = bits[at]; const turn = Math.random() * Math.PI * 2; const push = 0.6 + Math.random() * 1.7; bit.position.set(x, y, z); bit.velocity.set(Math.cos(turn) * push, 1.4 + Math.random() * 2, Math.sin(turn) * push); bit.life = 0.45 + Math.random() * 0.35; sparks.setColorAt(at, tone.set(colour)); }
      sparks.instanceColor!.needsUpdate = true;
    };
    const reach = new Mesh(new RingGeometry(0.975, 1, 72), new MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); const inside = new Mesh(new CircleGeometry(1, 72), new MeshBasicMaterial({ transparent: true, opacity: 0.1, depthWrite: false }));
    for (const mesh of [reach, inside]) { mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.17; mesh.visible = false; scene.add(mesh); }

    // Camera: as close as it can be with the whole board in view
    let composer: EffectComposer | null = null;
    if (rich) { composer = new EffectComposer(renderer, new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: 4 })); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new Vector2(2, 2), 0.32, 0.5, 0.92)); composer.addPass(new OutputPass()); keep(composer); }
    const rows = [...game.pads, ...path].map(([, y]) => y); const near = Math.min(...rows) - 0.7; const far = Math.max(...rows) + 0.7;
    const spot = new Vector3(); const home = new Vector3(); let shake = 0; let quality = Math.min(window.devicePixelRatio || 1, rich ? 2 : 1.75);
    const resize = () => {
      const width = canvas.clientWidth || 1; const height = canvas.clientHeight || 1; const tall = isTall(width, height);
      renderer.setPixelRatio(quality); renderer.setSize(width, height, false); composer?.setPixelRatio(quality); composer?.setSize(width, height); placeSigns(tall);
      camera.aspect = width / height; camera.updateProjectionMatrix();
      const lean = tall ? 0.42 : 0.72; const corners = [[-0.2, 0, near], [16, 0, near], [-0.2, 0, far], [16, 0, far], [0.5, 1.4, startY - 1.3], [16, 1.8, endY - 1.5]] as const; const target = new Vector3(tall ? 0.2 : 0, 0, tall ? 0 : 0.1);
      for (let distance = 8; distance < 60; distance += 0.4) {
        // Centre the board on the picture as it is seen, not on the floor.
        for (let turn = 0; turn < 4; turn++) {
          const back = Math.sin(lean) * distance; camera.position.set(target.x + (tall ? back : 0), Math.cos(lean) * distance, target.z + (tall ? 0 : back)); camera.up.set(tall ? -1 : 0, tall ? 0 : 1, 0); camera.lookAt(target); camera.updateMatrixWorld();
          const seen = corners.map(([x, h, y]) => spot.set(worldX(x), h, worldZ(y)).project(camera).y); const middle = (Math.max(...seen) + Math.min(...seen)) / 2; if (tall) target.x -= middle * distance * 0.3; else target.z -= middle * distance * 0.3;
        }
        if (corners.every(([x, h, y]) => { spot.set(worldX(x), h, worldZ(y)).project(camera); return Math.abs(spot.x) < 0.97 && Math.abs(spot.y) < 0.95; })) break;
      }
      home.copy(camera.position); scene.fog = new Fog("#0a0f20", home.length() + 3, home.length() + 24);
    };
    resize();

    const place = new Matrix4(); const turnTo = new Quaternion(); const size = new Vector3(); const up = new Vector3(0, 1, 0); let shown = -1; let alarm = 0; let clock = 0; let slow = 0; let frames = 0;
    // The first picture compiles the shaders, so it is drawn before the game is shown.
    const draw: View["draw"] = (state, dt, focus) => {
      clock += dt; const moving = state.phase === "wave" ? 1 : 0.35; if (!calm) arrows.map.offset.x -= dt * moving;

      state.tools.forEach((tool, pad) => {
        let model = standing[pad];
        if (model && (!tool || tool.kind !== model.kind)) { scene.remove(model.group); model = standing[pad] = null; }
        if (!tool) return;
        if (!model) { model = standing[pad] = raise(pad, tool.kind); burst(model.group.position.x, 0.4, model.group.position.z, TOOLS[tool.kind].colour, 14); }
        if (model.tier !== tool.tier) { model.tier = tool.tier; model.grow = 0.4; model.rings.forEach((ring, i) => { ring.visible = i < tool.tier - 1; }); burst(model.group.position.x, 0.8, model.group.position.z, TOOLS[tool.kind].colour, 22); }
        model.grow = Math.min(1, model.grow + dt * 4); model.kick = Math.max(0, model.kick - dt * 6);
        const pop = calm ? 1 : 1 + Math.sin(model.grow * Math.PI) * 0.22; model.group.scale.setScalar((1.12 + (tool.tier - 1) * 0.1) * pop * Math.min(1, 0.3 + model.grow));
        const spin = SPINS[tool.kind];
        if (spin) { if (!calm) model.head.rotation.y += dt * spin * moving * 1.6; }
        else {
          const aim = state.units.find((unit) => unit.id === tool.aim); let wanted = model.head.rotation.y;
          if (aim) { const at = pointAt(state.level.path, aim.travelled); wanted = Math.atan2(at.x - state.pads[pad][0], at.y - state.pads[pad][1]); } else if (!calm) wanted += dt * 0.25;
          const gap = Math.atan2(Math.sin(wanted - model.head.rotation.y), Math.cos(wanted - model.head.rotation.y)); model.head.rotation.y += gap * Math.min(1, dt * 14);
        }
        model.head.position.y = HEADS[tool.kind][0] - model.kick * 0.05;
      });

      for (const event of state.events) {
        if (event.type === "shot") {
          const model = standing[event.pad]; const { colour } = TOOLS[event.kind]; if (!model) continue; model.kick = 1;
          if (event.kind === "watermark" || event.kind === "spark") {
            const wave = waves[nextWave++ % waves.length]; const area = event.kind === "spark"; wave.life = 1; wave.reach = area ? 1.2 : 2; wave.mesh.material.color.set(colour); wave.mesh.visible = true;
            if (area) wave.mesh.position.set(worldX(event.x), 0.25, worldZ(event.y)); else wave.mesh.position.set(model.group.position.x, 0.3, model.group.position.z);
          }
          if (event.kind !== "watermark") {
            const beam = beams[nextBeam++ % beams.length]; beam.life = 1; beam.wide = event.kind === "spark" ? 2.4 : event.kind === "monitor" ? 1.8 : 1; beam.mesh.material.color.set(colour); beam.mesh.visible = true;
            beam.mesh.position.set(model.group.position.x, HEADS[event.kind][1] * 1.12, model.group.position.z); spot.set(worldX(event.x), 0.35, worldZ(event.y)); beam.mesh.lookAt(spot); beam.mesh.scale.z = beam.mesh.position.distanceTo(spot);
          }
        } else if (event.type === "fixed") { burst(worldX(event.x), 0.35, worldZ(event.y), CLEAN, event.kind === "boss" ? 60 : 9); }
        else if (event.type === "leak") { alarm = 1; if (!calm) shake = Math.max(shake, event.trust > 10 ? 1 : 0.4); burst(goalLight.position.x - 0.4, 0.5, goalLight.position.z, "#ff4d5e", 18); }
        else if (event.type === "end" && event.won) burst(goalLight.position.x - 1, 1.6, goalLight.position.z, CLEAN, 90);
      }

      crowds.forEach((group) => group.start()); let bars = 0; const alive = new Set<number>();
      for (const unit of state.units) {
        const at = pointAt(state.level.path, unit.travelled); alive.add(unit.id); const boss = unit.kind === "boss"; const bob = calm ? 0 : Math.sin(clock * 5 + unit.id) * 0.02;
        let scale = unit.fixed ? 0.95 : 1.08; let turn = -at.angle;
        if (unit.fixed && unit.kind !== "clean") { const age = Math.min(1, (popped.get(unit.id) ?? 0) + dt * 4); popped.set(unit.id, age); scale *= 1 + Math.sin(age * Math.PI) * 0.5; }
        if (!unit.fixed && !calm && (unit.kind === "null" || unit.kind === "hidden" || boss)) turn += clock * 0.9 + unit.id;
        size.setScalar(scale); turnTo.setFromAxisAngle(up, turn); place.compose(spot.set(worldX(at.x), 0.12 + bob, worldZ(at.y)), turnTo, size);
        (unit.fixed ? clean : unit.seen ? kinds[unit.kind as ProblemId] : ghost).add(place);
        if (!unit.fixed && unit.hp < unit.max && bars < MOST) {
          const width = boss ? 1.5 : 0.62; const share = unit.hp / unit.max; spot.set(worldX(at.x), boss ? 1.75 : 0.45 + PROBLEMS[unit.kind as ProblemId].size, worldZ(at.y));
          place.compose(spot, camera.quaternion, size.set(width, 0.1, 1)); backs.setMatrixAt(bars, place);
          size.set(width * share, 0.062, 1); const slide = new Vector3(-(width * (1 - share)) / 2, 0, 0.01).applyQuaternion(camera.quaternion); place.compose(spot.add(slide), camera.quaternion, size); fills.setMatrixAt(bars, place);
          fills.setColorAt(bars, tone.set(share > 0.5 ? "#ffd766" : "#ff7a5a")); bars++;
        }
      }
      crowds.forEach((group) => group.end()); backs.count = fills.count = bars; backs.instanceMatrix.needsUpdate = fills.instanceMatrix.needsUpdate = true; if (fills.instanceColor) fills.instanceColor.needsUpdate = true;
      for (const id of popped.keys()) if (!alive.has(id)) popped.delete(id);

      for (const beam of beams) { if (!beam.mesh.visible) continue; beam.life -= dt * 7; beam.mesh.visible = beam.life > 0; beam.mesh.material.opacity = Math.max(0, beam.life); beam.mesh.scale.x = beam.mesh.scale.y = beam.wide * (0.4 + beam.life * 0.6); }
      for (const wave of waves) { if (!wave.mesh.visible) continue; wave.life -= dt * 2.6; wave.mesh.visible = wave.life > 0; wave.mesh.material.opacity = Math.max(0, wave.life) * 0.6; wave.mesh.scale.setScalar(Math.max(0.01, (1 - wave.life * wave.life) * wave.reach)); }
      bits.forEach((bit, i) => { bit.life = Math.max(0, bit.life - dt); if (bit.life > 0) { bit.velocity.y -= 6 * dt; bit.position.addScaledVector(bit.velocity, dt); if (bit.position.y < 0.04) { bit.position.y = 0.04; bit.velocity.multiplyScalar(0.5); } } helper.position.copy(bit.position); helper.rotation.set(bit.life * 7, i, 0); helper.scale.setScalar(Math.min(1, bit.life * 3)); helper.updateMatrix(); sparks.setMatrixAt(i, helper.matrix); }); sparks.instanceMatrix.needsUpdate = true;

      const ranged = focus.pad !== null && focus.range > 0; reach.visible = inside.visible = ranged;
      if (ranged) { const [x, y] = state.pads[focus.pad!]; for (const mesh of [reach, inside]) { mesh.position.x = worldX(x); mesh.position.z = worldZ(y); mesh.scale.setScalar(focus.range); mesh.material.color.set(focus.colour); } }

      alarm = Math.max(0, alarm - dt * 1.6); const look = state.trust * 2 + (alarm > 0 ? 1 : 0); if (look !== shown) { shown = look; goal.repaint((g) => paintGoal(g, state.trust, alarm > 0)); }
      goalLight.color.set(alarm > 0 ? "#ff4d5e" : "#ffc94d"); goalLight.intensity = 14 + alarm * 30;
      shake = Math.max(0, shake - dt * 2.5); camera.position.copy(home); if (shake) { camera.position.x += Math.sin(clock * 61) * shake * 0.12; camera.position.y += Math.cos(clock * 47) * shake * 0.1; }
      if (composer) composer.render(); else renderer.render(scene, camera);

      // A slow computer gets a softer picture instead of a stuttering one.
      frames++; if (dt > 1 / 40) slow++; if (frames >= 90) { if (slow > 45 && quality > 0.8) { quality = Math.max(0.8, quality * 0.8); resize(); } frames = 0; slow = 0; }
    };
    return {
      draw, resize, dispose,
      spots: () => { camera.position.copy(home); camera.updateMatrixWorld(); return game.pads.map(([x, y]) => { spot.set(worldX(x), 0.15, worldZ(y)).project(camera); return { left: ((spot.x + 1) / 2) * canvas.clientWidth, top: ((1 - spot.y) / 2) * canvas.clientHeight }; }); },
    };
  } catch (error) { dispose(); throw error; }
};
