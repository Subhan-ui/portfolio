import * as THREE from "three";
import type { Look } from "@/lib/look";
import {
  COLLECTOR_X,
  HOMES_X,
  HOMES_Z,
  isService,
  PLACE_IDS,
  ROADS,
  SERVICE_IDS,
  SOURCE_IDS,
  SPOTS,
  STREET_X,
  type PlaceId,
} from "@/lib/town/content";
import { carriesItem, doorSpot, DROP_SECONDS, MAX_WORKERS, type Simulation, type Vec } from "@/lib/town/simulation";
import { material, palette, SERVICE_BUILDINGS, SOURCE_BUILDINGS } from "./buildings";
import { BROKEN, colorsFor } from "./colors";
import { assemble, ball, box, column, prism } from "./shapes";

const MAX_PARCELS = 420;
/** Below this width the stage has the phone layout. */
const NARROW = 700;
/** Below this height it is a phone on its side. */
const LOW = 450;
/** How thick a note is, compared with a parcel. */
const NOTE = 0.3;
/** Where a scripted camera stands: what it looks at, how close, from which side and height, and how far the picture is moved. */
export type Pose = { x: number; z: number; zoom: number; angle: number; height: number; right: number; down: number };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** The labels over the town. They are ordinary HTML, so that they can be read, focused and pressed. */
export type Labels = { places: Record<PlaceId, HTMLElement>; customers: HTMLElement; you: HTMLElement };
export type Scene = {
  /** Draws the town as it is now. */
  frame(dt: number): void;
  /** Puts the camera where a script wants it. From then on it no longer follows orders or fingers. */
  pose(to: Pose): void;
  /** How high the town reaches in the picture with this camera: 1 is the top edge, 0 the middle. */
  top(of: Pose): number;
  /** Draws one more parcel of the visitor's, on the road or in a van. Size 0 hides it. */
  carry(at: { x: number; z: number; facing: number; size: number; van: number }): void;
  /** The person at a door cheers. */
  cheer(home: number): void;
  zoomIn(): void;
  zoomOut(): void;
  home(): void;
  /** Turns the camera to a place, if it is close enough to matter. */
  lookAt(id: PlaceId): void;
  dispose(): void;
};

/** Lets the page answer scrolling and taps between two pieces of work, once a piece has taken long enough to notice. */
function breaks() {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < 6) return;
    await new Promise((next) => setTimeout(next));
    since = performance.now();
  };
}

/** Builds the town in small steps, so that the page never freezes. Fails if the browser can't draw 3D. */
export async function createScene(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  sim: Simulation,
  look: Look,
  /** Without labels it is only a picture: nobody can turn it or press a building. */
  controls?: {
    labels: Labels;
    /** What lies over the town, so that no label goes under it. */ over: HTMLElement[];
    onPick: (id: PlaceId) => void;
  },
): Promise<Scene> {
  const breathe = breaks();
  const { labels, onPick } = controls ?? {};
  const c = colorsFor(look);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = stage.clientWidth < NARROW;

  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  const night = look === "night";
  await breathe();
  gl.toneMappingExposure = night ? 1.3 : 1.02;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(c.stage);
  const fog = new THREE.Fog(c.stage, 95, 150);
  scene.fog = fog;

  /* ---------- light ---------- */

  {
    // A soft studio, used only for reflections and fill light.
    const room = new THREE.Scene();
    room.background = new THREE.Color(c.sky);
    const lamp = (color: string, strength: number, x: number, y: number, z: number, w: number, h: number) => {
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
      room.add(panel);
    };
    lamp("#ffffff", 5, 0, 12, 0, 14, 14);
    lamp("#ffe2b0", 4, -14, 6, 4, 10, 8);
    lamp(c.rim, 2.2, 12, 5, 12, 10, 8);
    lamp(c.ground, 1, 0, -8, 0, 40, 40);
    const generator = new THREE.PMREMGenerator(gl);
    scene.environment = generator.fromScene(room, 0.04).texture;
    scene.environmentIntensity = night ? 0.75 : 0.5;
    generator.dispose();
  }
  await breathe();
  const sun = new THREE.DirectionalLight(night ? "#a9c2ff" : "#fff3dc", night ? 1.5 : 3.1);
  sun.position.set(-17, 30, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 25, bottom: -25, near: 5, far: 85 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 5;
  scene.add(sun);

  /* ---------- the ground ---------- */

  const m = palette(c);
  assemble(scene, (put) => {
    put(box(39.1, 0.6, 25.4, 1.6), m.land, -1.25, -0.6, 0);
    put(box(39.4, 1.1, 25.7, 1.7), m.cliff, -1.25, -1.75, 0);
    for (const { from, to, via } of ROADS) {
      const corners = [SPOTS[from], ...via, SPOTS[to]];
      for (let i = 1; i < corners.length; i++) {
        const [[x, z], [u, w]] = [corners[i - 1], corners[i]];
        put(box(Math.abs(u - x) + 1.3, 0.05, Math.abs(w - z) + 1.3, 0.6), m.road, (x + u) / 2, 0, (z + w) / 2);
      }
    }
    put(box(4.4, 0.05, 1.7, 0.1), m.road, 10.9, 0, -8.5);
    put(box(1.7, 0.05, 20.2, 0.6), m.road, STREET_X, 0, 0.2);
    // A pond.
    put(box(5.4, 0.04, 4.6, 2.1), m.water, -10.6, 0, 8.4);
    put(box(5.8, 0.03, 5, 2.3), m.pad, -10.6, 0, 8.4);
  });

  await breathe();

  /* Lights along each road run in the direction of the orders. */
  const arrows: { at: THREE.Vector3; from: PlaceId; to: PlaceId }[] = [];
  {
    const line = (from: PlaceId, to: PlaceId, corners: [number, number][]) => {
      for (let i = 1; i < corners.length; i++) {
        const [a, b] = [corners[i - 1], corners[i]].map(([x, z]) => v3(x, 0.06, z));
        const n = Math.floor(a.distanceTo(b) / 0.8);
        for (let j = 0; j < n; j++) arrows.push({ at: a.clone().lerp(b, j / n), from, to });
      }
    };
    // The sources share the last road to Intake, so that one is drawn once.
    for (const { from, to, via } of ROADS) line(from, to, isService(from) ? [SPOTS[from], ...via, SPOTS[to]] : [SPOTS[from], via[0]]);
    line("intake", "intake", [[COLLECTOR_X, -10], [COLLECTOR_X, 0], SPOTS.intake]);
    line("intake", "intake", [
      [COLLECTOR_X, 10],
      [COLLECTOR_X, 0],
    ]);
  }
  const lamps = new THREE.InstancedMesh(box(0.16, 0.03, 0.16, 0.06), new THREE.MeshBasicMaterial({ color: "#fff" }), arrows.length);
  arrows.forEach(({ at }, i) => lamps.setMatrixAt(i, new THREE.Matrix4().setPosition(at)));
  scene.add(lamps);

  const TREES = [
    [-12.6, -10.6],
    [-10.4, -9.6],
    [-13.6, -7.6],
    [-8.2, -10.4],
    [-9.6, -6.9],
    [-7.2, 11],
    [-6.6, 5.2],
    [2.7, -3.7],
    [2.4, -11.2],
    [2.5, 11.2],
    [10.95, -4.4],
    [10.95, 4.5],
    [10.95, 11.2],
    [10.95, 1.6],
    [-6.6, -4.4],
    [-12, 11.6],
  ];
  assemble(scene, (put) =>
    TREES.forEach(([x, z], i) => {
      const h = 0.8 + ((i * 7) % 5) * 0.13;
      put(column(0.09, 0.12, h * 0.6, 8), m.trunk, x, 0, z);
      if (i % 3) {
        put(ball(0.62 * h, 14, 10), i % 2 ? m.leaf : m.leafLight, x, h * 0.95, z);
        put(ball(0.42 * h, 12, 9), m.leafLight, x + 0.24, h * 1.35, z - 0.12);
      } else {
        put(column(0.02, 0.62 * h, h, 12), m.leaf, x, h * 0.4, z);
        put(column(0.01, 0.46 * h, h * 0.8, 12), m.leafLight, x, h * 0.95, z);
      }
    }),
  );

  await breathe();

  /* ---------- buildings ---------- */

  /** Things that rise out of the ground at the start. */
  const rising: THREE.Group[] = [];
  const add = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);
    rising.push(g);
    return g;
  };

  // Soft dark under each building, where light can't reach.
  const dark = document.createElement("canvas");
  dark.width = dark.height = 64;
  {
    const ctx = dark.getContext("2d")!;
    const glow = ctx.createRadialGradient(32, 32, 10, 32, 32, 32);
    glow.addColorStop(0, "#000");
    glow.addColorStop(0.45, "#000c");
    glow.addColorStop(1, "#0000");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 64, 64);
  }
  const darkTexture = new THREE.CanvasTexture(dark);
  const shade = (g: THREE.Group, size: number, opacity: number) => {
    const o = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: darkTexture, transparent: true, opacity, depthWrite: false }),
    );
    o.rotation.x = -Math.PI / 2;
    o.position.y = 0.172;
    g.add(o);
  };
  const targets: THREE.Mesh[] = [];
  const target = (g: THREE.Group, id: PlaceId, size: number, height: number) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(size, height, size), new THREE.MeshBasicMaterial());
    o.position.y = height / 2;
    o.visible = false;
    o.userData.id = id;
    g.add(o);
    targets.push(o);
  };

  type Building = {
    group: THREE.Group;
    wall: THREE.MeshStandardMaterial;
    glass: THREE.MeshStandardMaterial;
    /** Services: green while on, red while off, and a lit kiosk for each worker. */
    lamp?: THREE.MeshStandardMaterial;
    kiosks: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[];
    /** Sources: the parts in the colour of their parcels. */
    tint?: THREE.MeshStandardMaterial;
  };
  const buildings = {} as Record<PlaceId, Building>;
  const wallAndGlass = () => ({ wall: material(c.wall, 0.62), glass: material(c.glass, 0.12, 0.25, c.window) });

  for (const id of SERVICE_IDS) {
    const group = add(...SPOTS[id]);
    const { wall, glass } = wallAndGlass();
    const lamp = material(c.ok, 0.4, 0, c.ok);
    assemble(group, (put) => {
      put(box(5.9, 0.16, 5.9, 0.5), m.pad);
      put(box(2.05, 0.09, 1.1, 0.12), m.dark, 1.66, 0.15, 2.33); // the tray for its queue
      SERVICE_BUILDINGS[id]({ put, wall, glass, m });
      put(column(0.05, 0.07, 0.5, 10), m.steel, -2.5, 0.15, 2.5);
    });
    shade(group, 6, 0.34);
    const light = new THREE.Mesh(ball(0.15), lamp);
    light.position.set(-2.5, 0.75, 2.5);
    group.add(light);
    const kiosks = Array.from({ length: MAX_WORKERS }, (_, i) => {
      const kiosk = new THREE.Mesh(box(0.42, 0.52, 0.42, 0.1), material(c.accent, 0.45, 0, c.glow));
      kiosk.position.set(-2.03 + i * 0.5, 0.15, 2.4);
      kiosk.castShadow = true;
      group.add(kiosk);
      return kiosk;
    });
    target(group, id, 5.9, 4);
    buildings[id] = { group, wall, glass, lamp, kiosks };
    await breathe();
  }
  for (const id of SOURCE_IDS) {
    const group = add(...SPOTS[id]);
    const { wall, glass } = wallAndGlass();
    const tint = material(sim.sources[id].color, 0.55);
    assemble(group, (put) => {
      put(box(3.4, 0.16, 3.4, 0.4), m.pad);
      SOURCE_BUILDINGS[id]({ put, wall, glass, tint, m });
    });
    shade(group, 3.6, 0.3);
    target(group, id, 3.4, 3.2);
    buildings[id] = { group, wall, glass, tint, kiosks: [] };
    await breathe();
  }

  /* ---------- moving parts ---------- */

  const bars = Array.from({ length: 5 }, (_, i) => {
    const bar = new THREE.Mesh(box(0.46, 1, 0.46, 0.07), m.roof);
    bar.position.set(-1.5 + i * 0.7, 1.78, -0.35);
    bar.castShadow = true;
    buildings.stats.group.add(bar);
    return bar;
  });
  const beacon = (id: PlaceId, r: number, x: number, y: number, z: number) => {
    const light = material(c.accent, 0.4, 0, c.glow);
    const o = new THREE.Mesh(ball(r), light);
    o.position.set(x, y, z);
    buildings[id].group.add(o);
    return light;
  };
  const mast = beacon("msg", 0.17, 0.65, 4.05, -0.9);
  const dome = beacon("orders", 0.2, 0, 3.66, 0);

  // The house stands back, so the person at the gate stays in view.
  const COATS = ["#ffd23f", "#2fc4b2", "#ff86c4", "#4fb4ff", "#93d64f"];
  const SKINS = ["#8d5a3b", "#f0c29c", "#c98d62", "#5f3d2a", "#e0ab82"];
  const customers: { body: THREE.Group; armsUp: THREE.Group; armsDown: THREE.Group }[] = [];
  for (const [i, z] of HOMES_Z.entries()) {
    const group = add(HOMES_X, z);
    const { wall, glass } = wallAndGlass();
    glass.emissiveIntensity = 0.5;
    assemble(group, (put) => {
      put(box(3.6, 0.16, 3.7, 0.4), m.pad);
      put(box(1.9, 1.15, 1.9, 0.08), wall, 0.6, 0.15, -0.55);
      const roof = prism(
        [
          [-1.15, 0],
          [1.15, 0],
          [0, 0.95],
        ],
        2.2,
      );
      put(roof, i % 2 ? m.dark : m.roof, 0.6, 1.3, -0.55);
      put(box(0.28, 0.7, 0.28, 0.04), wall, 1.05, 1.65, -1.05);
      put(box(0.5, 0.8, 0.08, 0.03), m.dark, 0.2, 0.15, 0.42);
      put(box(0.45, 0.42, 0.08, 0.03), glass, 1, 0.55, 0.42);
      put(box(0.08, 0.42, 0.5, 0.03), glass, 1.56, 0.55, -0.55);
      put(box(1.5, 0.05, 0.7, 0.1), m.road, -0.9, 0.15, 1.15);
    });
    const body = new THREE.Group();
    const armsUp = new THREE.Group();
    const armsDown = new THREE.Group();
    const coat = material(COATS[i], 0.6);
    body.position.set(-0.75, 0.16, 1.15);
    group.add(body);
    assemble(body, (put) => {
      put(column(0.17, 0.3, 0.72, 18), coat, 0, 0.1, 0);
      put(ball(0.2, 16, 12), material(SKINS[i], 0.7), 0, 1, 0);
      put(new THREE.SphereGeometry(0.215, 16, 10, 0, 7, 0, 1.45), m.dark, 0, 1.03, 0);
    });
    assemble(armsUp, (put) => {
      for (const s of [-1, 1]) put(column(0.055, 0.06, 0.5, 8), coat, 0, 0.68, s * 0.17, s * 0.55);
    });
    assemble(armsDown, (put) => {
      for (const s of [-1, 1]) put(column(0.055, 0.06, 0.46, 8), coat, 0, 0.3, s * 0.36, -s * 0.28);
    });
    body.add(armsUp, armsDown);
    customers.push({ body, armsUp, armsDown });
    await breathe();
  }

  const makeVan = () => {
    const group = new THREE.Group();
    assemble(group, (put) => {
      put(box(1.15, 0.72, 0.74, 0.1), material(c.wall, 0.5), -0.18, 0.18, 0);
      put(box(0.5, 0.52, 0.7, 0.12), m.roof, 0.62, 0.18, 0);
      put(box(0.06, 0.24, 0.56, 0.03), m.dark, 0.85, 0.42, 0);
      for (const x of [-0.45, 0.55])
        for (const z of [-0.36, 0.36]) put(column(0.15, 0.15, 0.1, 16), m.dark, x, 0.16, z - 0.05, Math.PI / 2);
    });
    group.visible = false;
    scene.add(group);
    return { group, facing: 0, size: 0, trip: 0 };
  };
  const vans = sim.vans.map(makeVan);
  const ownVan = makeVan().group;
  const carried = { x: 0, z: 0, facing: 0, size: 0, van: 0 };

  await breathe();

  // Each message leaves the mast as a ring.
  const rings = Array.from({ length: 4 }, () => {
    const g = new THREE.TorusGeometry(1, 0.035, 8, 48);
    g.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: "#fff", transparent: true }));
    ring.visible = false;
    ring.position.set(SPOTS.msg[0] + 0.65, 4.05, SPOTS.msg[1] - 0.9);
    scene.add(ring);
    return { ring, t: 9 };
  });
  sim.onMessage = (mine) => {
    const free = rings.find((r) => r.t >= 1) ?? rings[0];
    free.t = 0;
    free.ring.material.color.set(mine ? c.accent : "#ffffff");
    free.ring.visible = true;
  };

  const parcels = new THREE.InstancedMesh(box(0.38, 0.36, 0.38, 0.07), material("#ffffff", 0.6), MAX_PARCELS);
  const tapes = new THREE.InstancedMesh(box(0.09, 0.37, 0.4, 0.02), material(c.glass, 0.6), MAX_PARCELS);
  parcels.castShadow = parcels.receiveShadow = true;
  parcels.frustumCulled = tapes.frustumCulled = false;
  scene.add(parcels, tapes);
  const ownLight = new THREE.PointLight(c.ownLight, 0, 4, 1.6);
  scene.add(ownLight);

  // A frame round the chosen building.
  const frame = new THREE.Group();
  assemble(
    frame,
    (put) => {
      const accent = new THREE.MeshBasicMaterial({ color: c.accent });
      for (const s of [-1, 1]) {
        put(box(6.4, 0.06, 0.12, 0.04), accent, 0, 0.02, s * 3.14);
        put(box(0.12, 0.06, 6.4, 0.04), accent, s * 3.14, 0.02, 0);
      }
    },
    false,
  );
  frame.visible = !!controls;
  scene.add(frame);

  const color = (hex: string) => new THREE.Color(hex);
  const parcelColor = color(c.parcel);
  const ownColor = color(c.own);
  const sourceColor = Object.fromEntries(SOURCE_IDS.map((id) => [id, color(sim.sources[id].color)]));
  const [arrow, arrowLit, arrowOff] = [color(c.arrow), color(c.arrowLit), color(c.arrowOff)];
  const [wallOn, wallOff] = [color(c.wall), color(c.wallOff)];
  const mixed = new THREE.Color();
  const helper = new THREE.Object3D();

  /** Moves everything to where the simulation has it. Returns the place of the visitor's own item. */
  function paint(dt: number): Vec | undefined {
    const ease = (speed: number) => 1 - Math.exp(-dt * speed);
    const mine = sim.whereIsMine();
    let own = mine?.pos;

    let n = 0;
    const draw = (x: number, y: number, z: number, mine: boolean, tone: THREE.Color, size = 1, note = false) => {
      helper.position.set(x, y, z);
      helper.scale.setScalar((mine && !note ? 1.35 : 1) * size);
      // A note is flat, so that nobody takes it for the parcel.
      if (note) helper.scale.y *= NOTE;
      helper.updateMatrix();
      parcels.setMatrixAt(n, helper.matrix);
      tapes.setMatrixAt(n, helper.matrix);
      parcels.setColorAt(n++, mine ? ownColor : tone);
    };
    for (const p of sim.parcels) {
      if (p.inside) continue;
      if (n >= MAX_PARCELS) break;
      // A new parcel grows at the front of its source.
      const size = p.raw && p.walk ? Math.min(1, 0.1 + p.walk.done * 1.4) : 1;
      const note = !carriesItem(p.to);
      const y = note ? 0.13 + (p.pos.y - 0.25) * NOTE : p.pos.y;
      draw(p.pos.x, y, p.pos.z, p.order.mine, p.raw ? sourceColor[p.order.from] : parcelColor, size, note);
    }
    for (const d of sim.drops) {
      if (n >= MAX_PARCELS || d.t < 0) continue;
      const t = Math.min(1, d.t / DROP_SECONDS);
      const to = doorSpot(d);
      const mix = (a: number, b: number) => a + (b - a) * t;
      draw(mix(d.from.x, to.x), mix(d.from.y, to.y) + Math.sin(t * Math.PI) * 1.1, mix(d.from.z, to.z), d.order.mine, parcelColor);
    }
    // The visitor's parcel rides on top of its van, in plain sight.
    for (const { load, pos } of sim.vans)
      if (n < MAX_PARCELS && load.some((o) => o.mine)) draw(pos.x, pos.y + 1.1, pos.z, true, parcelColor);
    if (carried.size > 0.02 && n < MAX_PARCELS) {
      draw(carried.x, 0.25 + carried.van * 0.75, carried.z, true, parcelColor, carried.size * 1.25);
      own = { x: carried.x, y: 0.5, z: carried.z };
    }
    ownVan.visible = carried.van > 0.02;
    ownVan.scale.setScalar(Math.max(0.01, carried.van) * 1.15);
    ownVan.position.set(carried.x, 0.05, carried.z);
    ownVan.rotation.y = carried.facing;
    parcels.count = tapes.count = n;
    parcels.instanceMatrix.needsUpdate = tapes.instanceMatrix.needsUpdate = true;
    if (parcels.instanceColor) parcels.instanceColor.needsUpdate = true;
    ownLight.intensity += ((own ? 9 : 0) - ownLight.intensity) * ease(9);
    if (own) ownLight.position.set(own.x, own.y + 0.8, own.z);

    arrows.forEach(({ from, to }, i) => {
      const lit = still ? 0.25 : Math.max(0, Math.sin(i * 0.7 - sim.clock * 4.4)) ** 8;
      const on = sim.places[from].on && sim.places[to].on;
      lamps.setColorAt(i, on ? mixed.copy(arrow).lerp(arrowLit, lit) : arrowOff);
    });
    lamps.instanceColor!.needsUpdate = true;

    for (const id of PLACE_IDS) {
      const { wall, glass, lamp, kiosks, tint } = buildings[id];
      const { on, dim, lit, workers, busy } = sim.places[id];
      wall.color.copy(wallOn).lerp(wallOff, dim);
      glass.emissiveIntensity = (1 - dim) * (night ? 0.9 + lit * 1.3 : lit * 0.45);
      tint?.color.copy(sourceColor[id]).lerp(wallOff, dim * 0.8);
      if (lamp) {
        lamp.color.set(on ? c.ok : BROKEN);
        lamp.emissive.copy(lamp.color);
        lamp.emissiveIntensity = on ? 1 : 2.2 * (still ? 1 : 0.6 + 0.4 * Math.sin(sim.clock * 6));
      }
      kiosks.forEach((kiosk, i) => {
        kiosk.visible = i < workers;
        kiosk.material.emissiveIntensity = on ? (i < busy.length ? 1.1 : 0.12) : 0;
        kiosk.material.color.set(on ? c.accent : c.wallOff);
      });
    }
    bars.forEach((bar, i) => {
      const h = sim.places.stats.on ? 0.35 + 0.95 * Math.abs(Math.sin(i * 1.9 + sim.places.stats.done * 0.37)) : 0.2;
      bar.scale.y += (h - bar.scale.y) * ease(5);
    });
    mast.emissiveIntensity = sim.places.msg.lit * 1.6;
    dome.emissiveIntensity = sim.places.orders.lit * 1.6;

    sim.vans.forEach((van, i) => {
      const drawn = vans[i];
      const { group } = drawn;
      if (drawn.trip !== van.trip) [drawn.trip, drawn.facing] = [van.trip, 0];
      const dx = van.pos.x - group.position.x;
      const dz = van.pos.z - group.position.z;
      if (van.running && drawn.size > 0.05 && Math.hypot(dx, dz) > 0.004) {
        const turn = Math.atan2(-dz, dx) - drawn.facing;
        drawn.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * ease(14);
      }
      drawn.size += ((van.running ? 1 : 0) - drawn.size) * ease(12);
      group.position.copy(van.pos);
      group.rotation.y = drawn.facing;
      group.visible = drawn.size > 0.02;
      group.scale.setScalar(Math.max(0.01, drawn.size));
    });
    customers.forEach(({ body, armsUp, armsDown }, i) => {
      const joy = sim.joy[i];
      body.position.y = 0.16 + (joy > 0 && !still ? Math.abs(Math.sin(joy * 7)) * 0.28 : 0);
      armsUp.visible = joy > 0;
      armsDown.visible = !armsUp.visible;
    });
    for (const r of rings) {
      if (r.t >= 1) continue;
      r.t += dt / 1.6;
      r.ring.scale.setScalar(0.25 + r.t * 2.6);
      r.ring.material.opacity = Math.max(0, 0.9 * (1 - r.t));
      if (r.t >= 1) r.ring.visible = false;
    }
    const [x, z] = SPOTS[sim.selected];
    const size = isService(sim.selected) ? 1 : 0.57;
    frame.position.set(x, 0, z);
    frame.scale.set(size, 1, size);
    return own;
  }

  /* ---------- camera: drag to turn, buttons to zoom, follows the visitor's parcel ---------- */

  const camera = new THREE.PerspectiveCamera(21, 1, 10, 220);
  const center = v3(-1.25, 0.4, 0);
  const at = center.clone();
  const goal = center.clone();
  let height = 0.66;
  let right = 0;
  let posed = false;
  /** How the town stands in a stage of this shape: from which side, how far it turns, how steep, and how close it follows. */
  let base = 0.42;
  let turns = [-0.1, 1.2];
  let tilts = [0.66];
  let closest = 1.7;
  const angle = { now: base, goal: base };
  /** The side for which the distance was last worked out. */
  let fitted = NaN;
  const zoom = { now: 1, goal: 1 };
  /** How far away the camera is when the whole town fits, and how far the picture moves down then. */
  let far = 70;
  let shift = 0;
  /** The same to the side. */
  let side = 0;
  let following = false;
  let closeUp = false;
  /** An order can be placed before the town is there, so it starts with none. */
  let followed: typeof sim.mine;

  function aim() {
    const d = far / zoom.now;
    const flat = Math.cos(height) * d;
    camera.position.set(at.x + Math.sin(angle.now) * flat, at.y + Math.sin(height) * d, at.z + Math.cos(angle.now) * flat);
    camera.lookAt(at);
    camera.updateMatrixWorld();
    camera.projectionMatrix.elements[8] = posed ? -right : side / Math.max(1, zoom.now * zoom.now);
    camera.projectionMatrix.elements[9] = posed ? shift : shift / Math.max(1, zoom.now * zoom.now);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  /** Points that must be in the picture when the whole town is shown. */
  const EDGE = [
    v3(-20.8, 0, -12.7),
    v3(18.3, 0, -12.7),
    v3(-20.8, -1, 12.7),
    v3(18.3, -1, 12.7),
    v3(16.3, 2.6, -9),
    v3(7, 4.2, 8.5),
    v3(-2, 4, -8.5),
    v3(-18.4, 2.8, -10),
  ];
  /** Turns and tilts the town so that it fills the stage: end on where the stage is tall, from the side where it is wide. */
  function layOut(w: number, h: number) {
    const tall = w / h < 1.2;
    const low = !tall && h < LOW;
    base = tall ? 1.42 : low ? 0.3 : 0.42;
    turns = tall ? [1.1, 1.8] : [-0.1, 1.2];
    tilts = tall ? [0.66, 0.74, 0.82, 0.9, 0.98, 1.06] : low ? [0.5] : [0.66];
    closest = tall ? 1.7 : low ? 1.9 : 1.7;
  }
  /** Finds the closest camera that has the whole town in the picture, seen from the side where it is now. */
  function wholeTown() {
    const { clientWidth: w, clientHeight: h } = stage;
    const before = { zoom: zoom.now, at: at.clone() };
    zoom.now = 1;
    at.copy(center);
    // Phones have the buttons at the top edge, and every stage needs room for the names over the highest roofs.
    const top = 1 - (2 * (w < NARROW ? 62 : 22)) / h;
    const bottom = -1 + (2 * (w < NARROW ? 4 : 0)) / h;
    const seen = () => {
      side = shift = 0;
      aim();
      const all = EDGE.map((p) => p.clone().project(camera));
      const range = (of: "x" | "y") => [Math.min(...all.map((p) => p[of])), Math.max(...all.map((p) => p[of]))];
      return { x: range("x"), y: range("y") };
    };
    let best = { far: Infinity, height };
    for (const tilt of tilts) {
      height = tilt;
      let [near, distant] = [30, 240];
      for (let i = 0; i < 14; i++) {
        far = (near + distant) / 2;
        const { x, y } = seen();
        if (x[1] - x[0] < 1.95 && y[1] - y[0] < top - bottom) distant = far;
        else near = far;
      }
      if (distant < best.far) best = { far: distant, height };
    }
    ({ far, height } = best);
    const { x, y } = seen();
    side = (x[0] + x[1]) / 2;
    shift = (y[0] + y[1] - top - bottom) / 2;
    fog.near = far + 30;
    fog.far = far + 110;
    zoom.now = before.zoom;
    at.copy(before.at);
    fitted = angle.now;
  }
  function fit() {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    // Without controls it fills the whole screen, so it draws fewer pixels to stay smooth.
    gl.setPixelRatio(Math.min(devicePixelRatio, !controls ? 1.5 : w < NARROW ? 1.75 : 2));
    gl.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (controls) {
      // A phone that is turned gets the view for its new shape.
      const was = base;
      layOut(w, h);
      if (base !== was) angle.now = angle.goal = base;
      wholeTown();
    } else fitPicture();
    aim();
    placeLabels();
  }
  /** The first screen has its own camera (`pose`), which measures its distance from this one. */
  function fitPicture() {
    const w = stage.clientWidth;
    const before = { zoom: zoom.now, angle: angle.now, at: at.clone(), height, right, shift };
    zoom.now = 1;
    angle.now = small ? 1.2 : 0.42;
    shift = right = 0;
    height = 0.66;
    at.copy(center);
    let [near, distant] = [30, 170];
    for (let i = 0; i < 18; i++) {
      far = (near + distant) / 2;
      aim();
      const fits = EDGE.every((p) => {
        const q = p.clone().project(camera);
        return Math.abs(q.x) < (w < NARROW ? 1 : 0.97) && Math.abs(q.y) < 1.02;
      });
      if (fits) distant = far;
      else near = far;
    }
    far = distant;
    fog.near = far + 30;
    fog.far = far + 110;
    aim();
    const heights = EDGE.map((p) => p.clone().project(camera).y);
    shift = (Math.max(...heights) + Math.min(...heights)) / 2;
    zoom.now = before.zoom;
    angle.now = before.angle;
    at.copy(before.at);
    if (posed) ({ height, right, shift } = before);
  }
  function moveCamera(dt: number, own?: Vec) {
    if (posed) return aim();
    if (sim.mine !== followed) {
      followed = sim.mine;
      following = true;
      closeUp = false;
    }
    if (following && own && !still) {
      goal.set(Math.max(-14, Math.min(9, own.x)), 0.4, Math.max(-6, Math.min(6, own.z)));
      if (!closeUp) zoom.goal = closest;
      closeUp = true;
    } else if (following && !own) {
      following = closeUp = false;
      goal.copy(center);
      zoom.goal = 1;
    }
    const ease = 1 - Math.exp(-dt * 2.6);
    at.lerp(goal, ease);
    zoom.now += (zoom.goal - zoom.now) * ease;
    angle.now += (angle.goal - angle.now) * (1 - Math.exp(-dt * 8));
    // However it is turned, the whole town fits.
    if (Math.abs(angle.now - fitted) > 0.004) wholeTown();
    aim();
  }
  const goHome = () => {
    following = closeUp = false;
    goal.copy(center);
    zoom.goal = 1;
    angle.goal = base;
  };
  const spot = (id: PlaceId) => goal.set(SPOTS[id][0], 0.4, SPOTS[id][1]);

  /* ---------- labels ---------- */

  const LABEL_HEIGHT: Record<PlaceId, number> = {
    web: 2.6,
    app: 3.1,
    market: 2.5,
    social: 3,
    till: 2.7,
    phone: 2.7,
    intake: 4,
    orders: 4.3,
    stock: 3.7,
    pay: 3.9,
    ship: 3.3,
    stats: 3.9,
    msg: 4.7,
  };
  const point = new THREE.Vector3();
  const toStage = (x: number, y: number, z: number) => {
    point.set(x, y, z).project(camera);
    return [((point.x + 1) / 2) * stage.clientWidth, ((1 - point.y) / 2) * stage.clientHeight];
  };
  type Box = { left: number; top: number; right: number; bottom: number };
  const touches = (a: Box, b: Box, gap = 2) =>
    a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap;
  /** Where each label went last time, from its own place, in widths and heights. It goes back only when there is ample room. */
  const moved = new Map<HTMLElement, [number, number]>();
  // First over its roof, then beside or under that.
  const TRIES: [number, number][] = [
    [0, 0],
    [0, -0.6],
    [0, 0.6],
    [-0.55, 0],
    [0.55, 0],
    [0, 1.1],
    [0, -1.1],
    [-0.55, 0.8],
    [0.55, 0.8],
    [-0.55, -0.8],
    [0.55, -0.8],
  ];
  function placeLabels() {
    if (!labels) return;
    const { clientWidth: w, clientHeight: h } = stage;
    const { mine } = sim;
    const roomy = w >= 640 && h >= LOW;
    const origin = stage.getBoundingClientRect();
    /** What a label must not cover: the buttons and the panel over the town, and the labels before it. */
    const taken: Box[] = [];
    for (const o of controls!.over) {
      const r = o.getBoundingClientRect();
      const box = { left: r.left - origin.left, top: r.top - origin.top, right: r.right - origin.left, bottom: r.bottom - origin.top };
      if (touches(box, { left: 0, top: 0, right: w, bottom: h })) taken.push(box);
    }
    const own = sim.whereIsMine();
    if (own) {
      const [x, y] = toStage(own.pos.x, own.pos.y + (own.at === "van" ? 1.1 : 0), own.pos.z);
      const r = Math.min(13, 7 * zoom.now);
      taken.push({ left: x - r, top: y - r, right: x + r, bottom: y + r });
    }
    const put = (label: HTMLElement, x: number, y: number, wanted: boolean) => {
      const [width, height] = [label.offsetWidth, label.offsetHeight];
      const last = moved.get(label);
      const found =
        wanted &&
        [TRIES[0], last ?? TRIES[0], ...TRIES].find(([dx, dy], i) => {
          const left = Math.max(4, Math.min(w - width - 4, x - width / 2 + dx * width));
          const top = Math.max(4, y - height + dy * height);
          const box = { left, top, right: left + width, bottom: top + height };
          if (box.bottom > h - 2 || taken.some((t) => touches(t, box, !i && last && last !== TRIES[0] ? 8 : 2))) return false;
          taken.push(box);
          label.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
          return true;
        });
      label.style.visibility = found ? "visible" : "hidden";
      if (found) moved.set(label, found);
      else moved.delete(label);
    };
    const inside = (x: number, y: number) => x > 0 && x < w && y > 0 && y < h + 20;
    {
      const [x, y] = toStage(HOMES_X - 0.75, 1.5, mine ? HOMES_Z[mine.home] + 1.15 : 0);
      put(labels.you, x, y - 2, !!mine && inside(x, y));
    }
    // The chosen building comes first, then services in trouble, then the rest.
    const weight = (id: PlaceId) => (id === sim.selected ? 8 : 0) + (isService(id) ? 4 : 0) + (sim.places[id].on ? 0 : 2);
    for (const id of [...PLACE_IDS].sort((a, b) => weight(b) - weight(a))) {
      const label = labels.places[id];
      let [x, y] = toStage(SPOTS[id][0], LABEL_HEIGHT[id], SPOTS[id][1]);
      const near = inside(x, y);
      // Beside a source rather than over it, because they stand close together.
      if (!isService(id) && roomy) {
        x -= label.offsetWidth / 2 + 14 * zoom.now;
        y += 30 * zoom.now;
      }
      put(label, x, y - 6, near && (isService(id) || roomy || id === sim.selected));
    }
    const [x, y] = toStage(HOMES_X, 2.7, HOMES_Z[0]);
    put(labels.customers, x, y - 2, roomy && mine?.home !== 0 && inside(x, y));
  }

  /* ---------- pointer ---------- */

  const listeners = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(type: K, run: (e: HTMLElementEventMap[K]) => void) =>
    onPick && canvas.addEventListener(type, run, { signal: listeners.signal });
  let press: { x: number; y: number; angle: number; moved: boolean } | undefined;
  on("pointerdown", (e) => {
    press = { x: e.clientX, y: e.clientY, angle: angle.goal, moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  on("pointermove", (e) => {
    if (!press) return;
    const dx = e.clientX - press.x;
    if (Math.abs(dx) > 5 || Math.abs(e.clientY - press.y) > 5) press.moved = true;
    if (press.moved) angle.goal = Math.max(turns[0], Math.min(turns[1], press.angle - dx * 0.005));
  });
  on("pointerup", (e) => {
    if (press && !press.moved) {
      const r = canvas.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
      const [hit] = ray.intersectObjects(targets);
      if (hit) onPick!(hit.object.userData.id as PlaceId);
    }
    press = undefined;
  });
  on("pointercancel", () => (press = undefined));

  /* ---------- time ---------- */

  // The first screen shows a picture of the finished town before this, so there the buildings already stand.
  let risen = still || !controls ? 9 : 0;
  function rise(dt: number) {
    if (risen >= 9) return;
    risen += dt;
    rising.forEach((g, i) => {
      const t = Math.min(Math.max((risen - i * 0.09) / 0.55, 0), 1);
      // Goes a little past its height, then settles.
      g.scale.y = Math.max(1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, 0.001);
    });
    if (risen > 2.5) risen = 9;
  }

  let slow = 0;
  let last = 0;
  /** A slow device gets fewer pixels first, then no shadows. */
  function keepUp() {
    const now = performance.now();
    const took = now - last;
    last = now;
    slow = took > 34 && took < 500 ? slow + 1 : Math.max(0, slow - 2);
    if (slow <= 50) return;
    slow = 0;
    if (gl.getPixelRatio() > 1) {
      gl.setPixelRatio(1);
      gl.setSize(stage.clientWidth, stage.clientHeight, false);
    } else sun.castShadow = false;
  }

  const resize = new ResizeObserver(fit);
  resize.observe(stage);
  fit();
  // The graphics chip prepares the materials by itself while the page goes on.
  await gl.compileAsync(scene, camera);
  // The first drawing of a thing also sends its shape to the chip, so each one is drawn alone once, before anybody looks.
  const things = scene.children.filter((o) => o.visible && !(o instanceof THREE.Light));
  for (const o of things) o.visible = false;
  for (const o of things) {
    o.visible = true;
    gl.render(scene, camera);
    o.visible = false;
    await breathe();
  }
  for (const o of things) o.visible = true;

  const town: Scene = {
    frame(dt) {
      rise(dt);
      const own = paint(dt);
      moveCamera(dt, own);
      placeLabels();
      gl.render(scene, camera);
      keepUp();
    },
    pose(to) {
      posed = true;
      at.set(to.x, 0.4, to.z);
      zoom.now = to.zoom;
      angle.now = to.angle;
      height = to.height;
      right = to.right;
      shift = to.down;
    },
    top(of) {
      town.pose({ ...of, down: 0 });
      aim();
      const roofs = PLACE_IDS.map((id) => v3(SPOTS[id][0], LABEL_HEIGHT[id], SPOTS[id][1]));
      const seen = [...EDGE, ...roofs].map((p) => p.clone().project(camera)).filter((p) => Math.abs(p.x) < 1.1);
      return Math.max(...seen.map((p) => p.y));
    },
    carry: (now) => void Object.assign(carried, now),
    cheer: (home) => void (sim.joy[home] = 3),
    zoomIn() {
      following = false;
      if (goal.distanceTo(center) < 0.1) spot(sim.selected);
      zoom.goal = Math.min(3, zoom.goal * 1.35);
    },
    zoomOut() {
      following = false;
      zoom.goal = Math.max(1, zoom.goal / 1.35);
      if (zoom.goal < 1.05) goHome();
    },
    home: goHome,
    lookAt(id) {
      if (zoom.goal > 1.05 && !following) spot(id);
    },
    dispose() {
      listeners.abort();
      resize.disconnect();
      sim.onMessage = undefined;
      scene.environment?.dispose();
      darkTexture.dispose();
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const material of [o.material].flat()) material.dispose();
      });
      gl.dispose();
    },
  };
  return town;
}
