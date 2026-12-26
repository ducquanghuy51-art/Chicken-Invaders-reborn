import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const sizes = [
  { name: 'tablet-landscape', width: 1317, height: 823 },
  { name: 'phone-landscape', width: 844, height: 390 },
  { name: 'phone-portrait', width: 390, height: 844 },
];

await mkdir('ui-review', { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const size of sizes) {
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      hasTouch: true,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const shot = async name => {
      await page.waitForTimeout(name === 'game' ? 900 : 250);
      await page.screenshot({ path: 'ui-review/' + size.name + '-' + name + '.png' });
      const overflow = await page.evaluate(() =>
        document.documentElement.scrollWidth > window.innerWidth + 1
      );
      if (overflow) throw new Error(size.name + ': horizontal page overflow on ' + name);
    };
    await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await shot('lobby');

    await page.getByRole('button', { name: 'Cẩm nang', exact: true }).first().click();
    const codex = page.getByRole('dialog', { name: 'Cẩm nang chiến đấu' });
    await codex.waitFor();
    await shot('codex-enemies');
    await codex.getByRole('button', { name: 'Hợp nhất vũ khí' }).click();
    await shot('codex-synergies');
    await codex.getByRole('button', { name: 'Linh kiện', exact: true }).click();
    await shot('codex-parts');
    await codex.getByRole('button', { name: 'Đóng', exact: true }).click();

    await page.getByRole('button', { name: /^Xưởng \(/ }).click();
    const hangar = page.getByRole('dialog', { name: 'Xưởng trang bị' });
    await hangar.waitFor();
    await shot('hangar');
    await hangar.getByRole('button', { name: /Cánh phải/ }).first().click();
    await shot('hangar-slot');
    await hangar.getByRole('button', { name: /^Xem linh kiện/ }).click();
    await shot('hangar-inventory');
    await hangar.getByRole('button', { name: 'Lắp lên tàu' }).first().click();
    const selectedSlot = await hangar.locator('.slot-choice[aria-pressed="true"]').innerText();
    if (selectedSlot.includes('Chưa lắp')) throw new Error(size.name + ': equipment was not installed');
    await hangar.getByRole('button', { name: /^Hợp nhất/ }).click();
    await shot('hangar-fusion');
    await hangar.getByRole('button', { name: /^Cộng hưởng & khung tàu/ }).click();
    await shot('hangar-upgrades');
    await hangar.getByRole('button', { name: 'Đóng xưởng' }).click();
    await page.getByRole('button', { name: /CHƠI NGAY/i }).first().waitFor();

    await page.goto('http://127.0.0.1:4173/?ui-review=wave', { waitUntil: 'networkidle' });
    const result = page.getByRole('dialog', { name: 'Hoàn thành đợt 12' });
    await result.waitFor();
    const upgrade = result.getByRole('button', { name: 'Nâng cấp tàu tại xưởng' });
    await upgrade.waitFor();
    const labelLines = await upgrade.locator('span').evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getClientRects().length;
    });
    if (labelLines !== 1) throw new Error(size.name + ': wrapped result action');
    await shot('wave-summary');

    await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /CHƠI NGAY|TIẾP TỤC/i }).first().click();
    await page.getByRole('button', { name: 'Tạm dừng', exact: true }).waitFor();
    await shot('game');
    await page.getByRole('button', { name: 'Tạm dừng', exact: true }).click();
    const pause = page.getByRole('dialog', { name: 'Tạm dừng' });
    await pause.waitFor();
    await shot('pause');
    await pause.getByRole('button', { name: 'Mở xưởng trang bị' }).click();
    await page.getByRole('dialog', { name: 'Xưởng trang bị' })
      .getByRole('button', { name: 'Đóng xưởng' }).click();
    await page.getByRole('dialog', { name: 'Tạm dừng' }).waitFor();
    if (errors.length) throw new Error(size.name + ': ' + errors.join('; '));
    await context.close();
  }
} finally {
  await browser.close();
}
