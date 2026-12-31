/**
 * How the truck moves. Kept apart from the 3D code so it can be tested without a browser.
 * Distances are metres, headings are radians: 0 faces +z, and turning left adds to it.
 */
export type Truck = {
  x: number; z: number; heading: number;
  /** Velocity over the ground. It lags behind the heading, which is what makes the truck slide. */
  vx: number; vz: number;
  /** Angle of the front wheels. */
  steer: number;
};
export type Controls = { throttle: number; steer: number; brake: boolean; boost: boolean };
export type Blocked = (x: number, z: number) => boolean;

const LENGTH = 2.75;
const WIDTH = 1.05;
const WHEELBASE = 3.38;
const LOCK = 0.62;
const POWER = 13;
/** Sideways acceleration the tyres can hold. */
const GRIP = 11;
export const TOP_SPEED = 25;
export const BOOST_SPEED = 38;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export const park = (x: number, z: number, heading: number): Truck => ({ x, z, heading, vx: 0, vz: 0, steer: 0 });
/** Speed along the truck, negative in reverse. */
export const forwardSpeed = ({ vx, vz, heading }: Truck) => vx * Math.sin(heading) + vz * Math.cos(heading);

/** Points around the bodywork that must stay clear of walls. */
const OUTLINE = [-1, -0.33, 0.33, 1].flatMap((along) => [-1, 1].map((across) => [across * WIDTH, along * LENGTH]));
export const touches = (x: number, z: number, heading: number, blocked: Blocked) => {
  const sin = Math.sin(heading); const cos = Math.cos(heading);
  return OUTLINE.some(([across, along]) => blocked(x + across * cos + along * sin, z - across * sin + along * cos));
};

/** Moves the truck by `dt` seconds. `hit` is how hard it ran into something, in metres per second. */
export const drive = (truck: Truck, controls: Controls, dt: number, blocked: Blocked): { truck: Truck; hit: number } => {
  let speed = forwardSpeed(truck);
  let slide = truck.vx * Math.cos(truck.heading) - truck.vz * Math.sin(truck.heading);
  const top = controls.boost ? BOOST_SPEED : TOP_SPEED;

  const steer = truck.steer + (clamp(controls.steer, -1, 1) * LOCK - truck.steer) * (1 - Math.exp(-9 * dt));
  const throttle = clamp(controls.throttle, -1, 1);
  const against = throttle * speed < -0.5;
  if (throttle > 0) speed += POWER * (controls.boost ? 1.6 : 1) * throttle * (against ? 2 : Math.max(0, 1 - speed / top)) * dt;
  if (throttle < 0) speed += POWER * throttle * (against ? 2 : Math.max(0, 1 + speed / 9) * 0.7) * dt;
  // Rolling resistance and the handbrake never push the truck the other way.
  const slow = ((controls.brake ? 17 : 0) + (throttle ? 0 : 2.4) + Math.abs(speed) * 0.09) * dt;
  speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - slow);

  const most = GRIP / Math.max(Math.abs(speed), 1);
  const turn = clamp((speed / WHEELBASE) * Math.tan(steer), -most, most) * (controls.brake ? 1.5 : 1);
  let heading = truck.heading + turn * dt;
  slide -= turn * speed * dt;
  slide *= Math.exp(-(controls.brake ? 2.2 : 8) * dt);

  const sin = Math.sin(heading); const cos = Math.cos(heading);
  let vx = speed * sin + slide * cos; let vz = speed * cos - slide * sin;
  let x = truck.x + vx * dt; let z = truck.z + vz * dt;
  let hit = 0;
  // A truck that already stands in something may move, so it can always get out.
  if (touches(x, z, heading, blocked) && !touches(truck.x, truck.z, truck.heading, blocked)) {
    if (touches(truck.x, truck.z, heading, blocked)) heading = truck.heading;
    if (!touches(x, truck.z, heading, blocked)) { hit = Math.abs(vz); z = truck.z; vz *= -0.2; vx *= 0.96; }
    else if (!touches(truck.x, z, heading, blocked)) { hit = Math.abs(vx); x = truck.x; vx *= -0.2; vz *= 0.96; }
    else { hit = Math.hypot(vx, vz); x = truck.x; z = truck.z; vx *= -0.3; vz *= -0.3; }
  }
  return { truck: { x, z, heading, vx, vz, steer }, hit };
};

/** A plan of the city in one-metre squares: which of them hold something the truck would hit. */
export class Obstacles {
  private readonly cells: Uint8Array;
  private readonly columns: number;
  constructor(private readonly bounds: { left: number; right: number; top: number; bottom: number }) {
    this.columns = Math.ceil(bounds.right - bounds.left);
    this.cells = new Uint8Array(this.columns * Math.ceil(bounds.bottom - bounds.top));
  }
  private index(x: number, z: number) {
    const { left, right, top, bottom } = this.bounds;
    if (x < left || x >= right || z < top || z >= bottom) return -1;
    return Math.floor(z - top) * this.columns + Math.floor(x - left);
  }
  add(x: number, z: number) { const at = this.index(x, z); if (at >= 0) this.cells[at] = 1; }
  /** Outside the plan counts as blocked, so nobody drives off the map. */
  blocked: Blocked = (x, z) => { const at = this.index(x, z); return at < 0 || this.cells[at] === 1; };
  /** Marks the squares under a triangle, where it is between knee height and the roof of the truck. */
  addTriangle(points: ArrayLike<number>, low = 0.75, high = 2.2) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = points as number[];
    if (Math.max(ay, by, cy) < low || Math.min(ay, by, cy) > high) return;
    const steps = Math.min(400, Math.max(1, Math.ceil(Math.max(Math.hypot(bx - ax, by - ay, bz - az), Math.hypot(cx - ax, cy - ay, cz - az), Math.hypot(cx - bx, cy - by, cz - bz)) / 0.6)));
    for (let i = 0; i <= steps; i++) for (let j = 0; j <= steps - i; j++) {
      const u = i / steps; const v = j / steps; const y = ay + (by - ay) * u + (cy - ay) * v;
      if (y >= low && y <= high) this.add(ax + (bx - ax) * u + (cx - ax) * v, az + (bz - az) * u + (cz - az) * v);
    }
  }
}
