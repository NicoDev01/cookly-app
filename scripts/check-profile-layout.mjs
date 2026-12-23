// npm run check:profile – WebKit und Lab-Testdaten, kein angemeldetes Konto nötig.
import assert from 'node:assert/strict';
import { webkit, devices } from 'playwright';
import { createServer } from 'vite';

/** Anteil der Pixel, die sich zwischen zwei Screenshots sichtbar unterscheiden (0 bis 1). */
const visibleDifference = (page, before, after) => page.evaluate(async images => {
  const [a, b] = await Promise.all(images.map(async base64 => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + base64;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height).data;
  }));
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 16) changed++;
  }
  return changed / (a.length / 4);
}, [before.toString('base64'), after.toString('base64')]);

const device = devices['iPhone 12 Pro'];
// Das Lab nutzt lokale Testdaten. Für den App-Start braucht der Client trotzdem eine URL.
process.env.VITE_CONVEX_URL = 'http://127.0.0.1:3210';
const browser = await webkit.launch();
const server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: false, open: false } });
try {
  await server.listen();
  const page = await browser.newPage({ ...device, viewport: device.screen, reducedMotion: 'reduce' });
  const lab = server.resolvedUrls.local[0] + '#/lab/';
  await page.goto(lab + 'menu/v0');
  const menu = page.getByRole('navigation', { name: 'Hauptmenü' });
  const plusButton = page.getByRole('button', { name: 'Rezept hinzufügen', exact: true });
  for (const label of ['Kategorie', 'Favorit', 'Woche', 'Einkauf', 'Profil']) {
    const link = menu.getByRole('link', { name: label, exact: true });
    await link.tap();
    await menu.locator('[aria-current="page"]').getByText(label, { exact: true }).waitFor();
    assert.ok(page.url().startsWith(lab), label + ' verlässt das Lab');
    // Bewegung reduziert: Die Blase muss sofort am aktiven Eintrag stehen. Ein erzwungenes Neuzeichnen darf nichts mehr ändern.
    await page.waitForTimeout(500); // Farbwechsel der Beschriftung (0,25 s) abwarten
    const shown = await menu.screenshot();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.waitForTimeout(200);
    const moved = await visibleDifference(page, shown, await menu.screenshot());
    assert.ok(moved < 0.005, label + ' – Blase hängt einen Schritt hinterher: ' + (moved * 100).toFixed(1) + ' % der Pixel');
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
      const account = await scroll.getByRole('button', { name: 'Mein Account' }).boundingBox();
      const feedback = await scroll.getByRole('button', { name: 'Feedback und Hilfe' }).boundingBox();
      const initialNav = await menu.boundingBox();
      const initialPlus = await plusButton.boundingBox();
      const label = name + (query ? ' Pro' : ' Free');
      assert.ok(feedback.y + feedback.height < initialNav.y, label + ' – Feedback liegt hinter der Menüleiste');
      assert.ok(account.y + account.height <= initialPlus.y || account.x + account.width <= initialPlus.x,
        label + ' – Plus verdeckt Mein Account');
      await scroll.evaluate(el => { el.scrollTop = el.scrollHeight; });
      const footer = await version.boundingBox();
      const links = await scroll.getByText('Impressum').boundingBox();
      const nav = await menu.boundingBox();
      const plus = await plusButton.boundingBox();
      const gap = nav.y - (footer.y + footer.height);
      assert.ok(gap >= 12 && gap <= 72, label + ' – Abstand zur Menüleiste: ' + gap);
      assert.ok(links.y + links.height <= plus.y || links.x + links.width <= plus.x, label + ' – Plus verdeckt Impressum');
      console.log(label, Math.round(gap), 'px Abstand');
    }
  }
  await page.setViewportSize(device.screen);
  await page.goto(lab + 'profile/v0');
  const accountButton = page.getByRole('button', { name: 'Mein Account' });
  await accountButton.focus();
  await page.keyboard.press('Enter');
  const accountSheet = page.getByRole('dialog', { name: 'Mein Account' });
  await accountSheet.waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('role')), 'dialog');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Schließen');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Konto löschen');
  await page.keyboard.press('Escape');
  await accountSheet.waitFor({ state: 'hidden' });
  assert.equal(await accountButton.evaluate(el => document.activeElement === el), true);
  await page.getByRole('button', { name: 'Feedback und Hilfe' }).tap();
  const feedbackSheet = page.getByRole('dialog', { name: 'Sende uns eine Nachricht' });
  await feedbackSheet.waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('role')), 'dialog');
  await feedbackSheet.getByRole('button', { name: 'Schließen' }).tap();
  await feedbackSheet.waitFor({ state: 'hidden' });
  await accountButton.tap();
  await page.getByRole('dialog', { name: 'Mein Account' }).getByRole('button', { name: 'Konto löschen' }).tap();
  await page.getByRole('dialog', { name: 'Mein Account' }).waitFor({ state: 'hidden' });
  const deleteDialog = page.getByRole('dialog', { name: 'Konto löschen?' });
  await deleteDialog.waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Abbrechen');
  await page.keyboard.press('Escape');
  await deleteDialog.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.getElementById('root')?.inert), false);
  await page.goto(lab + 'profile/v0?plan=pro&os=web');
  await page.getByRole('button', { name: 'Mein Account' }).tap();
  await page.getByRole('dialog', { name: 'Mein Account' }).getByRole('button', { name: 'Abo verwalten' }).tap();
  await page.getByRole('dialog', { name: 'Abo verwalten' }).getByRole('button', { name: 'Abo kündigen' }).tap();
  const cancelDialog = page.getByRole('dialog', { name: 'Abo wirklich kündigen?' });
  await cancelDialog.waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Behalten');
  await page.keyboard.press('Escape');
  await cancelDialog.waitFor({ state: 'hidden' });
} finally {
  await browser.close();
  await server.close();
}
