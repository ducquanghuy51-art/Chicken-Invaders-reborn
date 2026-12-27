import * as THREE from 'three';
import { ELEMENT_META } from './salvageData';
import type { HullChassis, ShipLoadout } from './types';
import { buildTitan, buildValkyrie } from './starshipVariants';
import { addShipMarkings } from './shipMarkings';
import { buildBoss, type BossKind, type BossModel } from './bossModels';

// A single offscreen renderer serves both the arena and the hangar. The game
// remains a 2D simulation; the model is composited at its existing coordinates.
const SIZE = 384;
const EXTENT = 60;
type Model = { group: THREE.Group; turbines: THREE.Group[]; core: THREE.Group };
type Studio = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  models: Map<string, Model>;
  active: Model | null;
  shipFrames: Map<string, HTMLCanvasElement>;
  bossModels: Map<BossKind, BossModel>;
  bossActive: THREE.Group | null;
  bossFrames: Map<string, HTMLCanvasElement>;
};
let studio: Studio | null = null;
let unavailable = false;

function createStudio(): Studio | null {
  if (unavailable || typeof document === 'undefined') return null;
  try {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setSize(SIZE, SIZE, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    const scene = new THREE.Scene();
    // A procedural studio environment gives the metal and canopy broad reflections.
    const environment = document.createElement('canvas');
    environment.width = 512; environment.height = 256;
    const paint = environment.getContext('2d');
    if (paint) {
      const sky = paint.createLinearGradient(0, 0, 0, 256);
      sky.addColorStop(0, '#a9cbe8'); sky.addColorStop(0.42, '#3a506f');
      sky.addColorStop(0.55, '#16243c'); sky.addColorStop(1, '#080e1b');
      paint.fillStyle = sky; paint.fillRect(0, 0, 512, 256);
      for (const [x, y, w, h, color] of [[48, 36, 74, 52, '#e5f5ff'], [310, 72, 28, 85, '#6fd9ff'], [405, 90, 55, 12, '#ffce89']] as const) {
        paint.fillStyle = color; paint.fillRect(x, y, w, h);
      }
      const texture = new THREE.CanvasTexture(environment);
      texture.mapping = THREE.EquirectangularReflectionMapping;
      texture.colorSpace = THREE.SRGBColorSpace;
      scene.environment = texture;
      scene.environmentIntensity = 1.1;
    }
    scene.add(new THREE.HemisphereLight(0xc9e7ff, 0x28324c, 2.1));
    const light = (color: number, intensity: number, x: number, y: number, z: number) => {
      const l = new THREE.DirectionalLight(color, intensity);
      l.position.set(x, y, z);
      scene.add(l);
    };
    light(0xe3f3ff, 3.1, -45, 40, 85);
    light(0x52cfff, 2.0, 60, -20, 35);
    light(0xffb66a, 1.4, -15, -65, 28);
    const camera = new THREE.OrthographicCamera(-EXTENT, EXTENT, EXTENT, -EXTENT, 0.1, 500);
    camera.position.set(0, 0, 180);
    camera.lookAt(0, 0, 0);
    return { renderer, scene, camera, models: new Map(), active: null, shipFrames: new Map(), bossModels: new Map(), bossActive: null, bossFrames: new Map() };
  } catch {
    unavailable = true;
    return null;
  }
}

function buildVanguard(chassis: HullChassis, loadout: ShipLoadout): Model {
  const group = new THREE.Group();
  const turbines: THREE.Group[] = [];
  const core = new THREE.Group();
  const metal = (color: string, roughness = 0.38, metalness = 0.72) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const armor = metal('#465875');
  const lightArmor = metal('#8194ad', 0.29);
  const dark = metal('#17243a', 0.47);
  const trim = metal(chassis.primaryColor, 0.28);
  const alloy = metal('#b3a17c', 0.32, 0.8);
  const accent = new THREE.MeshStandardMaterial({ color: chassis.primaryColor, emissive: chassis.primaryColor, emissiveIntensity: 1.5, roughness: 0.3 });
  const coreColor = loadout.reactorCore ? ELEMENT_META[loadout.reactorCore.element].color : chassis.primaryColor;
  const coreGlow = new THREE.MeshStandardMaterial({ color: coreColor, emissive: coreColor, emissiveIntensity: 2.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#1682ae', metalness: 0.58, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.12 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const plate = (points: number[][], z: number, depth: number, material: THREE.Material, bevel = 0.55) => {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
    shape.closePath();
    return add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1 }), material, 0, 0, z);
  };
  const mirrored = (points: number[][], side: number) => points.map(([x, y]) => [x * side, y]);
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material, parent: THREE.Object3D = group) =>
    add(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent);
  const ring = (x: number, y: number, z: number, r: number, m: THREE.Material, parent: THREE.Object3D = group) =>
    add(new THREE.TorusGeometry(r, 0.65, 6, 32), m, x, y, z, parent);

  const wide = chassis.id === 'TITAN' ? 1.15 : chassis.id === 'VALKYRIE' ? 0.95 : 1;
  const wing = chassis.id === 'VALKYRIE'
    ? [[8, 8], [31, 27], [36, 10], [26, -20], [9, -16]]
    : chassis.id === 'TITAN'
      ? [[8, 12], [35, 4], [38, -13], [26, -23], [8, -17]]
      : [[8, 13], [33, -5], [36, -17], [23, -22], [8, -15]];
  // Vanguard's swept delta has a raised dorsal spine and layered trailing fins.
  for (const side of [-1, 1]) {
    plate(mirrored([[12, -12], [20, -15], [26, -27], [19, -25]], side), -1, 2.2, dark, 0.45);
    plate(mirrored([[16, -15], [20, -17], [23, -23]], side), 1.4, 0.6, trim, 0.2);
    plate(mirrored([[8, 24], [15, 16], [12, 13], [7, 18]], side), 0.5, 1.3, lightArmor, 0.4);
  }
  for (const side of [-1, 1]) {
    plate(mirrored(wing.map(([x, y]) => [x * wide, y]), side), -3, 3, dark, 0.8);
    plate(mirrored([[12, 7], [29 * wide, chassis.id === 'VALKYRIE' ? 20 : -4], [31 * wide, -13], [20, -17], [11, -10]], side), 0.6, 1.3, armor);
    plate(mirrored([[14, 5], [25 * wide, -3], [26 * wide, -7], [15, 0]], side), 2.1, 0.35, trim, 0.2);
    for (let i = 0; i < 4; i++) {
      const vent = box(side * (19 + i * 2.5) * wide, -12 + i * 0.3, 2.5, 1.1, 5.5, 0.6, dark);
      vent.rotation.z = side * -0.3;
    }
    // Layered access panels, fasteners and narrow navigation strips.
    plate(mirrored([[15, 4], [20, 0], [22, -6], [16, -9]], side), 2.5, 0.55, lightArmor, 0.25);
    for (const [rx, ry] of [[16, 2], [19, -5], [28, -15], [33, -15]]) {
      add(new THREE.CylinderGeometry(0.65, 0.65, 0.55, 8), alloy, side * rx, ry, 3.5).rotation.x = Math.PI / 2;
    }
    const nav = box(side * 34 * wide, -13, 1.5, 1.2, 3.5, 0.7, accent);
    nav.rotation.z = side * -0.25;
    for (let n = 0; n < 3; n++) {
      const stripe = box(side * (24 + n * 1.6), -18, 2, 0.65, 2.1, 0.4, alloy);
      stripe.rotation.z = side * -0.45;
    }
    const part = side < 0 ? loadout.leftWingModule : loadout.rightWingModule;
    if (part) {
      const glow = new THREE.MeshStandardMaterial({ color: ELEMENT_META[part.element].color, emissive: ELEMENT_META[part.element].color, emissiveIntensity: 1.4 });
      plate(mirrored([[25, 4], [29, 9], [33, 2], [33, -12], [27, -15]], side), 2.5, 2.1, dark);
      box(side * 29, -3, 5.3, 2.2, 12 + part.tier, 1, glow);
    }
    // Engine nacelles, luminous exhaust mouths and machined collars.
    const engineX = side * (chassis.id === 'TITAN' ? 14 : 10);
    const engine = add(new THREE.CylinderGeometry(4.2, 5.1, 16, 12), armor, engineX, -17, 0);
    engine.rotation.z = side * 0.07;
    const nozzle = add(new THREE.CylinderGeometry(4.8, 4.8, 2.6, 12), dark, engineX, -25, 0);
    nozzle.rotation.z = side * 0.07;
    box(engineX, -24.5, 4.2, 6, 1.5, 1, accent);
    const turbine = new THREE.Group();
    turbine.position.set(engineX, -17, 4.7);
    group.add(turbine);
    turbines.push(turbine);
    ring(0, 0, 0, 2.9, lightArmor, turbine);
    for (let n = 0; n < 4; n++) {
      const blade = box(0, 0, 0.2, 0.75, 4.4, 0.5, trim, turbine);
      blade.rotation.z = n * Math.PI / 4;
    }
  }
  const breadth = chassis.id === 'TITAN' ? 1.2 : chassis.id === 'VALKYRIE' ? 0.86 : 1;
  plate([[0, 40], [9 * breadth, 18], [15 * breadth, -4], [12 * breadth, -22], [0, -25], [-12 * breadth, -22], [-15 * breadth, -4], [-9 * breadth, 18]], -1.5, 3.2, armor, 0.9);
  // Sloped dorsal armor gives the hull a raised, light-catching spine.
  const rim = [[0, 40, 2], [9 * breadth, 18, 2], [15 * breadth, -4, 2], [12 * breadth, -22, 2], [0, -25, 2]];
  for (const side of [-1, 1]) {
    const verts: number[] = [];
    const ridge = [[0, 40, 2.5], [0, 16, 8.5], [0, -4, 9], [0, -22, 5], [0, -25, 2.5]];
    for (let i = 0; i < rim.length - 1; i++) {
      const a = rim[i], b = rim[i + 1], c = ridge[i + 1], d = ridge[i];
      for (const p of (side > 0 ? [a, d, b, b, d, c] : [a, b, d, b, c, d])) verts.push(p[0] * side, p[1], p[2]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    const surface = side < 0 ? lightArmor : armor;
    surface.side = THREE.DoubleSide;
    add(geo, surface);
    plate(mirrored([[8, 14], [12, 3], [10, -8], [8, 0]], side), 5.1, 0.4, trim, 0.2);
    for (let n = 0; n < 3; n++) {
      const vent = box(side * (9.4 + n * 0.65) * breadth, -10 - n * 1.5, 5.4, 2.4, 0.55, 0.45, dark);
      vent.rotation.z = side * 0.4;
    }
  }
  // Canopy frame and tinted canopy, raised above the central armor.
  const canopyFrame = add(new THREE.SphereGeometry(1, 20, 12), dark, 0, 12, 7.1);
  canopyFrame.scale.set(5.8 * breadth, 13, 3.4);
  const canopy = add(new THREE.SphereGeometry(1, 24, 16), glass, 0, 13, 8.5);
  canopy.scale.set(4.7 * breadth, 11.5, 3.2);
  const glint = box(-1.7, 15, 11.3, 0.6, 10, 0.25, lightArmor);
  glint.rotation.z = -0.08;
  // Modular nose array and the exposed reactor assembly.
  const noseGlow = new THREE.MeshStandardMaterial({ color: ELEMENT_META[loadout.primaryWeapon.element].color, emissive: ELEMENT_META[loadout.primaryWeapon.element].color, emissiveIntensity: 1.7 });
  box(0, 31, 4, 3, 10, 2.2, dark);
  box(0, 32, 5.3, 1.3, 6 + loadout.primaryWeapon.tier, 0.7, noseGlow);
  core.position.set(0, -11, 7.5);
  group.add(core);
  ring(0, 0, 0, 6, dark, core);
  ring(0, 0, 0.7, 4.7, coreGlow, core);
  const heart = add(new THREE.SphereGeometry(2.8, 14, 10), coreGlow, 0, 0, 0.6, core);
  heart.scale.z = 0.55;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const tick = box(Math.cos(a) * 5.5, Math.sin(a) * 5.5, 0.8, 1.1, 2.2, 0.8, lightArmor, core);
    tick.rotation.z = a - Math.PI / 2;
  }
  return { group, turbines, core };
}

function buildModel(chassis: HullChassis, loadout: ShipLoadout): Model {
  const model = chassis.id === 'VALKYRIE' ? buildValkyrie(chassis, loadout)
    : chassis.id === 'TITAN' ? buildTitan(chassis, loadout) : buildVanguard(chassis, loadout);
  addShipMarkings(model.group, chassis.id);
  return model;
}

function disposeModel(model: Model) {
  const materials = new Set<THREE.Material>();
  model.group.traverse(obj => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m: THREE.Material) => materials.add(m));
    }
  });
  materials.forEach(m => {
    if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
    m.dispose();
  });
}

export function renderShipModel(chassis: HullChassis, loadout: ShipLoadout, time: number, bank: number, overdrive: boolean): HTMLCanvasElement | null {
  if (!studio) studio = createStudio();
  if (!studio || studio.renderer.getContext().isContextLost()) return null;
  try {
    const key = [chassis.id, chassis.primaryColor, ...Object.values(loadout).map(p => p ? `${p.element}:${p.tier}` : '-')].join('|');
    const phaseIndex = Math.floor(time * 8) % 8;
    const bankStep = Math.max(-4, Math.min(4, Math.round(bank / .07)));
    const frame = `${key}:${phaseIndex}:${bankStep}:${overdrive}`;
    const cached = studio.shipFrames.get(frame);
    if (cached) {
      studio.shipFrames.delete(frame); studio.shipFrames.set(frame, cached);
      return cached;
    }
    let model = studio.models.get(key);
    if (!model) {
      if (studio.models.size >= 6) {
        const oldest = studio.models.entries().next().value as [string, Model] | undefined;
        if (oldest) {
          studio.scene.remove(oldest[1].group);
          disposeModel(oldest[1]);
          studio.models.delete(oldest[0]);
        }
      }
      model = buildModel(chassis, loadout);
      studio.models.set(key, model);
    }
    if (studio.bossActive) {
      studio.scene.remove(studio.bossActive);
      studio.bossActive = null;
    }
    if (studio.active) studio.scene.remove(studio.active.group);
    studio.scene.add(model.group);
    studio.active = model;
    const agility = chassis.id === 'VALKYRIE' ? 2.1 : chassis.id === 'TITAN' ? 0.9 : 1.6;
    const phase = phaseIndex / 8 * Math.PI * 2;
    const poseBank = bankStep * .07;
    model.group.rotation.set(-0.22 + Math.sin(phase) * 0.025, poseBank * agility, poseBank * -0.2);
    model.turbines.forEach(t => { t.rotation.z = phase * (overdrive ? 3 : 1); });
    model.core.rotation.z = phase * (overdrive ? 2 : 1);
    studio.renderer.render(studio.scene, studio.camera);
    const image = document.createElement('canvas'); image.width = SIZE; image.height = SIZE;
    const ctx = image.getContext('2d'); if (!ctx) return null;
    ctx.drawImage(studio.renderer.domElement, 0, 0);
    if (studio.shipFrames.size >= 24) {
      const oldest = studio.shipFrames.keys().next().value;
      if (oldest !== undefined) studio.shipFrames.delete(oldest);
    }
    studio.shipFrames.set(frame, image);
    return image;
  } catch {
    return null;
  }
}

/** Cache a short animation loop to avoid rendering the full boss mesh every frame. */
export function renderBossModel(kind: BossKind, time: number, leftAlive: boolean, rightAlive: boolean, enraged: boolean): HTMLCanvasElement | null {
  if (!studio) studio = createStudio();
  if (!studio || studio.renderer.getContext().isContextLost()) return null;
  try {
    const frameIndex = Math.floor(time * 12) % 24;
    const frame = `${kind}:${frameIndex}:${leftAlive}:${rightAlive}:${enraged}`;
    const cached = studio.bossFrames.get(frame);
    if (cached) {
      studio.bossFrames.delete(frame); studio.bossFrames.set(frame, cached);
      return cached;
    }
    let model = studio.bossModels.get(kind);
    if (!model) { model = buildBoss(kind); studio.bossModels.set(kind, model); }
    if (studio.active) { studio.scene.remove(studio.active.group); studio.active = null; }
    if (studio.bossActive) studio.scene.remove(studio.bossActive);
    studio.scene.add(model.group); studio.bossActive = model.group;
    model.wings[0].visible = leftAlive; model.wings[1].visible = rightAlive;
    model.stumps[0].visible = !leftAlive; model.stumps[1].visible = !rightAlive;
    const phase = frameIndex / 24 * Math.PI * 2;
    const flap = Math.sin(phase * (enraged ? 4 : 2)) * 0.12;
    model.wings[0].rotation.y = -flap; model.wings[1].rotation.y = flap;
    model.wings[0].rotation.z = flap * 0.25; model.wings[1].rotation.z = -flap * 0.25;
    model.rotor.rotation.z = phase * (enraged ? 3 : 1);
    model.overload.visible = enraged;
    model.overload.rotation.z = -phase;
    model.group.rotation.set(-0.12 + Math.sin(phase) * 0.035, Math.sin(phase) * 0.08, 0);
    studio.renderer.render(studio.scene, studio.camera);
    const image = document.createElement('canvas'); image.width = SIZE; image.height = SIZE;
    const ctx = image.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(studio.renderer.domElement, 0, 0);
    if (studio.bossFrames.size >= 32) {
      const oldest = studio.bossFrames.keys().next().value;
      if (oldest !== undefined) studio.bossFrames.delete(oldest);
    }
    studio.bossFrames.set(frame, image);
    return image;
  } catch { return null; }
}
