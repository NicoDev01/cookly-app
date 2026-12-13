// npm run check:profile – WebKit und Lab-Testdaten, kein angemeldetes Konto nötig.
import assert from 'node:assert/strict';
import { webkit, devices } from 'playwright';
import { createServer } from 'vite';

const device = devices['iPhone 12 Pro'];
// Das Lab nutzt lokale Testdaten. Für den App-Start braucht der Client trotzdem eine URL.
process.env.VITE_CONVEX_URL = 'http://127.0.0.1:3210';
const browser = await webkit.launch();
const server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: false, open: false } });
try {
  await server.listen();
  const page = await browser.newPage({ ...device, viewport: device.screen, reducedMotion: 'reduce' });
  const lab = server.resolvedUrls.local[0] + '#/lab/';
  await page.goto(lab + 'menu/v1');
  await page.waitForURL(lab + 'menu/v0');
  const menu = page.getByRole('navigation', { name: 'Hauptmenü' });
  const plusButton = page.getByRole('button', { name: 'Rezept hinzufügen', exact: true });
  for (const label of ['Kategorien', 'Favoriten', 'Woche', 'Einkauf', 'Profil']) {
    const link = menu.getByRole('link', { name: label, exact: true });
    await link.tap();
    await menu.locator('[aria-current="page"]').getByText(label, { exact: true }).waitFor();
    assert.ok(page.url().startsWith(lab), label + ' verlässt das Lab');
  }
  await plusButton.tap();
  const dialog = page.getByRole('dialog', { name: 'Rezept hinzufügen' });
  await dialog.waitFor();
  assert.equal(await menu.count(), 0);
  await dialog.getByRole('button', { name: 'Schließen', exact: true }).last().tap();
  await menu.waitFor();
  for (const [name, viewport, inset] of [
    ['iPhone 12 Pro', device.screen, 34],
    ['Schmales Display ohne Home-Indikator', { width: 360, height: 800 }, 0],
  ]) {
    await page.setViewportSize(viewport);
    for (const query of ['', '?plan=pro']) {
      await page.goto(lab + 'profile/v0' + query);
      const scroll = page.locator('[data-tab-scroll="/tabs/profile"]');
      const version = scroll.getByText(/^Version /);
      await version.waitFor();
      await plusButton.waitFor();
      await page.evaluate(async bottom => {
        document.documentElement.style.setProperty('--safe-area-inset-bottom', bottom + 'px');
        await document.fonts.ready;
      }, inset);
      await scroll.evaluate(el => { el.scrollTop = el.scrollHeight; });
      const footer = await version.boundingBox();
      const links = await scroll.getByText('Impressum').boundingBox();
      const nav = await menu.boundingBox();
      const plus = await plusButton.boundingBox();
      const gap = nav.y - (footer.y + footer.height);
      const label = name + (query ? ' Pro' : ' Free');
      assert.ok(gap >= 12 && gap <= 72, label + ' – Abstand zur Menüleiste: ' + gap);
      assert.ok(links.y + links.height <= plus.y || links.x + links.width <= plus.x, label + ' – Plus verdeckt Impressum');
      console.log(label, Math.round(gap), 'px Abstand');
    }
  }
} finally {
  await browser.close();
  await server.close();
}
