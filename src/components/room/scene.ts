// The room, drawn live. No React in here: Room.tsx loads this file only when the room is about to show.
// The furniture, plants, lantern, suitcase, frame, bottles, surfaces and sky are from Poly Haven (CC0): see public/room.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type RoomOptions = {
  /** The apps that have a thing in the room. */
  titles: string[];
  night: boolean;
  /** No easing and nothing that moves by itself. */
  still: boolean;
  /** Shows the name of the thing that is pointed at. */
  label: HTMLElement;
  onNear(title: string | null): void;
  onPick(title: string): void;
  onLock(locked: boolean): void;
};

export type RoomApi = {
  choose(title: string): void;
  setNight(night: boolean): void;
  /** look: stand in the middle and turn to the chosen thing. walk: go around. */
  setMode(mode: "look" | "walk"): void;
  /** While a card is open nothing moves. */
  setPaused(paused: boolean): void;
  /** Draw only while the room is on screen. */
  setActive(active: boolean): void;
  /** The thumb stick of a touch screen, each from -1 to 1. */
  stick(x: number, y: number): void;
  /** Takes the mouse for looking around. False where the browser will not give it: then a drag looks around. */
  lock(): Promise<boolean>;
  dispose(): void;
};

// Metres. The room is 7 wide (x), 6 deep (z) and 2.9 high.
const W = 7, D = 6, H = 2.9;
const EYE = 1.6;
const START = new THREE.Vector3(-0.3, EYE, 0.7);
const REACH = 3.6;

const MODELS = [
  "ClassicConsole_01", "Lantern_01", "book_encyclopedia_set_01", "fancy_picture_frame_01", "mid_century_lounge_chair",
  "modern_wooden_cabinet", "potted_plant_02", "potted_plant_04", "vintage_suitcase", "wine_bottles_01", "wooden_crate_02",
] as const;

type Thing = {
  group: THREE.Group;
  /** Where its name goes, and where the eye turns to. */
  anchor: THREE.Vector3;
  /** What it does when it is used, from 0 to 1. */
  act?: (amount: number) => void;
  on: boolean;
  amount: number;
  materials: THREE.MeshStandardMaterial[];
};

const std = (color: number, roughness = 0.7, metalness = 0, more: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });

/** A box with its edges eased, so they catch the light as real ones do. */
function box(parent: THREE.Object3D, w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0) {
  const least = Math.min(w, h, d);
  const geometry = least >= 0.012 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(0.006, least / 3)) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** A plain box, for walls: its faces take a repeated surface. */
function slab(parent: THREE.Object3D, w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cyl(parent: THREE.Object3D, top: number, bottom: number, h: number, material: THREE.Material, x = 0, y = 0, z = 0, sides = 32) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, sides), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function ball(parent: THREE.Object3D, r: number, material: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function plane(parent: THREE.Object3D, w: number, h: number, material: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** A picture painted on the spot, for the few surfaces that have no photograph. */
function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const stainedGlass = () =>
  paint(256, 640, (c) => {
    c.fillStyle = "#efe6cf";
    c.fillRect(0, 0, 256, 640);
    const edge = ["#4f9a6b", "#e0913f", "#5b97c4", "#d9c36a"];
    for (let i = 0; i < 16; i++) {
      c.fillStyle = edge[i % edge.length];
      c.fillRect(0, i * 40, 22, 38);
      c.fillRect(234, i * 40, 22, 38);
    }
    for (let i = 0; i < 4; i++) {
      const y = 80 + i * 160;
      c.fillStyle = i % 2 ? "#f2c9a0" : "#f6ddb8";
      c.beginPath();
      c.moveTo(128, y - 78); c.lineTo(226, y); c.lineTo(128, y + 78); c.lineTo(30, y);
      c.closePath();
      c.fill();
      c.fillStyle = i % 2 ? "#c9473d" : "#3f79b5";
      c.beginPath();
      c.moveTo(128, y - 20); c.lineTo(150, y); c.lineTo(128, y + 20); c.lineTo(106, y);
      c.closePath();
      c.fill();
    }
    c.strokeStyle = "#2c2a26";
    c.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const y = 80 + i * 160;
      c.beginPath();
      c.moveTo(128, y - 78); c.lineTo(226, y); c.lineTo(128, y + 78); c.lineTo(30, y); c.closePath();
      c.moveTo(128, y - 20); c.lineTo(150, y); c.lineTo(128, y + 20); c.lineTo(106, y); c.closePath();
      c.moveTo(22, y); c.lineTo(234, y);
      c.stroke();
    }
    c.strokeRect(22, 2, 212, 636);
  });

const sea = () =>
  paint(256, 256, (c) => {
    const water = c.createLinearGradient(0, 0, 0, 256);
    water.addColorStop(0, "#6fc3e0");
    water.addColorStop(1, "#14507c");
    c.fillStyle = water;
    c.fillRect(0, 0, 256, 256);
    c.globalAlpha = 0.16;
    c.fillStyle = "#fff";
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(40 + i * 44, 0); c.lineTo(64 + i * 44, 0); c.lineTo(20 + i * 50, 256); c.lineTo(-10 + i * 50, 256);
      c.fill();
    }
    c.globalAlpha = 0.7;
    c.fillStyle = "#0d3554";
    for (const [x, y] of [[70, 150], [96, 162], [84, 176], [150, 128], [172, 140]]) {
      c.beginPath();
      c.ellipse(x, y, 9, 3.5, 0, 0, Math.PI * 2);
      c.moveTo(x + 8, y); c.lineTo(x + 15, y - 4); c.lineTo(x + 15, y + 4);
      c.fill();
    }
  });

export async function createRoom(canvas: HTMLCanvasElement, options: RoomOptions): Promise<RoomApi> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  // A phone draws fewer pixels: it is the same room, and it stays smooth.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.matchMedia("(pointer: coarse)").matches ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  let dirty = true;
  // Set by the things below when they are used.
  let spin = 0;
  let lightsReady = false;
  const lit = { lantern: 0 };

  // ---------- What is downloaded ----------
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [sky, ...scenes] = await Promise.all([
    new HDRLoader().loadAsync("/room/sky.hdr"),
    ...MODELS.map((name) => gltf.loadAsync(`/room/models/${name}.glb`).then((file) => file.scene)),
  ]);
  const models = Object.fromEntries(MODELS.map((name, i) => [name, scenes[i]])) as Record<(typeof MODELS)[number], THREE.Group>;

  /** A copy of a model, standing on its own origin. */
  function model(name: (typeof MODELS)[number], parent: THREE.Object3D, x = 0, y = 0, z = 0, turn = 0, scale = 1) {
    const copy = models[name].clone(true);
    copy.position.set(x, y, z);
    copy.rotation.y = turn;
    copy.scale.setScalar(scale);
    copy.traverse((child) => { child.castShadow = child.receiveShadow = true; });
    parent.add(copy);
    return copy;
  }

  const scene = new THREE.Scene();
  sky.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(sky).texture;
  scene.background = sky;

  const camera = new THREE.PerspectiveCamera(58, 1.5, 0.05, 60);
  camera.rotation.order = "YXZ";
  camera.position.copy(START);

  const loader = new THREE.TextureLoader();
  const picture = (url: string, colour = true) => {
    const texture = loader.load(url, () => { dirty = true; });
    if (colour) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  };
  /** A photographed surface: colour, roughness and relief, repeated across what it covers. */
  const surface = (name: string, across: number, up: number, more: THREE.MeshStandardMaterialParameters = {}) => {
    const maps = [picture(`/room/tex/${name}-Diffuse.webp`), picture(`/room/tex/${name}-Rough.webp`, false), picture(`/room/tex/${name}-nor_gl.webp`, false)];
    for (const map of maps) {
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(across, up);
    }
    return new THREE.MeshStandardMaterial({ map: maps[0], roughnessMap: maps[1], normalMap: maps[2], ...more });
  };

  // ---------- Materials ----------
  const plaster = surface("beige_wall_001", 3, 1.4, { color: 0xffe9cf });
  const white = std(0xf1ece2, 0.55);
  const walnut = surface("oak_veneer_01", 1, 1, { color: 0xd9b48a });
  const tableWood = surface("wood_table_001", 1, 1);
  const darkWood = std(0x3a2a20, 0.5);
  const brass = std(0xc9a24b, 0.28, 1);
  const iron = std(0x1d1d1f, 0.5, 0.7);
  const green = std(0x3f6b4c, 0.5);
  const cream = std(0xe9e3d3, 0.45);

  // ---------- The shell ----------
  const shell = new THREE.Group();
  scene.add(shell);

  const floor = plane(shell, W, D, surface("herringbone_parquet", 3.5, 3, { envMapIntensity: 0.6 }));
  floor.rotation.x = -Math.PI / 2;
  const ceiling = plane(shell, W, D, std(0xf4efe6, 0.92, 0, { normalMap: picture("/room/tex/white_plaster_02-nor_gl.webp", false) }), 0, H, 0);
  ceiling.rotation.x = Math.PI / 2;
  // A roof, or the sun would come in over the walls.
  slab(shell, W + 0.5, 0.1, D + 0.5, white, 0, H + 0.06, 0);

  // The window is a real hole, so the sun comes in through the shutters.
  const WIN = { x: -0.4, w: 1.3, low: 1.0, high: 2.4 };
  const T = 0.2;
  slab(shell, WIN.x - WIN.w / 2 + W / 2, H, T, plaster, (-W / 2 + WIN.x - WIN.w / 2) / 2, H / 2, -D / 2 - T / 2);
  slab(shell, W / 2 - WIN.x - WIN.w / 2, H, T, plaster, (W / 2 + WIN.x + WIN.w / 2) / 2, H / 2, -D / 2 - T / 2);
  slab(shell, WIN.w, WIN.low, T, plaster, WIN.x, WIN.low / 2, -D / 2 - T / 2);
  slab(shell, WIN.w, H - WIN.high, T, plaster, WIN.x, (H + WIN.high) / 2, -D / 2 - T / 2);
  slab(shell, W, H, T, plaster, 0, H / 2, D / 2 + T / 2);
  slab(shell, T, H, D + 2 * T, plaster, W / 2 + T / 2, H / 2, 0);
  slab(shell, T, H, D + 2 * T, plaster, -W / 2 - T / 2, H / 2, 0);

  // Skirting below and a cornice above, all the way round.
  for (const [w, d, x, z] of [[W, 0.03, 0, -D / 2 + 0.015], [W, 0.03, 0, D / 2 - 0.015], [0.03, D, -W / 2 + 0.015, 0], [0.03, D, W / 2 - 0.015, 0]]) {
    box(shell, w, 0.12, d, white, x, 0.06, z).castShadow = false;
    box(shell, w + (d > 1 ? 0.07 : 0), 0.09, d + (w > 1 ? 0.07 : 0), white, x, H - 0.2, z).castShadow = false;
    box(shell, w + (d > 1 ? 0.15 : 0), 0.1, d + (w > 1 ? 0.15 : 0), white, x, H - 0.09, z).castShadow = false;
  }

  // ---------- Furniture that is not an app ----------
  const furniture = new THREE.Group();
  scene.add(furniture);

  const rug = plane(furniture, 2.6, 1.7, surface("quatrefoil_jacquard_fabric", 3, 2, { color: 0xc98f72 }), 0.2, 0.006, 0.3);
  rug.rotation.x = -Math.PI / 2;

  // The sideboard along the east wall.
  const SIDE = { z: -0.2, length: 2.44, depth: 0.56, top: 0.68 };
  model("modern_wooden_cabinet", furniture, W / 2 - 0.29, 0, SIDE.z, -Math.PI / 2);

  // A lounge chair and a floor lamp by the west wall.
  model("mid_century_lounge_chair", furniture, -2.75, 0, 0.6, Math.PI / 2 - 0.3);
  const lamp = new THREE.Group();
  lamp.position.set(-3.1, 0, 1.45);
  cyl(lamp, 0.16, 0.18, 0.03, iron, 0, 0.015, 0);
  cyl(lamp, 0.012, 0.012, 1.45, brass, 0, 0.75, 0, 10);
  const shade = std(0xf2e2bd, 0.9, 0, { emissive: 0xffc47a, emissiveIntensity: 0, side: THREE.DoubleSide });
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 0.28, 24, 1, true), shade);
  lampShade.position.y = 1.55;
  lamp.add(lampShade);
  const lampLight = new THREE.PointLight(0xffc98a, 0, 6, 1.8);
  lampLight.position.y = 1.5;
  lamp.add(lampLight);
  furniture.add(lamp);

  model("potted_plant_02", furniture, 3.0, 0, 2.45, 0.6, 1.35);

  // ---------- The apps ----------
  const things = new Map<string, Thing>();

  /** A thing against a wall. Inside it, x runs along the wall, y is up and z comes into the room. */
  function onWall(wall: "north" | "east" | "south" | "west", along: number) {
    const group = new THREE.Group();
    if (wall === "north") group.position.set(along, 0, -D / 2);
    if (wall === "south") { group.position.set(along, 0, D / 2); group.rotation.y = Math.PI; }
    if (wall === "east") { group.position.set(W / 2, 0, along); group.rotation.y = -Math.PI / 2; }
    if (wall === "west") { group.position.set(-W / 2, 0, along); group.rotation.y = Math.PI / 2; }
    scene.add(group);
    return group;
  }

  function add(title: string, group: THREE.Group, anchor: [number, number, number], act?: (amount: number) => void) {
    if (!options.titles.includes(title)) {
      group.removeFromParent();
      return;
    }
    group.updateMatrixWorld(true);
    // Its own materials, so that one thing can light up without the others.
    const own = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    group.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !(mesh.material instanceof THREE.MeshStandardMaterial)) return;
      mesh.userData.title = title;
      // What already glows by itself (glass, lamps) stays as it is.
      if (mesh.material.emissive.getHex() !== 0) return;
      if (!own.has(mesh.material)) own.set(mesh.material, mesh.material.clone());
      mesh.material = own.get(mesh.material)!;
    });
    things.set(title, {
      group,
      anchor: group.localToWorld(new THREE.Vector3(...anchor)),
      act,
      on: false,
      amount: 0,
      materials: [...own.values()],
    });
    act?.(0);
  }

  // Vetrata: the door, with stained glass.
  {
    const group = onWall("north", -2.5);
    box(group, 1.1, 2.2, 0.08, walnut, 0, 1.1, 0.04);
    box(group, 0.9, 2.08, 0.05, walnut, 0, 1.06, 0.09);
    const panes = stainedGlass();
    const glass = std(0xffffff, 0.15, 0, { map: panes, emissive: 0xffffff, emissiveMap: panes, emissiveIntensity: 0.35 });
    plane(group, 0.5, 1.25, glass, 0, 1.33, 0.117);
    for (const [w, h, x, y] of [[0.56, 0.03, 0, 1.97], [0.56, 0.03, 0, 0.69], [0.03, 1.31, -0.265, 1.33], [0.03, 1.31, 0.265, 1.33]]) box(group, w, h, 0.02, walnut, x, y, 0.118);
    box(group, 0.62, 0.42, 0.02, walnut, 0, 0.36, 0.12);
    cyl(group, 0.012, 0.012, 0.12, brass, 0.36, 1.05, 0.15, 10).rotation.z = Math.PI / 2;
    cyl(group, 0.03, 0.03, 0.01, brass, 0.4, 1.05, 0.12, 16).rotation.x = Math.PI / 2;
    const glow = new THREE.PointLight(0xffd9a0, 0, 3, 2);
    glow.position.set(0, 1.3, 0.5);
    group.add(glow);
    add("Vetrata", group, [0, 1.35, 0.15], (amount) => {
      glass.emissiveIntensity = 0.35 + amount * 0.9;
      glow.intensity = amount * 2.5;
    });
  }

  // Lanterna: the lantern on its bracket. It is the room's light at night.
  const lantern = { light: new THREE.PointLight(0xffb866, 0, 7, 1.7), glass: std(0xffd9a0, 0.3) };
  {
    const group = onWall("north", -1.75);
    box(group, 0.04, 0.22, 0.03, iron, 0, 2.36, 0.015);
    box(group, 0.025, 0.025, 0.26, iron, 0, 2.44, 0.13);
    cyl(group, 0.004, 0.004, 0.14, iron, 0, 2.37, 0.24, 6);
    const hung = model("Lantern_01", group, 0, 2.01, 0.24);
    hung.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.name.toLowerCase().includes("glass")) return;
      const glass = (mesh.material as THREE.MeshStandardMaterial).clone();
      glass.emissive.set(0xffa94d);
      glass.emissiveIntensity = 0.2;
      mesh.material = lantern.glass = glass;
      mesh.castShadow = false;
    });
    lantern.light.position.set(0, 2.11, 0.3);
    group.add(lantern.light);
    add("Lanterna", group, [0, 2.15, 0.24], (amount) => {
      lit.lantern = amount;
      if (lightsReady) relight();
    });
  }

  // Citofono: the intercom by the door.
  {
    const group = onWall("north", -1.75);
    box(group, 0.11, 0.26, 0.035, cream, 0, 1.38, 0.018);
    const handset = new THREE.Group();
    handset.position.set(-0.022, 1.38, 0.05);
    box(handset, 0.045, 0.24, 0.03, white, 0, 0, 0);
    box(handset, 0.05, 0.05, 0.045, white, 0, 0.095, 0.005);
    box(handset, 0.05, 0.05, 0.045, white, 0, -0.095, 0.005);
    group.add(handset);
    const lampOn = std(0x6b6b6b, 0.4, 0, { emissive: 0x7dff8a, emissiveIntensity: 0 });
    for (let i = 0; i < 3; i++) cyl(group, 0.008, 0.008, 0.01, i ? iron : lampOn, 0.03, 1.44 - i * 0.04, 0.04, 10).rotation.x = Math.PI / 2;
    cyl(group, 0.004, 0.004, 0.2, iron, -0.022, 1.16, 0.045, 6);
    add("Citofono", group, [0, 1.4, 0.06], (amount) => {
      handset.position.z = 0.05 + amount * 0.09;
      handset.rotation.z = amount * 0.5;
      lampOn.emissiveIntensity = amount * 2;
    });
  }

  // Persiana: the window and its shutters.
  {
    const group = onWall("north", WIN.x);
    const mid = (WIN.low + WIN.high) / 2, tall = WIN.high - WIN.low;
    box(group, WIN.w + 0.16, 0.08, 0.05, white, 0, WIN.high + 0.04, 0.025);
    box(group, 0.08, tall, 0.05, white, -WIN.w / 2 - 0.04, mid, 0.025);
    box(group, 0.08, tall, 0.05, white, WIN.w / 2 + 0.04, mid, 0.025);
    box(group, WIN.w + 0.3, 0.05, 0.2, white, 0, WIN.low - 0.025, 0.06);
    const leaves = [-1, 1].map((side) => {
      const hinge = new THREE.Group();
      hinge.position.set((side * WIN.w) / 2, mid, 0.03);
      const width = WIN.w / 2;
      box(hinge, 0.05, tall, 0.035, green, -side * 0.025, 0, 0);
      box(hinge, 0.05, tall, 0.035, green, -side * (width - 0.025), 0, 0);
      for (const y of [-tall / 2 + 0.03, 0, tall / 2 - 0.03]) box(hinge, width - 0.1, 0.06, 0.035, green, -side * (width / 2), y, 0);
      for (let i = 0; i < 13; i++) {
        const slat = box(hinge, width - 0.1, 0.045, 0.008, green, -side * (width / 2), -tall / 2 + 0.11 + i * 0.1 + (i > 5 ? 0.02 : 0), 0);
        slat.rotation.x = -0.75;
      }
      group.add(hinge);
      return { hinge, side };
    });
    add("Persiana", group, [0, mid, 0.2], (amount) => {
      // One leaf is ajar and the other almost closed, until someone opens them.
      leaves[0].hinge.rotation.y = leaves[0].side * (0.5 + amount * 1.0);
      leaves[1].hinge.rotation.y = leaves[1].side * (0.12 + amount * 1.38);
    });
  }

  // Oblò: a porthole, with the sea behind it.
  {
    const group = onWall("north", 1.15);
    const water = sea();
    const glass = std(0xffffff, 0.05, 0, { map: water, emissive: 0xffffff, emissiveMap: water, emissiveIntensity: 0.5 });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.3, 48), glass);
    disc.position.set(0, 1.75, 0.02);
    group.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.055, 24, 64), brass);
    ring.position.set(0, 1.75, 0.04);
    ring.castShadow = true;
    group.add(ring);
    for (let i = 0; i < 8; i++) {
      const turn = (i / 8) * Math.PI * 2;
      cyl(group, 0.014, 0.014, 0.02, brass, Math.cos(turn) * 0.33, 1.75 + Math.sin(turn) * 0.33, 0.095, 8).rotation.x = Math.PI / 2;
    }
    for (const side of [-1, 1]) box(group, 0.07, 0.03, 0.03, brass, side * 0.41, 1.75, 0.04);
    add("Oblò", group, [0, 1.75, 0.1], (amount) => {
      glass.emissiveIntensity = 0.5 + amount * 0.8;
      disc.rotation.z = amount * 0.5;
    });
  }

  // Cornice: a gilded frame, with one of its wallpapers in it.
  {
    const group = onWall("north", 2.55);
    const y = 1.72;
    const frame = model("fancy_picture_frame_01", group, 0, y, 0.005, 0, 2);
    const wave = picture("/cornice-wave.webp");
    wave.flipY = false;
    // The canvas is a little squarer than the picture: show its middle.
    wave.repeat.set(0.84, 1);
    wave.offset.set(0.08, 0);
    frame.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh && mesh.name.toLowerCase().includes("canvas")) mesh.material = std(0xffffff, 0.55, 0, { map: wave });
    });
    add("Cornice", group, [0, y, 0.08], (amount) => { frame.rotation.z = Math.sin(amount * Math.PI) * 0.04; });
  }

  // Mensola: the shelf, with books and a pot.
  {
    const group = onWall("east", -0.9);
    const y = 1.62;
    box(group, 1.5, 0.035, 0.24, tableWood, 0, y, 0.12);
    for (const x of [-0.55, 0.55]) {
      box(group, 0.02, 0.16, 0.02, brass, x, y - 0.09, 0.01);
      box(group, 0.02, 0.02, 0.2, brass, x, y - 0.025, 0.1);
    }
    const books = model("book_encyclopedia_set_01", group, -0.68, y + 0.018, 0.1);
    model("potted_plant_04", group, 0.08, y + 0.018, 0.12);
    add("Mensola", group, [-0.4, y + 0.15, 0.14], (amount) => { books.position.y = y + 0.018 + Math.sin(amount * Math.PI) * 0.04; });
  }

  // Tavolozza: a painter's palette, leaning on the shelf.
  {
    const group = onWall("east", -0.42);
    const board = new THREE.Group();
    board.position.set(0, 1.79, 0.07);
    board.rotation.x = -0.22;
    const shape = new THREE.Shape();
    shape.absellipse(0, 0, 0.2, 0.14, 0, Math.PI * 2);
    const thumb = new THREE.Path();
    thumb.absellipse(0.1, -0.04, 0.03, 0.022, 0, Math.PI * 2);
    shape.holes.push(thumb);
    const wood = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2, curveSegments: 48 }),
      std(0xc99a55, 0.55)
    );
    wood.castShadow = true;
    board.add(wood);
    const paints = [0xd9433b, 0xe8a13a, 0xf2d64b, 0x4f9a6b, 0x3f79b5, 0x7a4fa0, 0xf1efe6];
    paints.forEach((color, i) => {
      const blob = ball(board, 0.026, std(color, 0.25), -0.14 + i * 0.04, 0.06 - Math.abs(i - 3) * 0.022, 0.014);
      blob.scale.z = 0.3;
    });
    group.add(board);
    add("Tavolozza", group, [0, 1.8, 0.1], (amount) => { board.rotation.z = Math.sin(amount * Math.PI) * 0.5; });
  }

  // Vinyl: the turntable on the sideboard, and the sleeve of what is on.
  const record = new THREE.Group();
  {
    const group = onWall("east", 0);
    const top = SIDE.top;
    const cover = picture("/look/label.webp");
    box(group, 0.46, 0.07, 0.36, walnut, 0, top + 0.035, 0.3);
    for (const x of [-0.2, 0.2]) for (const z of [0.15, 0.45]) cyl(group, 0.018, 0.018, 0.012, iron, x, top + 0.004, z, 12);
    cyl(group, 0.16, 0.16, 0.012, std(0xcfcfcf, 0.25, 1), -0.05, top + 0.077, 0.3, 64);
    record.position.set(-0.05, top + 0.087, 0.3);
    cyl(record, 0.15, 0.15, 0.006, std(0x0c0c0c, 0.28), 0, 0, 0, 64);
    const label = new THREE.Mesh(new THREE.CircleGeometry(0.052, 32), std(0xffffff, 0.6, 0, { map: cover }));
    label.rotation.x = -Math.PI / 2;
    label.position.y = 0.004;
    record.add(label);
    cyl(record, 0.004, 0.004, 0.02, std(0xd9d9d9, 0.3, 1), 0, 0.008, 0, 12);
    group.add(record);
    const arm = new THREE.Group();
    arm.position.set(0.17, top + 0.1, 0.19);
    cyl(arm, 0.022, 0.022, 0.03, std(0xd9d9d9, 0.3, 0.9), 0, -0.01, 0, 16);
    const tube = cyl(arm, 0.005, 0.005, 0.24, std(0xe6e6e6, 0.25, 1), 0, 0.012, 0.11, 8);
    tube.rotation.x = Math.PI / 2;
    box(arm, 0.02, 0.012, 0.035, iron, 0, 0.008, 0.235);
    group.add(arm);
    const sleeve = box(group, 0.32, 0.32, 0.006, std(0xffffff, 0.7, 0, { map: cover }), -0.45, top + 0.158, 0.12);
    sleeve.rotation.x = -0.2;
    add("Vinyl", group, [-0.05, top + 0.2, 0.3], (amount) => {
      spin = amount;
      arm.rotation.y = -0.15 - amount * 0.55;
    });
  }

  // Timbro: a rubber stamp, its ink pad and the sheet it stamped.
  {
    const group = onWall("east", 0.72);
    const top = SIDE.top;
    const sheet = plane(group, 0.24, 0.17, std(0xf4efe2, 0.9), 0, top + 0.002, 0.28);
    sheet.rotation.x = -Math.PI / 2;
    const mark = plane(group, 0.07, 0.035, std(0x9b2c2c, 0.9, 0, { transparent: true, opacity: 0 }), -0.05, top + 0.003, 0.3);
    mark.rotation.x = -Math.PI / 2;
    const stamp = new THREE.Group();
    stamp.position.set(0.04, top, 0.26);
    cyl(stamp, 0.03, 0.034, 0.025, darkWood, 0, 0.0125, 0, 24);
    cyl(stamp, 0.012, 0.02, 0.06, std(0x8a4b2a, 0.4), 0, 0.055, 0, 20);
    ball(stamp, 0.026, std(0x8a4b2a, 0.35), 0, 0.105, 0);
    group.add(stamp);
    box(group, 0.13, 0.025, 0.09, std(0x1f2f4a, 0.45), 0.2, top + 0.0125, 0.18);
    add("Timbro", group, [0.04, top + 0.16, 0.26], (amount) => {
      // Up, across to the sheet, down, and back: the mark stays.
      const lift = Math.sin(amount * Math.PI);
      stamp.position.set(0.04 - lift * 0.09, top + lift * 0.07 * (amount < 0.5 ? 1 : 0.6), 0.26 + lift * 0.04);
      (mark.material as THREE.MeshStandardMaterial).opacity = amount > 0.5 ? 0.85 : 0;
    });
  }

  // Valigia: an old suitcase, standing by the wall.
  {
    const group = onWall("west", -1.35);
    const tilt = new THREE.Group();
    tilt.position.set(0, 0, 0.1);
    // The file holds two suitcases side by side: this is the first, moved to the middle.
    const cases = model("vintage_suitcase", tilt, -0.455, 0, 0.14);
    cases.getObjectByName("vintage_suitcase_02_bottom")?.removeFromParent();
    group.add(tilt);
    add("Valigia", group, [0, 0.4, 0.3], (amount) => {
      // Picked up by the handle and put down again.
      const lift = Math.sin(amount * Math.PI);
      tilt.position.y = lift * 0.12;
      tilt.rotation.z = lift * 0.12;
    });
  }

  // Portineria: the doorman's desk, with a bell and the keys behind it.
  {
    const group = onWall("south", 0.6);
    const top = 0.95;
    model("ClassicConsole_01", group, 0, 0, 0.36);
    cyl(group, 0.07, 0.075, 0.012, iron, 0.25, top + 0.006, 0.36, 32);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.06, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), brass);
    dome.position.set(0.25, top + 0.012, 0.36);
    dome.castShadow = true;
    group.add(dome);
    const button = cyl(group, 0.01, 0.01, 0.03, brass, 0.25, top + 0.08, 0.36, 12);
    box(group, 0.7, 0.42, 0.025, darkWood, 0, 1.62, 0.0125);
    const keys: THREE.Object3D[] = [];
    for (let i = 0; i < 8; i++) {
      const x = -0.255 + (i % 4) * 0.17, y = 1.73 - Math.floor(i / 4) * 0.19;
      cyl(group, 0.006, 0.006, 0.03, brass, x, y, 0.035, 8).rotation.x = Math.PI / 2;
      if (i === 2 || i === 5) continue;
      const key = new THREE.Group();
      key.position.set(x, y, 0.045);
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 8, 20), brass);
      bow.position.y = -0.02;
      key.add(bow);
      box(key, 0.006, 0.06, 0.004, brass, 0, -0.066, 0);
      box(key, 0.014, 0.008, 0.004, brass, 0.008, -0.09, 0);
      group.add(key);
      keys.push(key);
    }
    add("Portineria", group, [0, 1.3, 0.3], (amount) => {
      const ring = Math.sin(amount * Math.PI);
      button.position.y = top + 0.08 - ring * 0.012;
      keys.forEach((key, i) => { key.rotation.z = Math.sin(amount * Math.PI * 3 + i) * 0.25 * ring; });
    });
  }

  // Cantina: the hatch to the cellar, and a crate that came up from it.
  {
    const group = new THREE.Group();
    group.position.set(-2.55, 0, 2.2);
    scene.add(group);
    const plank = surface("wood_table_001", 1, 0.3, { color: 0x9a7a5c });
    const hole = plane(group, 0.86, 0.86, std(0x0c0907, 1, 0, { emissive: 0xff9a3d, emissiveIntensity: 0.05 }), 0, 0.004, 0);
    hole.rotation.x = -Math.PI / 2;
    for (const [w, d, x, z] of [[1.0, 0.07, 0, -0.465], [1.0, 0.07, 0, 0.465], [0.07, 0.86, -0.465, 0], [0.07, 0.86, 0.465, 0]]) box(group, w, 0.03, d, plank, x, 0.015, z);
    const lid = new THREE.Group();
    lid.position.set(-0.43, 0.03, 0);
    for (let i = 0; i < 5; i++) box(lid, 0.86, 0.025, 0.165, plank, 0.43, 0.0125, -0.345 + i * 0.1725);
    for (const z of [-0.25, 0.25]) box(lid, 0.8, 0.008, 0.045, iron, 0.43, 0.03, z);
    const pull = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 10, 24), iron);
    pull.rotation.x = Math.PI / 2;
    pull.position.set(0.74, 0.036, 0);
    lid.add(pull);
    group.add(lid);
    const glow = new THREE.PointLight(0xff9a3d, 0, 3, 2);
    glow.position.set(0, 0.2, 0);
    group.add(glow);
    model("wooden_crate_02", group, 1.1, 0.01, 0.45, Math.PI / 2);
    model("wine_bottles_01", group, 0.8, 0.46, 0.45);
    add("Cantina", group, [0, 0.35, 0], (amount) => {
      lid.rotation.z = 0.16 + amount * 1.25;
      glow.intensity = amount * 4;
      (hole.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.05 + amount * 0.5;
    });
  }

  // ---------- Light ----------
  const bounce = new THREE.HemisphereLight(0xfff4e0, 0xcbb294, 1.1);
  scene.add(bounce);
  const sun = new THREE.DirectionalLight(0xfff0d8, 5);
  sun.position.set(-2.4, 5.2, -7.5);
  sun.target.position.set(0.6, 0, 0.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -5;
  sun.shadow.camera.right = 5;
  sun.shadow.camera.top = 5;
  sun.shadow.camera.bottom = -5;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 16;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  // A fill from inside the room, so the walls the sun does not reach are not flat.
  const fill = new THREE.PointLight(0xffe8cc, 6, 12, 1.6);
  fill.position.set(0, 2.55, 0.4);
  // It grounds the furniture the sun does not reach. A phone goes without.
  fill.castShadow = !window.matchMedia("(pointer: coarse)").matches;
  fill.shadow.mapSize.set(1024, 1024);
  fill.shadow.radius = 6;
  fill.shadow.bias = -0.002;
  scene.add(fill);
  // The spot that picks out the chosen thing.
  const spot = new THREE.SpotLight(0xfff1d6, 0, 9, 0.42, 1, 1.2);
  spot.position.set(0, H - 0.1, 0);
  scene.add(spot, spot.target);

  let night = options.night;
  function relight() {
    bounce.intensity = night ? 0.1 : 1.1;
    bounce.color.set(night ? 0x93a7d6 : 0xfff4e0);
    sun.intensity = night ? 0.3 : 5;
    sun.color.set(night ? 0x9db4ff : 0xfff0d8);
    fill.intensity = night ? 0.8 : 5;
    scene.environmentIntensity = night ? 0.04 : 0.45;
    scene.backgroundIntensity = night ? 0.012 : 1;
    renderer.toneMappingExposure = night ? 1.05 : 1.1;
    // At night the lantern and the lamp are on by themselves. Using the lantern turns it the other way.
    const lanternOn = night ? 1 - lit.lantern : lit.lantern;
    lantern.light.intensity = lanternOn * (night ? 9 : 3);
    lantern.glass.emissiveIntensity = 0.2 + lanternOn * 2.2;
    lampLight.intensity = night ? 7 : 0;
    shade.emissiveIntensity = night ? 0.9 : 0;
    dirty = true;
  }
  lightsReady = true;
  relight();

  // ---------- Looking and walking ----------
  let mode: "look" | "walk" = "look";
  let paused = false, active = true, locked = false;
  let chosen = options.titles[0];
  let near: string | null = null;
  let yaw = 0, pitch = 0;
  const stick = { x: 0, y: 0 };
  const held = new Set<string>();
  const pointer = new THREE.Vector2(2, 2);
  const lean = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const targets: THREE.Object3D[] = [];
  things.forEach(({ group }) => targets.push(group));
  // Without the mouse to itself (a touch screen, or a browser that refuses), a drag looks around and a tap uses.
  let free = window.matchMedia("(pointer: coarse)").matches;

  // What is in the way, as left, right, back and front on the floor.
  const solid: [number, number, number, number][] = [
    [W / 2 - SIDE.depth - 0.04, W / 2, SIDE.z - SIDE.length / 2, SIDE.z + SIDE.length / 2],
    [-W / 2, -2.4, 0.1, 1.5],
    [-W / 2, -W / 2 + 0.55, -1.8, -0.9],
    [-0.2, 1.4, D / 2 - 0.65, D / 2],
    [2.65, W / 2, 2.1, D / 2],
    [-2.05, -0.85, 2.35, D / 2],
  ];
  const BODY = 0.3;
  const blocked = (x: number, z: number) =>
    Math.abs(x) > W / 2 - BODY || Math.abs(z) > D / 2 - BODY ||
    solid.some(([left, right, back, front]) => x > left - BODY && x < right + BODY && z > back - BODY && z < front + BODY);

  const turnTo = (title: string) => {
    const to = things.get(title)?.anchor;
    if (!to) return { yaw, pitch };
    const dx = to.x - camera.position.x, dy = to.y - camera.position.y, dz = to.z - camera.position.z;
    return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) * 0.8 };
  };
  ({ yaw, pitch } = turnTo(chosen));

  function aimSpot() {
    const thing = things.get(chosen);
    if (!thing) return;
    spot.target.position.copy(thing.anchor);
    spot.position.set(THREE.MathUtils.clamp(thing.anchor.x * 0.5, -2, 2), H - 0.1, THREE.MathUtils.clamp(thing.anchor.z * 0.5, -1.5, 1.5));
    dirty = true;
  }
  aimSpot();

  function glow(title: string | null, on: boolean) {
    const thing = title ? things.get(title) : null;
    if (!thing) return;
    for (const material of thing.materials) {
      material.emissive.set(on ? 0xffb45e : 0x000000);
      material.emissiveIntensity = on ? 0.08 : 0;
    }
    dirty = true;
  }

  function setNear(title: string | null) {
    if (title === near) return;
    glow(near, false);
    near = title;
    glow(near, true);
    canvas.style.cursor = near && mode === "look" ? "pointer" : "";
    options.onNear(near);
  }

  function find() {
    ray.far = mode === "walk" ? REACH : 20;
    const under = (at: THREE.Vector2) => {
      ray.setFromCamera(at, camera);
      return (ray.intersectObjects(targets, true)[0]?.object.userData.title as string | undefined) ?? null;
    };
    if (mode === "walk" && !free) return setNear(under(MIDDLE));
    // Under the pointer or the finger. In the room, a keyboard has neither: then it is what is straight ahead.
    const pointed = pointer.x > 1 ? null : under(pointer);
    setNear(pointed ?? (mode === "walk" ? under(MIDDLE) : null));
  }

  const MIDDLE = new THREE.Vector2(0, 0);

  function operate(title: string) {
    const thing = things.get(title);
    if (thing?.act) {
      thing.on = !thing.on;
      if (options.still) {
        thing.amount = thing.on ? 1 : 0;
        thing.act(thing.amount);
      }
    }
    dirty = true;
    options.onPick(title);
  }

  // ---------- What the visitor does ----------
  const place = (event: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
  };
  let drag: { id: number; x: number; y: number; moved: number } | null = null;

  const onPointerMove = (event: PointerEvent) => {
    if (mode === "walk" && locked) {
      yaw -= event.movementX * 0.0022;
      pitch = THREE.MathUtils.clamp(pitch - event.movementY * 0.0022, -1.2, 1.2);
      dirty = true;
      return;
    }
    if (drag && event.pointerId === drag.id) {
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      drag.x = event.clientX;
      drag.y = event.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (mode === "walk") {
        yaw -= dx * 0.005;
        pitch = THREE.MathUtils.clamp(pitch - dy * 0.005, -1.2, 1.2);
      }
    }
    place(event);
    if (mode === "look") lean.set(pointer.x, pointer.y);
    dirty = true;
  };
  const onPointerDown = (event: PointerEvent) => {
    place(event);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0 };
  };
  const onPointerUp = (event: PointerEvent) => {
    const tapped = drag && drag.id === event.pointerId && drag.moved < 8;
    drag = null;
    if (!tapped || paused) return;
    if (mode === "walk" && !free && !locked) return void api.lock();
    place(event);
    find();
    if (near) operate(near);
  };
  const onPointerLeave = () => {
    pointer.set(2, 2);
    lean.set(0, 0);
    dirty = true;
  };
  const onLockChange = () => {
    locked = document.pointerLockElement === canvas;
    if (!locked) held.clear();
    options.onLock(locked);
  };
  const moves = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
  const onKeyDown = (event: KeyboardEvent) => {
    if (mode !== "walk" || paused || event.metaKey || event.ctrlKey || event.altKey) return;
    if (moves.includes(event.code)) {
      held.add(event.code);
      event.preventDefault();
    } else if (event.code === "KeyE" && near) {
      event.preventDefault();
      operate(near);
    }
  };
  const onKeyUp = (event: KeyboardEvent) => held.delete(event.code);
  const onBlur = () => held.clear();

  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointerleave", onPointerLeave);
  document.addEventListener("pointerlockchange", onLockChange);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas.parentElement!;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    dirty = true;
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement!);
  resize();

  // ---------- Every frame ----------
  const ease = (from: number, to: number, rate: number, elapsed: number) => from + (to - from) * (1 - Math.exp(-rate * elapsed));
  const angle = (from: number, to: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const spot3 = new THREE.Vector3();
  let frame = 0, before = performance.now();

  function tick(time: number) {
    frame = requestAnimationFrame(tick);
    const elapsed = Math.min(0.05, (time - before) / 1000);
    before = time;
    if (!active) return;

    if (mode === "walk" && !paused) {
      const turn = (held.has("ArrowLeft") ? 1 : 0) - (held.has("ArrowRight") ? 1 : 0);
      if (turn) yaw += turn * 1.9 * elapsed;
      let forward = (held.has("KeyW") || held.has("ArrowUp") ? 1 : 0) - (held.has("KeyS") || held.has("ArrowDown") ? 1 : 0) - stick.y;
      let across = (held.has("KeyD") ? 1 : 0) - (held.has("KeyA") ? 1 : 0) + stick.x;
      const length = Math.hypot(forward, across);
      if (length > 1) { forward /= length; across /= length; }
      if (length > 0.01 || turn) {
        const step = 2.3 * elapsed;
        const x = camera.position.x + (-Math.sin(yaw) * forward + Math.cos(yaw) * across) * step;
        const z = camera.position.z + (-Math.cos(yaw) * forward - Math.sin(yaw) * across) * step;
        // Slide along whatever is in the way.
        if (!blocked(x, camera.position.z)) camera.position.x = x;
        if (!blocked(camera.position.x, z)) camera.position.z = z;
        dirty = true;
      }
      camera.rotation.set(pitch, yaw, 0);
      camera.fov = ease(camera.fov, 72, 6, elapsed);
    } else if (mode === "look") {
      // Back to the middle of the room, turned to the chosen thing, leaning a little with the pointer.
      const want = turnTo(chosen);
      const toYaw = angle(yaw, want.yaw - lean.x * 0.1), toPitch = want.pitch + lean.y * 0.05;
      const rate = options.still ? 1000 : 3.2;
      const settled = Math.abs(toYaw - yaw) < 0.0004 && Math.abs(toPitch - pitch) < 0.0004 && camera.position.distanceToSquared(START) < 1e-6 && Math.abs(camera.fov - 58) < 0.02;
      if (!settled) {
        yaw = ease(yaw, toYaw, rate, elapsed);
        pitch = ease(pitch, toPitch, rate, elapsed);
        camera.position.x = ease(camera.position.x, START.x, rate, elapsed);
        camera.position.z = ease(camera.position.z, START.z, rate, elapsed);
        camera.fov = ease(camera.fov, 58, 6, elapsed);
        dirty = true;
      }
      camera.rotation.set(pitch, yaw, 0);
    }
    if (Math.abs(camera.fov - (mode === "walk" ? 72 : 58)) > 0.02) {
      camera.updateProjectionMatrix();
      dirty = true;
    }

    // The things that were used carry on to where they are going.
    if (!options.still) {
      things.forEach((thing) => {
        const to = thing.on ? 1 : 0;
        if (!thing.act || thing.amount === to) return;
        thing.amount = Math.abs(to - thing.amount) < 0.004 ? to : thing.amount + Math.sign(to - thing.amount) * Math.min(Math.abs(to - thing.amount), elapsed * 1.4);
        thing.act(thing.amount);
        dirty = true;
      });
      if (spin > 0.001) {
        record.rotation.y -= spin * 3.49 * elapsed;
        dirty = true;
      }
    }

    const wanted = things.has(chosen) ? (night ? 5 : 6) : 0;
    if (Math.abs(spot.intensity - wanted) > 0.05) {
      spot.intensity = options.still ? wanted : ease(spot.intensity, wanted, 4, elapsed);
      dirty = true;
    }

    if (!dirty) return;
    dirty = false;
    if (!paused) find();
    renderer.render(scene, camera);

    // The name of the thing in reach.
    const thing = near ? things.get(near) : null;
    const { label } = options;
    if (thing && !paused) {
      label.textContent = near;
      if (mode === "walk" && !free) {
        label.style.transform = "translate(-50%, 1.6rem)";
        label.style.left = "50%";
        label.style.top = "50%";
      } else {
        spot3.copy(thing.anchor).project(camera);
        label.style.left = `${(spot3.x * 0.5 + 0.5) * 100}%`;
        label.style.top = `${(-spot3.y * 0.5 + 0.5) * 100}%`;
        label.style.transform = "translate(-50%, -50%)";
      }
      label.dataset.on = "true";
    } else {
      label.dataset.on = "false";
    }
  }
  frame = requestAnimationFrame(tick);

  const api: RoomApi = {
    choose(title) {
      chosen = title;
      aimSpot();
    },
    setNight(value) {
      night = value;
      relight();
    },
    setMode(next) {
      mode = next;
      held.clear();
      stick.x = stick.y = 0;
      if (next === "walk") lean.set(0, 0);
      else if (document.pointerLockElement === canvas) document.exitPointerLock();
      setNear(null);
      dirty = true;
    },
    setPaused(value) {
      paused = value;
      held.clear();
      if (value) setNear(null);
      dirty = true;
    },
    setActive(value) {
      active = value;
      before = performance.now();
      dirty = true;
    },
    stick(x, y) {
      stick.x = x;
      stick.y = y;
    },
    async lock() {
      if (free) return false;
      try {
        await canvas.requestPointerLock();
        return true;
      } catch {
        free = true;
        return false;
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("pointerlockchange", onLockChange);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      scene.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
          material.dispose();
        }
      });
      pmrem.dispose();
      renderer.dispose();
    },
  };
  return api;
}
