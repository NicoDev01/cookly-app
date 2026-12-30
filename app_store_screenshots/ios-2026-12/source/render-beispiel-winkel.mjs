import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SiInstagram, SiFacebook, SiTiktok } from 'react-icons/si'
import { Globe } from 'lucide-react'
// From the repository root: node app_store_screenshots/ios-2026-12/source/render.mjs
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import sharp from 'sharp'
import { shoot } from './capture.mjs'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const output = fileURLToPath(new URL('../beispiel-winkel/', import.meta.url))
const srcDir = fileURLToPath(new URL('./', import.meta.url))
process.chdir(root)
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: existsSync(chromium.executablePath()) ? 'chromium' : 'chrome' })

try {
  const images = await shoot(browser)
  const data = (buf, mime = 'image/png') => `data:${mime};base64,${buf.toString('base64')}`
  const font = data(await readFile('assets/fonts/outfit-latin.woff2'), 'font/woff2')
  const source = file => readFile(join(srcDir, file))
  const salmon = data(await source('plate-salmon.png'))
  const pasta = data(await source('plate-pasta.png'))
  const pancake = data(await readFile('lab/assets/pancakes.webp'), 'image/webp')
  const icon = Component => renderToStaticMarkup(createElement(Component, { size: 37, color: 'white' }))
  const origins = `<div class="sources">
    <i>${icon(SiInstagram)}</i><i>${icon(SiTiktok)}</i><i>${icon(SiFacebook)}</i><i>${icon(Globe)}</i>
    </div>`
  const cookbook = `<div class="cookbook">
    <svg viewBox="0 0 402 217" style="position:absolute;overflow:visible;inset:-16px;width:402px;height:217px" fill="none" stroke="#2f5d46" stroke-linecap="round" stroke-width="4">
      <path d="M1 30V12Q1 1 12 1H30 M372 1H390Q401 1 401 12V30 M401 187V205Q401 216 390 216H372 M30 216H12Q1 216 1 205V187"/>
    </svg>
    <div class="photo"><img src="${pancake}"></div>
    <div class="page"><b>Pancakes mit<br>Blaubeeren</b>
      <p>200 g Mehl<br>300 ml Milch<br>2 Eier<br>125 g Blaubeeren</p>
      Den Teig glatt rühren. Goldbraun backen und mit den Beeren servieren.
    </div>
  </div>`
  const lift = (buf, x, y, w, radius = 99, pad = 0, color = '#eff2f5') =>
    `<div class="lift" style="left:${x}px;top:${y}px;width:${w}px;border-radius:${radius}px;padding:${pad}px;background:${pad ? color : 'transparent'}">
      <img style="border-radius:${Math.max(0, radius - pad)}px" src="${data(buf)}">
    </div>`
  const { cover, share, recipe, cook, scan, week, list, categories } = images
  // Coordinates use a 440 x 956 point canvas. Each screen keeps the native 400:870 ratio.
  const cards = [
    ['speichern', 'Speichere Rezepte', 'aus Reels & TikToks', cover, 270, 360, ''],
    ['teilen', 'Teilen antippen,', 'Cookly wählen', share, 294, 284,
      origins + lift(share.app, 146, 572, 103, 23, 8, '#f2f2f7')],
    ['zutaten', 'Zutaten & Schritte', 'ohne Abtippen', recipe, 320, 214,
      lift(recipe.fish, 45, 535, 155) + lift(recipe.broccoli, 211, 535, 178) +
      lift(recipe.rice, 21, 591, 204) + lift(recipe.soy, 237, 591, 177) +
      lift(recipe.honey, 37, 647, 137) + lift(recipe.garlic, 186, 647, 209)],
    ['kochmodus', 'Schritt für Schritt', 'mit Timer', cook, 348, 192,
      lift(cook.timer, 20, 307, 400)],
    ['fotografieren', 'Kochbuchseite', 'fotografieren', scan, 267, 379,
      cookbook],
    ['wochenplan', 'Plane deine', 'Woche', week, 320, 214,
      lift(week.day, 32, 488, 376, 23)],
    ['einkaufen', 'Vom Rezept zur', 'Einkaufsliste', list, 396, 304,
      lift(list.group, 11, 684, 418, 22)],
    ['kochbuch', 'Alle Rezepte', 'an einem Ort', categories, 320, 214,
      lift(categories.pasta, 31, 480, 378, 25)]
  ]
  const width = 440 * cards.length
  const doc = `<style>
    @font-face { font-family: Outfit; src: url(${font}); font-weight: 100 900 }
    * { box-sizing:border-box }
    body { margin:0; width:${width}px; height:956px; display:flex; background:#fff; overflow:hidden }
    .backdrop { position:absolute; inset:0; background:
      radial-gradient(ellipse 730px 550px at 460px 820px, #b1c8bb35, transparent),
      radial-gradient(ellipse 900px 615px at 1720px 832px, #b1c8bb27, transparent),
      radial-gradient(ellipse 900px 690px at 3080px 690px, #b1c8bb35, transparent) }
    article { flex:none; width:440px; height:956px; position:relative }
    h1 { margin:0; position:absolute; top:49px; width:100%; text-align:center; font:760 47px/1.055 Outfit; letter-spacing:-1.85px; color:#172720 }
    h1 span { display:block; white-space:nowrap; width:fit-content; margin:auto }
    h1 span+span { color:#2f5d46 }
    img { display:block; width:100% }
    .plate { position:absolute; filter: drop-shadow(0 2px 3px #31231325) drop-shadow(0 18px 17px #402f192a) }
    .phone { position:absolute; border-radius:calc(var(--r) + 8px); padding:2px;
      background:linear-gradient(115deg,#dadbd6,#767776 15%,#dadbd6 33%,#888987 56%,#eee 74%,#a8a9a7);
      box-shadow:0 0 0 1px #232824,0 6px 11px #0f271c18,0 26px 48px -16px #16322450 }
    .glass { background:#151716; padding:6px; border-radius:calc(var(--r) + 6px) }
    .glass img { border-radius:var(--r) }
    .lift,.cookbook,.sources i { position:absolute; box-shadow:0 2px 6px #16281c12,0 12px 22px -6px #14271a38,0 25px 48px -15px #13291e20 }
    .sources { position:absolute; top:184px; left:77px; display:flex; gap:15px }
    .sources i { position:relative; display:grid;place-items:center; width:60px;height:60px; border-radius:17px }
    .sources i:nth-child(1){ background:radial-gradient(circle at 30% 110%,#ffda57 10%,#ff5737 36%,#e91a76 61%,#7836d9 92%) }
    .sources i:nth-child(2){ background:#090909 }
    .sources i:nth-child(2) svg{filter:drop-shadow(1.7px 1.7px #fe2c55) drop-shadow(-1.7px -1.7px #25f4ee)}
    .sources i:nth-child(3){ background:#0866ff }
    .sources i:nth-child(4){ background:#2f5d46 }
    .cookbook { display:flex;top:175px; left:35px;width:370px;height:185px; transform:scale(.82); border-radius:5px; background:#e9e5d9;
      box-shadow:0 3px #d4d6ca,0 5px #fff,0 7px #d5d7cd,0 15px 26px #16271940 }
    .photo,.page { width:50%;height:100%;position:relative; border-radius:4% 12% 2% 2% / 2% 5% 1% 2%; transform-origin:right bottom;transform:skewY(1.3deg); overflow:hidden;box-shadow:0 1px 2px #30271736,0 3px #fff,0 4px #d5cdbd }
    .page { border-radius:12% 4% 2% 2% / 5% 2% 2% 1%;transform-origin:left bottom;transform:skewY(-1.3deg) }
    .cookbook:after { content:'';position:absolute;left:45%;width:10%;height:100%;background:linear-gradient(90deg,transparent,rgba(60,40,20,.17) 49%,rgba(38,27,19,.25) 50%,transparent 80%) }
    .photo img { height:100%; object-fit:cover }
    .photo:after { content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent 79%,#321f0b38) }
    .page { padding:15px 11px 8px 18px; font:10.8px/1.25 Outfit;color:#252621;background:linear-gradient(90deg,#d9d8d1,white 13%,#fffef9) }
    .page b { font: 770 19px/1 Outfit;letter-spacing:-.5px;color:#2f5d46 }
    .page p { margin:8px 0; font-weight:600 }
  </style>
  <div class="backdrop"></div>
  <svg width="${width}" height="956" style="position:absolute;inset:0">
    <ellipse cx="1760" cy="1640" rx="2430" ry="1040" fill="#b1c8bb" transform="rotate(-5 1760 1580)"/>
  </svg>
  <img class="plate" style="left:-94px;top:168px;width:323px" src="${salmon}">
  <img class="plate" style="left:225px;top:201px;width:287px" src="${pasta}">
  ${cards.map(([, line1, line2, shot, w, top, layers], i) => `<article>
    <h1><span>${line1}</span><span>${line2}</span></h1>
    <div class="phone" style="width:${w}px;left:${(440-w)/2}px;top:${top}px;transform:rotate(${[0, -6, 0, 5, -5, 0, 4, 0][i]}deg);--r:${w*.134}px">
      <div class="glass"><img src="${data(shot.screen)}"></div>
    </div>
    ${layers}
  </article>`).join('')}`

  const page = await browser.newPage({ viewport: { width, height: 956 }, deviceScaleFactor: 3 })
  await page.setContent(doc)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(img => img.decode()))
    for (const line of document.querySelectorAll('h1 span')) {
      if (line.offsetWidth > 409) throw Error(line.innerText + ' zu breit')
    }
  })
  // Render once to preserve continuous curves and shadows, crop only after scaling.
  const panorama = await page.screenshot()
  const rgb = () => sharp(panorama).removeAlpha().toColourspace('srgb')
  await rgb().resize(300 * cards.length).png().toFile(join(output, 'uebersicht-winkel.png'))
  for (const [w, h] of [[1206, 2622]]) {
    const dir = join(output, `${w}x${h}`)
    await mkdir(dir, { recursive: true })
    const strip = await rgb().resize(w * cards.length, h, { fit: 'fill' }).png().toBuffer()
    for (const [i, [slug]] of cards.entries()) {
      const file = join(dir, `0${i + 1}-${slug}.png`)
      const info = await sharp(strip).extract({ left: w * i, top: 0, width: w, height: h }).png().toFile(file)
      if (info.width !== w || info.height !== h || info.channels !== 3) throw Error(file)
    }
  }
} finally {
  await browser.close()
}
