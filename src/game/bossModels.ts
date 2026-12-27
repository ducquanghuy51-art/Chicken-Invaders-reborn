import * as THREE from 'three';

export type BossKind = 'BOSS_DREADNOUGHT' | 'BOSS_EMPEROR';
export type BossModel = { group: THREE.Group; wings: [THREE.Group, THREE.Group]; stumps: [THREE.Group, THREE.Group]; rotor: THREE.Group; overload: THREE.Group };

/** The two bosses share manufacturing primitives, with separate silhouettes. */
export function buildBoss(kind: BossKind): BossModel {
  const group = new THREE.Group();
  const metal = (color: string, roughness = 0.34, metalness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const luminous = (color: string, intensity = 2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.25 });
  const mesh = (geometry: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    const obj = new THREE.Mesh(geometry, mat); obj.position.set(x, y, z); parent.add(obj); return obj;
  };
  const orb = (x: number, y: number, z: number, sx: number, sy: number, sz: number, mat: THREE.Material, parent: THREE.Object3D = group) => {
    const obj = mesh(new THREE.SphereGeometry(1, 20, 14), mat, x, y, z, parent);
    obj.scale.set(sx, sy, sz); return obj;
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material, parent: THREE.Object3D = group) =>
    mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
  const ring = (x: number, y: number, z: number, r: number, tube: number, mat: THREE.Material, parent: THREE.Object3D = group, segments = 32) =>
    mesh(new THREE.TorusGeometry(r, tube, 6, segments), mat, x, y, z, parent);
  const plate = (points: number[][], z: number, depth: number, mat: THREE.Material, parent: THREE.Object3D = group, bevel = 0.7) => {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
    shape.closePath();
    return mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 }), mat, 0, 0, z, parent);
  };
  const mirror = (points: number[][], side: number) => points.map(([x, y]) => [x * side, y]);
  const ridge = (outline: number[][], z: number, peak: number[], mat: THREE.Material, parent: THREE.Object3D = group) => {
    const positions: number[] = [];
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      positions.push(a[0], a[1], z, b[0], b[1], z, peak[0], peak[1], peak[2]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals(); mat.side = THREE.DoubleSide;
    return mesh(geo, mat, 0, 0, 0, parent);
  };
  const bolt = (x: number, y: number, z: number, mat: THREE.Material, parent: THREE.Object3D = group) =>
    mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.65, 6), mat, x, y, z, parent).rotation.x = Math.PI / 2;
  const dark = metal('#182334', 0.46);
  const inset = metal('#0c1422', 0.6, 0.45);
  const emperor = kind === 'BOSS_EMPEROR';
  const wings: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  const stumps: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  const rotor = new THREE.Group();
  if (!emperor) {
    const steel = metal('#586679', 0.4);
    const edge = metal('#8996a5', 0.3);
    const hazard = metal('#c98a31', 0.38);
    const heat = luminous('#ff4829');
    // Industrial fortress: squared pauldrons, heavy brow and exposed furnace.
    orb(0, 0, 0, 26, 29, 14, dark);
    plate([[-24, 12], [-17, 25], [17, 25], [24, 12], [21, -19], [10, -28], [-10, -28], [-21, -19]], 3, 5, steel);
    for (const side of [-1, 1]) {
      plate(mirror([[8, 22], [19, 20], [23, 8], [16, 1], [9, 8]], side), 8, 2, edge);
      const eye = orb(side * 10, 8, 13, 5.8, 3, 2.6, heat);
      eye.rotation.z = side * 0.32;
      box(side * 10, 8, 15.6, 1.1, 4.3, 0.6, inset).rotation.z = side * 0.3;
      plate(mirror([[3, 13], [19, 18], [21, 13], [5, 8]], side), 13, 1.4, dark);
      plate(mirror([[4, 21], [7, 33], [13, 25], [14, 21]], side), 4, 2, steel);
      for (let n = 0; n < 3; n++) {
        const vent = box(side * (15 + n * 2.6), -6, 11, 1.1, 7, 1, inset);
        vent.rotation.z = side * -0.2;
      }
      for (const [x, y] of [[19, 17], [21, -13], [11, -22]]) bolt(side * x, y, 11, edge);
    }
    plate([[-7, 8], [0, 17], [7, 8], [5, -1], [0, -8], [-5, -1]], 13, 3, hazard);
    ridge([[-7, 8], [0, 17], [7, 8], [5, -1], [0, -8], [-5, -1]], 16.2, [0, 5, 22], hazard);
    box(0, -16, 13, 18, 13, 3, inset);
    ring(0, -16, 16, 7.5, 1.1, hazard, group, 6);
    rotor.position.set(0, -16, 17); group.add(rotor);
    for (let i = 0; i < 4; i++) {
      const spoke = box(0, 0, 0, 1.4, 11, 1, heat, rotor); spoke.rotation.z = i * Math.PI / 4;
    }
    orb(0, -16, 18, 3.2, 3.2, 1.6, heat);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1, wing = wings[i], stump = stumps[i];
      wing.position.set(side * 22, 0, 0); group.add(wing);
      stump.position.copy(wing.position); group.add(stump);
      plate(mirror([[0, 15], [24, 14], [32, 6], [30, -15], [7, -19], [0, -10]], side), -5, 6, dark, wing, 1);
      plate(mirror([[4, 12], [23, 11], [28, 4], [26, -11], [8, -14]], side), 1, 3, steel, wing);
      for (let n = 0; n < 3; n++) {
        const cell = box(side * (9 + n * 6), 1, 5, 4, 14, 2, inset, wing);
        cell.rotation.z = side * -0.12;
        box(side * (9 + n * 6), 4, 6.2, 2.5, 3, 0.7, heat, wing);
        box(side * (9 + n * 6), -9, 6.2, 3, 1.5, 0.8, hazard, wing);
        bolt(side * (9 + n * 6), 10, 5.8, edge, wing);
      }
      plate(mirror([[4, -12], [25, -12], [29, -9], [28, -16], [8, -18]], side), 4, 1.5, dark, wing, 0.4);
      for (let n = 0; n < 4; n++) {
        box(side * (9 + n * 4.4), -15, 6.2, 2.1, 1.1, 0.7, heat, wing);
      }
      plate(mirror([[0, 8], [5, 6], [3, -5], [7, -10], [0, -9]], side), 0, 3, dark, stump);
      box(side * 3, 0, 4, 1.4, 7, 1, heat, stump);
    }
  } else {
    const jade = metal('#17644f', 0.25, 0.7);
    const enamel = metal('#379078', 0.23, 0.72);
    const gold = metal('#d7aa4e', 0.23, 0.86);
    const paleGold = metal('#f0d28a', 0.26, 0.8);
    const emerald = luminous('#24e6a4');
    const solar = luminous('#ffcf63', 2.1);
    // Imperial avian helm, faceted emerald shell and floating crown.
    orb(0, 0, 0, 24, 29, 15, jade);
    plate([[-21, 13], [-11, 25], [0, 30], [11, 25], [21, 13], [19, -15], [0, -29], [-19, -15]], 3, 4, jade, group, 1.1);
    for (const side of [-1, 1]) {
      plate(mirror([[2, 21], [14, 23], [22, 12], [18, 4], [6, 8]], side), 10, 2, gold);
      const lens = orb(side * 11, 12, 14, 6.2, 3.5, 2.7, emerald);
      lens.rotation.z = side * 0.35;
      box(side * 11, 12, 16.7, 1.2, 4.6, 0.65, dark).rotation.z = side * 0.25;
      plate(mirror([[2, 17], [17, 24], [21, 19], [6, 13]], side), 15, 1, paleGold);
      plate(mirror([[7, -2], [20, 2], [19, -14], [9, -21]], side), 8, 2, enamel);
      for (let n = 0; n < 3; n++) {
        box(side * (12 + n * 2.2), -8 - n, 11, 1, 5, 0.7, gold).rotation.z = side * -0.3;
      }
      const jewel = mesh(new THREE.OctahedronGeometry(2.1), emerald, side * 17, -2, 12);
      jewel.scale.z = 0.7;
    }
    plate([[-6, 9], [0, 15], [6, 9], [5, 2], [0, -9], [-5, 2]], 15, 3, gold);
    ridge([[-6, 9], [0, 15], [6, 9], [5, 2], [0, -9], [-5, 2]], 18.2, [0, 5, 24], paleGold);
    rotor.position.set(0, -18, 13); group.add(rotor);
    ring(0, 0, 0, 7, 1, gold, rotor, 6);
    ring(0, 0, 0.7, 4.8, 0.65, emerald, rotor, 6);
    const gem = mesh(new THREE.OctahedronGeometry(3.8), emerald, 0, -18, 16);
    gem.scale.z = 0.7;
    const crown = new THREE.Group(); crown.position.set(0, 27, 9); group.add(crown);
    plate([[-14, 0], [-16, 8], [-8, 4], [-6, 12], [0, 6], [0, 17], [4, 7], [8, 12], [9, 4], [16, 8], [14, 0]], 0, 2, gold, crown, 0.5);
    mesh(new THREE.OctahedronGeometry(2.7), emerald, 0, 7, 3, crown);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1, wing = wings[i], stump = stumps[i];
      wing.position.set(side * 21, 0, 0); group.add(wing);
      stump.position.copy(wing.position); group.add(stump);
      // Separate fan feathers, each with a gilded leading edge.
      for (let n = 0; n < 4; n++) {
        const feather = new THREE.Group(); feather.rotation.z = side * (-0.22 + n * 0.23);
        feather.position.set(side * 2, 7 - n * 5, -n * 0.4); wing.add(feather);
        plate(mirror([[0, 4], [16, 8], [33 - n * 2, 3], [22, -4], [0, -3]], side), 0, 2.2, jade, feather, 0.55);
        plate(mirror([[4, 3], [18, 5], [28 - n * 2, 2], [16, 0]], side), 2.5, 0.65, gold, feather, 0.25);
        box(side * (23 - n), 2, 3.7, 3, 1, 0.7, solar, feather);
        const etch = box(side * (14 - n), -1, 3.3, 9 - n, 0.55, 0.45, paleGold, feather);
        etch.rotation.z = side * 0.12;
      }
      orb(side * 5, 0, 4, 5, 6, 3, enamel, wing);
      ring(side * 5, 0, 7, 3.5, 0.8, gold, wing, 8);
      plate(mirror([[0, 8], [5, 4], [2, -6], [0, -9]], side), 0, 3, gold, stump);
    }
  }
  // Layered wing emitters: recessed ceramic bore, machined collar and lit coils.
  const emitterMetal = metal(emperor ? '#c69a50' : '#687c91', 0.3, 0.82);
  const emitterLight = luminous(emperor ? '#38efb3' : '#ff653b', 2.2);
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1, wing = wings[i];
    const mount = new THREE.Group(); mount.position.set(side * 16, -9, 7); wing.add(mount);
    const collar = mesh(new THREE.CylinderGeometry(4.1, 4.8, 3.4, 12), emitterMetal, 0, 0, 0, mount);
    collar.rotation.x = Math.PI / 2;
    const bore = mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.8, 12), inset, 0, 0, 2, mount);
    bore.rotation.x = Math.PI / 2;
    ring(0, 0, 2.5, 3.55, 0.55, emitterMetal, mount, 12);
    ring(0, 0, 2.6, 2.25, 0.45, emitterLight, mount, 12);
    orb(0, 0, 2.7, 1.35, 1.35, 0.7, emitterLight, mount);
    for (let n = 0; n < 4; n++) {
      const a = n * Math.PI / 2 + Math.PI / 4;
      bolt(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 1.7, emitterMetal, mount);
    }
  }
  // Exposed cooling vanes open around the reactor in the second phase.
  const overload = new THREE.Group();
  overload.position.set(0, emperor ? -18 : -16, 19.5); group.add(overload);
  const hot = luminous(emperor ? '#ffd36b' : '#ff7b29', 2.3);
  ring(0, 0, 0, 9, 0.65, hot, overload, 6);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const vane = box(Math.cos(a) * 10, Math.sin(a) * 10, 0, 1.6, 3.5, 0.9, hot, overload);
    vane.rotation.z = a - Math.PI / 2;
  }
  overload.visible = false;
  return { group, wings, stumps, rotor, overload };
}
