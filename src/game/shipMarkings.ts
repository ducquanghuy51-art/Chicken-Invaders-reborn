import * as THREE from 'three';
import type { HullChassisId } from './types';

// Painted markings and recessed panel edges, placed on each hull's own deck.
export function addShipMarkings(group: THREE.Group, id: HullChassisId) {
  const layouts: Record<HullChassisId, { label: string; color: string; marks: number[][]; seams: number[][][] }> = {
    VANGUARD: {
      label: 'V-04', color: '#c4e9ff', marks: [[-21, -4, 4.1, 7], [21, -4, 4.1, 7]],
      seams: [ [[11, 5, 3], [16, -1, 3], [18, -9, 3]], [[-11, 5, 3], [-16, -1, 3], [-18, -9, 3]] ],
    },
    VALKYRIE: {
      label: 'VX-09', color: '#ffdf96', marks: [[-25, 11, 3.3, 7], [25, 11, 3.3, 7]],
      seams: [ [[18, 2, 3], [24, 11, 3], [31, 22, 3]], [[-18, 2, 3], [-24, 11, 3], [-31, 22, 3]] ],
    },
    TITAN: {
      label: 'AEGIS 12', color: '#c9f5d7', marks: [[-29, 1, 4.1, 12], [29, 1, 4.1, 12]],
      seams: [ [[20, 13, 4], [24, 9, 4], [24, 1, 4]], [[-20, 13, 4], [-24, 9, 4], [-24, 1, 4]] ],
    },
  };
  const layout = layouts[id];
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = layout.color;
    ctx.fillRect(8, 8, 14, 4); ctx.fillRect(8, 52, 14, 4);
    ctx.font = 'bold 38px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(layout.label, 137, 33, 215);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const paint = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const [x, y, z, width] of layout.marks) {
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), paint);
      decal.position.set(x, y, z); group.add(decal);
    }
  }
  const seam = new THREE.MeshStandardMaterial({ color: '#182635', roughness: 0.65, metalness: 0.3 });
  for (const path of layout.seams) {
    for (let i = 1; i < path.length; i++) {
      const a = new THREE.Vector3(...path[i - 1] as [number, number, number]);
      const b = new THREE.Vector3(...path[i] as [number, number, number]);
      const delta = b.clone().sub(a);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, delta.length(), 5), seam);
      mesh.position.copy(a).addScaledVector(delta, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
      group.add(mesh);
    }
  }
}
