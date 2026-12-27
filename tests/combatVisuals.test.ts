import assert from 'node:assert/strict';
import test from 'node:test';
import { drawProjectile } from '../src/game/canvasRenderer';
import { drawCombatImpacts, type ImpactKind } from '../src/game/combatVisuals';
import type { Projectile } from '../src/game/types';

function context() {
  const calls: { name: string; args: unknown[] }[] = [];
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get(_target, name: string) {
      if (name === 'createLinearGradient' || name === 'createRadialGradient') return () => gradient;
      return (...args: unknown[]) => { calls.push({ name, args }); };
    },
    set() { return true; },
  }) as CanvasRenderingContext2D;
  return { ctx, calls };
}

test('enemy shots are drawn at their world position exactly once', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => ({ width: 0, height: 0, getContext: () => context().ctx }) },
  });
  try {
    for (const kind of ['EGG', 'LASER_EGG', 'BOSS_LANCE', 'CRYO_GLOBE', 'FEATHER_MISSILE'] as const) {
      const { ctx, calls } = context();
      const shot: Projectile = {
        id: kind, kind, x: 240, y: 180, vx: 0, vy: 200, radius: 7, damage: 10,
        element: 'LASER', isEnemy: true, pierce: 0, homing: false, chainCount: 0,
        splitOnHit: false, thermalShock: false, color: '#f4c45a',
      };
      drawProjectile(ctx, shot, 1);
      assert.deepEqual(calls.filter(c => c.name === 'translate').map(c => c.args), [[240, 180]]);
      assert.ok(calls.some(c => c.name === 'drawImage'));
    }
  } finally {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else Reflect.deleteProperty(globalThis, 'document');
  }
});

test('all impact styles render with a finite lifetime', () => {
  const kinds: ImpactKind[] = ['feather', 'armor', 'egg', 'shield', 'energy'];
  const { ctx, calls } = context();
  drawCombatImpacts(ctx, kinds.map((kind, i) => ({
    kind, x: i * 30, y: 100, angle: 1, color: '#ff8050', age: .1, life: .32, seed: i + 1,
  })));
  assert.equal(calls.filter(c => c.name === 'translate' && c.args[1] === 100).length, kinds.length);
  assert.ok(calls.some(c => c.name === 'arc'));
});
