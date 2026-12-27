// The battlefield is painted once per size. All randomness is seeded so the
// scenery stays stable across frames and between devices.
function hash(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function noise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  let u = x - ix, v = y - iy;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const a = hash(ix, iy), b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

function cloud(x: number, y: number): number {
  return noise(x, y) * 0.53 + noise(x * 2.1 + 17, y * 2.1) * 0.27
    + noise(x * 4.3, y * 4.3 + 31) * 0.14 + noise(x * 8.7 + 9, y * 8.7) * 0.06;
}

function paintDistantMoon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = .64;
  const halo = ctx.createRadialGradient(0, 0, r * .8, 0, 0, r * 1.4);
  halo.addColorStop(0, 'rgba(91,173,215,.2)'); halo.addColorStop(1, 'rgba(91,173,215,0)');
  ctx.fillStyle = halo; ctx.fillRect(-r * 1.4, -r * 1.4, r * 2.8, r * 2.8);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  const rock = ctx.createRadialGradient(-r * .55, -r * .65, r * .05, r * .45, r * .5, r * 1.5);
  rock.addColorStop(0, '#91a4b9'); rock.addColorStop(.35, '#53647f');
  rock.addColorStop(.73, '#202b49'); rock.addColorStop(1, '#0a1429');
  ctx.fillStyle = rock; ctx.fillRect(-r, -r, 2 * r, 2 * r);
  for (let i = 0; i < 19; i++) {
    const cx = (hash(i, 83) * 2 - 1) * r, cy = (hash(i, 91) * 2 - 1) * r;
    const cr = r * (.04 + hash(i, 18) * .17);
    ctx.fillStyle = 'rgba(10,20,40,.24)'; ctx.beginPath(); ctx.ellipse(cx, cy, cr, cr * .66, -.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(163,192,211,.2)'; ctx.lineWidth = .7;
    ctx.beginPath(); ctx.ellipse(cx, cy + cr * .12, cr, cr * .66, -.3, .12, Math.PI * .9); ctx.stroke();
  }
  const shade = ctx.createLinearGradient(-r, -r, r, r);
  shade.addColorStop(.25, 'rgba(4,9,24,0)'); shade.addColorStop(.8, 'rgba(4,9,24,.78)');
  ctx.fillStyle = shade; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
}

function paintDistantWreckage(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.38); ctx.globalAlpha = .48;
  for (let i = 0; i < 9; i++) {
    const px = (hash(i, 120) - .5) * size * 2.8, py = (hash(i, 121) - .5) * size * 1.4;
    const w = size * (.08 + hash(i, 122) * .23), h = w * .48;
    ctx.save(); ctx.translate(px, py); ctx.rotate(hash(i, 123) * 2);
    ctx.fillStyle = '#17273a'; ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w * .5, -h);
    ctx.lineTo(w * .8, -h * .7); ctx.lineTo(w, h * .4); ctx.lineTo(-w * .4, h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#496176'; ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w * .5, -h);
    ctx.lineTo(w * .8, -h * .7); ctx.lineTo(w * .25, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#628398'; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(-w * .5, -h); ctx.lineTo(w * .8, -h * .7); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function paintPlanet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  // Fine, uneven rings are painted behind the globe and again on its near side.
  const rings = (front: boolean) => {
    ctx.save();
    ctx.rotate(-0.28);
    for (let i = 0; i < 19; i++) {
      const rx = r * (1.32 + i * 0.027), ry = rx * 0.25;
      ctx.strokeStyle = `rgba(114, 174, 198, ${0.055 + (i % 4) * 0.027})`;
      ctx.lineWidth = i % 5 === 0 ? 1.6 : 0.7;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };
  rings(false);
  const atmosphere = ctx.createRadialGradient(0, 0, r * 0.88, 0, 0, r * 1.24);
  atmosphere.addColorStop(0, 'rgba(72, 182, 222, 0)');
  atmosphere.addColorStop(0.35, 'rgba(77, 191, 226, 0.28)');
  atmosphere.addColorStop(1, 'rgba(40, 130, 215, 0)');
  ctx.fillStyle = atmosphere;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  const surface = ctx.createRadialGradient(-r * 0.7, -r * 0.65, 0, r * 0.4, r * 0.4, r * 1.65);
  surface.addColorStop(0, '#52849a'); surface.addColorStop(0.32, '#28556e');
  surface.addColorStop(0.68, '#162a45'); surface.addColorStop(1, '#090f25');
  ctx.fillStyle = surface; ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.rotate(-0.22);
  for (let i = 0; i < 44; i++) {
    const y0 = -r + i * r * 2 / 43;
    ctx.strokeStyle = i % 5 === 0 ? 'rgba(146, 193, 202, 0.12)' : 'rgba(8, 25, 49, 0.13)';
    ctx.lineWidth = 1 + hash(i, 12) * 3;
    ctx.beginPath(); ctx.moveTo(-r, y0);
    ctx.bezierCurveTo(-r * 0.35, y0 + r * 0.16, r * 0.35, y0 + r * 0.13, r, y0 - r * 0.04);
    ctx.stroke();
  }
  const shadow = ctx.createLinearGradient(-r, -r, r, r);
  shadow.addColorStop(0, 'rgba(4, 10, 25, 0)'); shadow.addColorStop(0.44, 'rgba(4, 10, 25, 0.08)');
  shadow.addColorStop(0.78, 'rgba(4, 10, 25, 0.72)'); shadow.addColorStop(1, '#060c1b');
  ctx.fillStyle = shadow; ctx.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3);
  ctx.restore();
  ctx.strokeStyle = 'rgba(139, 223, 242, 0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 0.92, Math.PI * 1.75); ctx.stroke();
  rings(true);
  ctx.restore();
}

export function paintBattlefield(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // A low-resolution, domain-warped nebula gives soft clouds without frame cost.
  const field = document.createElement('canvas');
  field.width = 480; field.height = Math.max(1, Math.round(480 * h / w));
  const fctx = field.getContext('2d');
  if (fctx) {
    const pixels = fctx.createImageData(field.width, field.height);
    for (let y = 0; y < field.height; y++) for (let x = 0; x < field.width; x++) {
      const nx = x / field.width, ny = y / field.height;
      const warp = cloud(nx * 3 + 4, ny * 3 + 7);
      const n = cloud(nx * 5.6 + warp * 2.2, ny * 5.1 - warp * 1.7);
      const detail = cloud(nx * 16 + n * 3, ny * 13 + warp * 2);
      const band = Math.exp(-Math.pow((ny - (0.70 - nx * 0.45) + (warp - 0.5) * 0.48) * 3.5, 2));
      const haze = Math.max(0, n - 0.24) * band * (0.62 + detail * 0.85);
      const filament = Math.pow(Math.max(0, 1 - Math.abs(detail - 0.54) * 9), 3) * band * Math.max(0, n - 0.43);
      const violet = Math.max(0, 0.88 - nx) * 1.35;
      const grain = hash(x + 30, y + 41) * 2;
      const p = (y * field.width + x) * 4;
      pixels.data[p] = 6 + haze * (27 + violet * 100) + filament * (28 + violet * 48) + grain;
      pixels.data[p + 1] = 12 + haze * (125 - violet * 39) + filament * 90 + grain;
      pixels.data[p + 2] = 27 + haze * 175 + filament * 110 + grain;
      pixels.data[p + 3] = 255;
    }
    fctx.putImageData(pixels, 0, 0);
    ctx.drawImage(field, 0, 0, w, h);
  } else { ctx.fillStyle = '#080e20'; ctx.fillRect(0, 0, w, h); }

  // Distant fixed stars, with a handful of diffraction spikes.
  for (let i = 0; i < 270; i++) {
    const x = hash(i, 21) * w, y = hash(i, 48) * h;
    const bright = hash(i, 73);
    ctx.fillStyle = `rgba(176, 212, 239, ${0.12 + bright * 0.36})`;
    const s = bright > 0.96 ? 1.7 : 0.55 + bright * 0.55;
    ctx.fillRect(x, y, s, s);
    if (bright > 0.975) {
      ctx.strokeStyle = 'rgba(151, 212, 237, 0.24)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(x - 4, y + 0.8); ctx.lineTo(x + 5, y + 0.8);
      ctx.moveTo(x + 0.8, y - 3); ctx.lineTo(x + 0.8, y + 4); ctx.stroke();
    }
  }
  paintPlanet(ctx, w * 0.91, h * 0.20, Math.min(w, h) * 0.155);
  paintDistantMoon(ctx, w * .075, h * .48, Math.min(w, h) * .038);
  paintDistantWreckage(ctx, w * .075, h * .78, Math.min(w, h) * .032);

  // Edge-only navigation markings leave the central combat lane clear.
  ctx.save(); ctx.strokeStyle = 'rgba(84, 153, 178, 0.16)'; ctx.lineWidth = 1;
  for (let y = 28; y < h; y += 44) {
    for (const side of [0, 1]) {
      const x = side ? w - 9 : 9, d = side ? -1 : 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d * (y % 3 === 0 ? 15 : 7), y); ctx.stroke();
    }
  }
  const vignette = ctx.createRadialGradient(w * 0.5, h * 0.46, h * 0.28, w * 0.5, h * 0.46, w * 0.65);
  vignette.addColorStop(0, 'rgba(3, 7, 18, 0)'); vignette.addColorStop(1, 'rgba(3, 7, 18, 0.47)');
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, w, h); ctx.restore();
}
