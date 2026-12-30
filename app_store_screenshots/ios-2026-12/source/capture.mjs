import { createServer } from 'vite'
import { devices } from 'playwright'
import sharp from 'sharp'

// Only interact with the local v0 screens. Keep the date fixed for weekly fixtures and timer.
async function capture(context, base, route, select, lifted) {
  const page = await context.newPage()
  try {
    await page.clock.setFixedTime(new Date('2026-12-23T09:41:00+01:00'))
    await page.goto(base + '#/lab/' + route, { waitUntil: 'domcontentloaded' })
    await page.locator('.lab-phone').waitFor({ timeout: 60000 })
    const exact = text => page.getByText(text, { exact: true }).first()
    const wait = async () => {
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].filter(el => el.y < innerHeight && el.src).map(el => el.decode()))
      })
      await page.waitForTimeout(650)
    }
    await wait()
    const pieces = await select(page, exact)
    await wait()
    if (await exact('9:41').count() !== 1) throw Error(route + ' – Statusleiste fehlt')
    const source = await page.screenshot()
    const scale = await page.evaluate(() => window.devicePixelRatio)
    const result = {}
    for (const [id, locator] of Object.entries(pieces)) {
      const box = await locator.boundingBox()
      if (!box || box.y < 0 || box.y + box.height > 870) throw Error('Ausschnitt ' + id)
      if (id === 'group') {
        // Keep the shadows at the edge of the shopping rows.
        box.x -= 8
        box.y -= 8
        box.width += 16
        box.height += 16
      }
      const [left, top, width, height] = [box.x, box.y, box.width, box.height].map(n => Math.round(n * scale))
      result[id] = await sharp(source).extract({ left, top, width, height }).png().toBuffer()
    }
    // Lifted elements must not shine through behind their enlarged copies.
    if (lifted) {
      await lifted(page).evaluateAll(nodes => {
        if (!nodes.length) throw Error('Ausschnitt fehlt')
        for (const el of nodes) {
          // Leave space for the lifted group between its neighbours, retaining the native tab bar.
          if (el.matches('section')) el.style.minHeight = el.querySelector('h2') ? '155px' : '146px'
          if (el.querySelector('[data-target="cookly"]')) {
            el.style.width = '152px'
            el.style.minHeight = '191px'
            el.parentElement.style.alignItems = 'center'
          }
          el.style.setProperty('transition', 'none', 'important')
          el.style.setProperty('visibility', 'hidden', 'important')
          el.style.setProperty('opacity', '0', 'important')
          if (getComputedStyle(el).visibility !== 'hidden') throw Error('Original sichtbar')
        }
      })
    }
    result.screen = await sharp(lifted ? await page.screenshot() : source).resize(1200).png().toBuffer()
    return result
  } finally {
    await page.close()
  }
}

export async function shoot(browser) {
  const server = await createServer({ server: { host: '127.0.0.1', port: 5322, strictPort: false, open: false, hmr: false } })
  try {
    await server.listen()
    const makeContext = deviceScaleFactor => browser.newContext({
      ...devices['iPhone 17 Pro'], viewport: { width: 400, height: 870 }, deviceScaleFactor,
      locale: 'de-DE', timezoneId: 'Europe/Berlin', colorScheme: 'light'
    })
    const standard = await makeContext(4)
    // The timer is enlarged 2.45 times in the 3x composition. Capture small type at 8x.
    const detail = await makeContext(8)
    const take = (route, select, lifted) => {
      const context = /^(social|recipe|shopping|add\/v0\?.*step=photo)/.test(route) ? detail : standard
      return capture(context, server.resolvedUrls.local[0], route, select, lifted)
    }
    const images = {}
    const scroll = (p, y) => p.locator('main').evaluate((el, y) => { el.parentElement.scrollTop = y }, y)
    images.cover = await take('recipe/v0', async p => {
      await scroll(p, 187)
      return {}
    })
    images.share = await take('social/v0?p=instagram&layer=system&os=ios', async p => {
      const tile = p.locator('[data-target="cookly"]').last()
      // Same artwork as public/onboarding/app-icon.png at native App Store resolution.
      await tile.locator('img').evaluate(async img => {
        img.src = '/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'
        await img.decode()
      })
      return { app: tile.locator('..') }
    }, p => p.locator('[data-target="cookly"]').last().locator('..'))
    images.recipe = await take('recipe/v0', async p => {
      await scroll(p, 318)
      const pills = p.locator('main .shadow-neomorphism-pill')
      return { fish: pills.nth(0), broccoli: pills.nth(1), rice: pills.nth(2), soy: pills.nth(3),
        honey: pills.nth(4), garlic: pills.nth(5) }
    }, p => p.locator('main .shadow-neomorphism-pill'))
    images.cook = await take('recipe/v0', async (p, t) => {
      await t('Kochmodus').click()
      for (let n = 0; n < 2; n++) {
        await p.waitForTimeout(650)
        await t('Weiter').click()
      }
      await p.waitForTimeout(650)
      await p.getByLabel('Timer starten: 12 Minuten').click()
      return { timer: p.getByLabel(/Timer pausieren/).locator('..') }
    }, p => p.getByLabel(/Timer pausieren/).locator('..'))
    images.scan = await take('add/v0?os=ios&step=photo', () => ({}))
    images.week = await take('weekly/v0', async (p, t) => {
      await t('Tiramisu').waitFor()
      return { day: t('Glasierter Lachs mit Brokkoli').locator('xpath=ancestor::section') }
    }, p => p.locator('section').filter({ hasText: 'Glasierter Lachs' }))
    images.list = await take('shopping/v0', async (p, t) => {
      await t('Rezepte').click()
      const group = p.locator('section').filter({ hasText: 'Glasierter Lachs' })
      return { group }
    }, p => p.locator('section').filter({ hasText: 'Glasierter Lachs' }))
    images.categories = await take('categories/v0', async (p, t) => {
      await p.locator('img[alt="Pasta Rezept 4"]').waitFor()
      if (await p.locator('img[alt*=" Rezept "]').count() !== 16) throw Error('Kategoriebilder fehlen')
      return { pasta: t('Pasta').locator('../..') }
    }, p => p.getByText('Pasta', { exact: true }).locator('../..'))
    await Promise.all([standard.close(), detail.close()])
    return images
  } finally {
    await server.close()
  }
}
