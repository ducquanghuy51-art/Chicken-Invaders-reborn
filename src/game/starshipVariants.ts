import * as THREE from 'three';
import { ELEMENT_META } from './salvageData';
import type { HullChassis, ShipLoadout } from './types';

export type StarshipModel = { group: THREE.Group; turbines: THREE.Group[]; core: THREE.Group };

// Shared manufacturing tools. Each hull below has its own silhouette and deck layout.
function workshop() {
  const group = new THREE.Group();
  const turbines: THREE.Group[] = [];
  const core = new THREE.Group();
  const metal = (color: string, roughness = 0.36, metalness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const glow = (color: string, intensity = 1.7) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.3 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  };
  const plate = (points: number[][], z: number, depth: number, material: THREE.Material, bevel = 0.5) => {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
    shape.closePath();
    return add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, steps: 1 }), material, 0, 0, z);
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material, parent: THREE.Object3D = group) =>
    add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
  const mirror = (points: number[][], side: number) => points.map(([x, y]) => [x * side, y]);
  const ring = (x: number, y: number, z: number, radius: number, mat: THREE.Material, parent: THREE.Object3D = group) =>
    add(new THREE.TorusGeometry(radius, 0.55, 6, 28), mat, x, y, z, parent);
  const sphere = (x: number, y: number, z: number, sx: number, sy: number, sz: number, mat: THREE.Material) => {
    const mesh = add(new THREE.SphereGeometry(1, 24, 14), mat, x, y, z);
    mesh.scale.set(sx, sy, sz); return mesh;
  };
  // Cross sections are [y, half-width, bottom z, shoulder z, ridge z].
  const loft = (sections: number[][], materials: THREE.Material[]) => {
    const vertices: number[] = [];
    const section = ([y, w, bottom, shoulder, ridge]: number[]) => [
      [0, y, ridge], [w * 0.72, y, shoulder + (ridge - shoulder) * 0.38],
      [w, y, shoulder], [w * 0.82, y, bottom], [0, y, bottom],
      [-w * 0.82, y, bottom], [-w, y, shoulder], [-w * 0.72, y, shoulder + (ridge - shoulder) * 0.38],
    ];
    const rings = sections.map(section);
    const geo = new THREE.BufferGeometry();
    for (let s = 0; s < rings.length - 1; s++) {
      for (let j = 0; j < 8; j++) {
        const k = (j + 1) % 8;
        const a = rings[s][j], b = rings[s][k], c = rings[s + 1][k], d = rings[s + 1][j];
        const offset = vertices.length / 3;
        for (const p of [a, b, d, b, c, d]) vertices.push(...p);
        geo.addGroup(offset, 6, j === 0 || j === 7 ? 0 : j === 1 || j === 6 ? 1 : 2);
      }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    materials.forEach(m => { m.side = THREE.DoubleSide; });
    const mesh = new THREE.Mesh(geo, materials); group.add(mesh); return mesh;
  };
  const turbine = (x: number, y: number, z: number, radius: number, rim: THREE.Material, luminous: THREE.Material) => {
    const rotor = new THREE.Group(); rotor.position.set(x, y, z); group.add(rotor); turbines.push(rotor);
    ring(0, 0, 0, radius, rim, rotor);
    for (let i = 0; i < 5; i++) {
      const blade = box(0, 0, 0.2, radius * 0.35, radius * 1.65, 0.5, rim, rotor);
      blade.rotation.z = i * Math.PI / 5;
    }
    const hub = add(new THREE.SphereGeometry(radius * 0.28, 12, 8), luminous, 0, 0, 0.5, rotor);
    hub.scale.z = 0.5;
  };
  const reactor = (x: number, y: number, z: number, r: number, rim: THREE.Material, luminous: THREE.Material) => {
    core.position.set(x, y, z); group.add(core);
    ring(0, 0, 0, r, rim, core); ring(0, 0, 0.7, r * 0.72, luminous, core);
    const heart = add(new THREE.SphereGeometry(r * 0.42, 16, 10), luminous, 0, 0, 0.8, core);
    heart.scale.z = 0.55;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      box(Math.cos(a) * r, Math.sin(a) * r, 0.5, 1.2, 1.2, 0.8, rim, core);
    }
  };
  return { group, turbines, core, metal, glow, add, plate, box, mirror, ring, sphere, loft, turbine, reactor };
}

export function buildValkyrie(chassis: HullChassis, loadout: ShipLoadout): StarshipModel {
  const w = workshop();
  const { metal, glow, plate, box, mirror, sphere, loft, turbine, reactor, ring } = w;
  const porcelain = metal('#d5c5a3', 0.28, 0.62);
  const gold = metal('#c98a30', 0.25, 0.85);
  const carbon = metal('#202938', 0.42);
  const graphite = metal('#455263', 0.32);
  const amber = glow('#ffad32');
  const ion = glow('#55dfff');
  const glass = new THREE.MeshPhysicalMaterial({ color: '#214d6d', metalness: 0.65, roughness: 0.13, clearcoat: 1 });
  // Needle fuselage between two forward-swept, separated flight surfaces.
  loft([[43, 0.3, 0, 0.5, 1], [24, 5, -2, 2, 6], [4, 8, -3, 2, 8], [-16, 6, -3, 1, 5], [-25, 3, -2, 0, 2]], [porcelain, gold, carbon]);
  for (const side of [-1, 1]) {
    plate(mirror([[6, 1], [16, 8], [32, 32], [37, 34], [33, 8], [22, -18], [8, -14]], side), -2, 2.4, carbon, 0.65);
    plate(mirror([[11, 0], [19, 9], [32, 28], [29, 8], [20, -10]], side), 1, 1.1, porcelain, 0.45);
    plate(mirror([[19, 5], [32, 25], [29, 15], [20, 0]], side), 2.4, 0.35, gold, 0.22);
    plate(mirror([[32, 30], [37, 35], [36, 18], [32, 14]], side), 0, 2, graphite, 0.4);
    box(side * 35, 26, 2.5, 1, 5, 0.7, amber).rotation.z = side * -0.18;
    // Long, narrow nacelles with exposed turbine faces.
    const pod = sphere(side * 22, -9, 1.2, 5.1, 14, 4.8, graphite);
    pod.rotation.z = side * -0.13;
    plate(mirror([[18, -3], [22, 4], [25, -3], [24, -15], [19, -17]], side), 4.1, 0.7, porcelain, 0.35);
    turbine(side * 22, -13, 5.6, 3.1, gold, ion);
    for (let n = 0; n < 4; n++) {
      box(side * (22 + n * 1.6), 4 + n * 2.5, 3, 1, 4.5, 0.5, carbon).rotation.z = side * -0.5;
    }
    const module = side < 0 ? loadout.leftWingModule : loadout.rightWingModule;
    if (module) {
      plate(mirror([[26, 7], [29, 13], [32, 9], [30, -3], [26, -5]], side), 3, 1.2, graphite, 0.3);
      box(side * 28.5, 5, 4.8, 1.4, 5 + module.tier, 0.6, glow(ELEMENT_META[module.element].color));
    }
    plate(mirror([[3, 29], [11, 24], [7, 19], [4, 20]], side), 2.5, 1, gold, 0.3);
  }
  sphere(0, 17, 6.5, 4.4, 14, 3.1, carbon);
  sphere(0, 18, 7.6, 3.5, 12, 3, glass);
  box(0, 14, 10.4, 6, 0.75, 0.5, gold);
  box(0, 33, 4.3, 1.2, 9, 0.8, glow(ELEMENT_META[loadout.primaryWeapon.element].color));
  ring(0, -3, 7.1, 3.6, gold);
  reactor(0, -11, 5.9, 4.8, gold, glow(loadout.reactorCore ? ELEMENT_META[loadout.reactorCore.element].color : chassis.primaryColor));
  return { group: w.group, turbines: w.turbines, core: w.core };
}

export function buildTitan(chassis: HullChassis, loadout: ShipLoadout): StarshipModel {
  const w = workshop();
  const { metal, glow, plate, box, mirror, sphere, loft, turbine, reactor, ring } = w;
  const armor = metal('#405d55', 0.46, 0.68);
  const slab = metal('#62766b', 0.4, 0.72);
  const edge = metal('#222e31', 0.5);
  const bronze = metal('#a6874d', 0.32, 0.84);
  const jade = glow('#36e6aa', 1.8);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#164d53', metalness: 0.66, roughness: 0.16, clearcoat: 1 });
  // Broad, blunt citadel hull with stepped armor and three independent drives.
  loft([[31, 11, -3, 2, 6], [22, 17, -5, 3, 10], [0, 19, -6, 3, 11], [-21, 16, -5, 2, 8], [-29, 10, -4, 1, 4]], [slab, armor, edge]);
  for (const side of [-1, 1]) {
    plate(mirror([[13, 17], [32, 17], [43, 8], [44, -19], [35, -25], [14, -21]], side), -5, 5, edge, 1);
    plate(mirror([[19, 15], [31, 15], [40, 7], [40, -5], [20, -4]], side), 0.7, 2.4, slab, 0.75);
    plate(mirror([[20, -6], [40, -7], [40, -17], [34, -21], [19, -18]], side), 0.7, 2.1, armor, 0.7);
    for (let n = 0; n < 3; n++) {
      const stripe = box(side * (29 + n * 3.2), 9, 4.1, 1.3, 5.5, 0.55, bronze);
      stripe.rotation.z = side * -0.55;
      box(side * (23 + n * 3.6), -13, 3.7, 1.5, 7, 0.6, edge);
    }
    for (const y of [12, -3, -19]) {
      sphere(side * 38, y, 3.6, 0.85, 0.85, 0.55, bronze);
    }
    box(side * 42, -7, 1.1, 1.2, 12, 1, jade);
    const part = side < 0 ? loadout.leftWingModule : loadout.rightWingModule;
    if (part) {
      plate(mirror([[24, 15], [34, 15], [37, 9], [35, 1], [24, 1]], side), 3.7, 1.2, edge, 0.4);
      box(side * 30, 8, 5.7, 6, 1.5 + part.tier * 0.3, 0.6, glow(ELEMENT_META[part.element].color));
    }
    turbine(side * 29, -15, 4.3, 4.2, bronze, jade);
  }
  // Armored bridge and a recessed, segmented viewport.
  plate([[-10, 20], [-7, 27], [7, 27], [10, 20], [8, 7], [-8, 7]], 7, 2.3, edge, 0.65);
  plate([[-7, 20], [-5, 24], [5, 24], [7, 20], [6, 15], [-6, 15]], 10, 0.55, glass, 0.3);
  for (const x of [-3, 0, 3]) box(x, 19.5, 11, 0.65, 8, 0.5, bronze);
  plate([[-8, 29], [8, 29], [9, 32], [-9, 32]], 2, 2, bronze, 0.4);
  box(0, 29.5, 5, 7, 1.3, 0.6, glow(ELEMENT_META[loadout.primaryWeapon.element].color));
  for (const x of [-10, 0, 10]) {
    box(x, -24, 1, 7, 10, 5, edge);
    box(x, -28, 3.8, 5, 1.6, 1, jade);
  }
  ring(0, -6, 11, 8, bronze);
  reactor(0, -11, 10.4, 6.2, bronze, glow(loadout.reactorCore ? ELEMENT_META[loadout.reactorCore.element].color : chassis.primaryColor, 2.4));
  return { group: w.group, turbines: w.turbines, core: w.core };
}
