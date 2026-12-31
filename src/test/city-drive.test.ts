import { describe, expect, it } from "vitest";
import { DISTRICTS } from "@/city/data/districts";
import { BOOST_SPEED, Obstacles, TOP_SPEED, drive, forwardSpeed, park, type Controls, type Truck } from "@/city/world/drive";
import { BOUNDS, GATES, LOOSE, PACKETS, ROUTES, START, along, gateAt, onRoad, routeLength } from "@/city/world/layout";

const idle: Controls = { throttle: 0, steer: 0, brake: false, boost: false };
const open = () => false;
const run = (truck: Truck, controls: Partial<Controls>, seconds: number, blocked: (x: number, z: number) => boolean = open) => {
  let state = truck;
  for (let t = 0; t < seconds; t += 1 / 60) state = drive(state, { ...idle, ...controls }, 1 / 60, blocked).truck;
  return state;
};

describe("driving the truck", () => {
  it("speeds up to its limit, goes faster with boost, and stops when left alone", () => {
    const fast = run(park(0, 0, 0), { throttle: 1 }, 20);
    expect(forwardSpeed(fast)).toBeGreaterThan(TOP_SPEED * 0.75);
    expect(forwardSpeed(fast)).toBeLessThanOrEqual(TOP_SPEED);
    const boosted = run(park(0, 0, 0), { throttle: 1, boost: true }, 20);
    expect(forwardSpeed(boosted)).toBeGreaterThan(forwardSpeed(fast));
    expect(forwardSpeed(boosted)).toBeLessThanOrEqual(BOOST_SPEED);
    expect(forwardSpeed(run(fast, {}, 30))).toBe(0);
  });

  it("turns left and right only while it moves, and reverses", () => {
    expect(run(park(0, 0, 0), { steer: 1 }, 1).heading).toBe(0);
    expect(run(park(0, 0, 0), { throttle: 1, steer: 1 }, 1).x).toBeGreaterThan(0);
    expect(run(park(0, 0, 0), { throttle: 1, steer: -1 }, 1).x).toBeLessThan(0);
    expect(run(park(0, 0, 0), { throttle: -1 }, 2).z).toBeLessThan(-2);
  });

  it("stops at a wall, slides along it, and can always back out", () => {
    const wall = (_: number, z: number) => z > 20;
    const stopped = run(park(0, 0, 0), { throttle: 1 }, 6, wall);
    expect(stopped.z + 2.75).toBeLessThanOrEqual(20);
    expect(stopped.z).toBeGreaterThan(14);
    expect(run(stopped, { throttle: -1 }, 2, wall).z).toBeLessThan(stopped.z - 2);
    expect(run(park(0, 12, 1.2), { throttle: 1 }, 3, wall).x).toBeGreaterThan(15);
  });

  it("marks walls at bumper height and lets the truck pass under bridges", () => {
    const plan = new Obstacles({ left: -10, right: 10, top: -10, bottom: 10 });
    plan.addTriangle([-5, 0, 2, 5, 0, 2, 0, 5, 2]);
    plan.addTriangle([-5, 6, -4, 5, 6, -4, 0, 6, -8]);
    expect(plan.blocked(0, 2.5)).toBe(true);
    expect(plan.blocked(0, -5)).toBe(false);
    expect(plan.blocked(11, 0)).toBe(true);
  });
});

describe("the plan of the city", () => {
  it("has a gate on the road for every district", () => {
    for (const { id } of DISTRICTS) { const { x, z } = GATES[id]; expect(onRoad(x, z)).toBe(true); expect(gateAt(x, z)).toBe(id); }
    expect(gateAt(START.x, START.z)).toBeNull();
  });

  it("keeps packets, loose things and traffic on the roads", () => {
    for (const [x, z] of PACKETS) expect(onRoad(x, z), `packet ${x},${z}`).toBe(true);
    for (const { x, z } of LOOSE) expect(onRoad(x, z), `loose ${x},${z}`).toBe(true);
    for (const route of ROUTES) {
      const length = routeLength(route); let last = along(route, 0);
      for (let d = 1; d <= length; d++) {
        const at = along(route, d);
        expect(onRoad(at.x, at.z), `traffic ${at.x},${at.z}`).toBe(true);
        expect(Math.hypot(at.x - last.x, at.z - last.z)).toBeLessThan(1.6);
        last = at;
      }
    }
    expect(BOUNDS.right).toBeGreaterThan(247);
  });
});
