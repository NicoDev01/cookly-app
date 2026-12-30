// Reproduzierbares Render-Skript für die Cookly iOS App-Store-Screenshots (Runde 4 · Gemini)
// Ausführen aus der Projektwurzel:
//   node app_store_screenshots/ios-2026-12/runde4/gemini/render.mjs
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import sharp from 'sharp'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../../..')
const screensDir = resolve(here, '../screens')

// 402 x 874 CSS px @ 3x = exakt 1206 x 2622 px (kein nachträgliches Umskalieren, maximale Schärfe)
const CARD_W = 402
const CARD_H = 874
const SCALE = 3
const OUT_W = CARD_W * SCALE // 1206
const OUT_H = CARD_H * SCALE // 2622
const CARDS = [
  '01-rezepte',
  '02-teilen',
  '03-zutaten',
  '04-kochmodus',
  '05-quellen',
  '06-wochenplan',
  '07-einkaufen',
  '08-kochbuch',
]
const TOTAL_W = CARD_W * CARDS.length // 3216

const toDataUrl = (buf, mime = 'image/png') => `data:${mime};base64,${buf.toString('base64')}`

async function loadScreen(name) {
  return readFile(join(screensDir, `${name}.png`))
}

async function cropScreen(name, region) {
  return sharp(join(screensDir, `${name}.png`)).extract(region).png().toBuffer()
}

// Entfernt per Außen-Floodfill ausschließlich den hellen Sand-Bodenfleck rund um die
// handgezeichnete Topf-Illustration, ohne die dunkle Kontur oder helle Innenflächen anzutasten.
async function cleanPotMascot(fileName) {
  const filePath = join(root, 'public/onboarding', fileName)
  const { data, info } = await sharp(filePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  const out = Buffer.from(data)
  const visited = new Uint8Array(w * h)
  const queue = new Int32Array(w * h)
  let head = 0
  let tail = 0

  const isExteriorOrPuddle = idx => {
    const p = idx * 4
    const r = out[p], g = out[p + 1], b = out[p + 2], a = out[p + 3]
    if (a < 28) return true
    const minC = Math.min(r, g, b)
    const maxC = Math.max(r, g, b)
    const luma = 0.299 * r + 0.587 * g + 0.114 * b
    return luma > 208 && minC > 175 && (maxC - minC) < 55 && r >= b - 4
  }

  const push = idx => {
    if (!visited[idx] && isExteriorOrPuddle(idx)) {
      visited[idx] = 1
      queue[tail++] = idx
    }
  }

  for (let x = 0; x < w; x++) {
    push(x)
    push((h - 1) * w + x)
  }
  for (let y = 0; y < h; y++) {
    push(y * w)
    push(y * w + (w - 1))
  }

  while (head < tail) {
    const idx = queue[head++]
    const x = idx % w
    const y = (idx - x) / w
    if (x > 0) push(idx - 1)
    if (x < w - 1) push(idx + 1)
    if (y > 0) push(idx - w)
    if (y < h - 1) push(idx + w)
  }

  for (let i = 0; i < w * h; i++) {
    if (visited[i]) {
      out[i * 4 + 3] = 0
    }
  }
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x
      if (visited[idx]) continue
      const touchesRemoved =
        visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w]
      if (!touchesRemoved) continue
      const p = idx * 4
      const luma = 0.299 * out[p] + 0.587 * out[p + 1] + 0.114 * out[p + 2]
      if (luma > 185) {
        out[p + 3] = Math.round(out[p + 3] * 0.35)
      }
    }
  }

  return sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .trim()
    .png()
    .toBuffer()
}

// Alle Quellen parallel laden (ausschließlich echte App-Screens aus runde4/screens/ & pot-*.webp)
const [
  fontLatin,
  fontLatinExt,
  appIconBuf,
  scrHome,
  scrShare,
  scrRecipe,
  scrCook,
  scrAdd,
  scrPlan,
  scrShopping,
  scrBook,
  recipePillsCard,
  cookTimer,
  addBanner,
  planRow,
  shopGroup,
  potHello,
  potBell,
  potAccount,
  potSetup,
] = await Promise.all([
  readFile(join(root, 'assets/fonts/outfit-latin.woff2')),
  readFile(join(root, 'assets/fonts/outfit-latin-ext.woff2')),
  readFile(join(root, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')),
  loadScreen('home'),
  loadScreen('share'),
  loadScreen('recipe'),
  loadScreen('cook'),
  loadScreen('add'),
  loadScreen('plan'),
  loadScreen('shopping'),
  loadScreen('book'),
  // Echter Zutaten-Pills-Block (6 farbige Zutaten auf weißer App-Fläche) aus recipe.png
  cropScreen('recipe', { left: 96, top: 1588, width: 1128, height: 520 }),
  // Echter laufender Timer aus cook.png
  cropScreen('cook', { left: 460, top: 304, width: 680, height: 128 }),
  // Echter dunkler Quellen-Banner aus add.png („Aus Instagram, TikTok, Facebook & Web“)
  cropScreen('add', { left: 80, top: 1984, width: 1440, height: 339 }),
  // Echte hervorgehobene Mittwochs-Zeile aus plan.png (MI 30 · Glasierter Lachs)
  cropScreen('plan', { left: 44, top: 1356, width: 1512, height: 270 }),
  // Echte Rezept-Gruppe aus shopping.png (Glasierter Lachs + 4 Zutaten-Pills, kompakt gerahmt)
  cropScreen('shopping', { left: 52, top: 1524, width: 1196, height: 500 }),
  // Neue Topf-Maskottchen (ausschließlich public/onboarding/pot-*.webp)
  cleanPotMascot('pot-hello.webp'),
  cleanPotMascot('pot-bell.webp'),
  cleanPotMascot('pot-account.webp'),
  cleanPotMascot('pot-setup.webp'),
])

const phoneHtml = (screenBuf, style, extraClass = '') => `
  <div class="phone ${extraClass}" style="${style}">
    <i class="btn btn-action"></i>
    <i class="btn btn-vol1"></i>
    <i class="btn btn-vol2"></i>
    <i class="btn btn-power"></i>
    <div class="phone-glass">
      <img src="${toDataUrl(screenBuf)}" alt="">
    </div>
  </div>
`

// x-Koordinate bezogen auf Screen-Index (0..7)
const sx = (idx, offset) => idx * CARD_W + offset

const html = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<style>
  @font-face {
    font-family: 'Outfit';
    font-style: normal;
    font-weight: 100 900;
    src: url(${toDataUrl(fontLatinExt, 'font/woff2')}) format('woff2');
    unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF;
  }
  @font-face {
    font-family: 'Outfit';
    font-style: normal;
    font-weight: 100 900;
    src: url(${toDataUrl(fontLatin, 'font/woff2')}) format('woff2');
    unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
  }

  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: ${TOTAL_W}px;
    height: ${CARD_H}px;
    overflow: hidden;
    font-family: 'Outfit', sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }

  .stage {
    position: relative;
    width: ${TOTAL_W}px;
    height: ${CARD_H}px;
    overflow: hidden;
    /* Durchlaufende helle Cookly-Leinwand (Onboarding-Salbeinebel #edf3ee + sanftes Licht) */
    background:
      radial-gradient(ellipse 680px 520px at 201px 220px, rgba(255, 253, 246, 0.90), transparent 72%),
      radial-gradient(ellipse 760px 560px at 1407px 760px, rgba(255, 252, 244, 0.92), transparent 70%),
      radial-gradient(ellipse 740px 540px at 2620px 190px, rgba(255, 253, 246, 0.82), transparent 72%),
      linear-gradient(180deg, #f5f7f3 0%, #edf3ee 58%, #f1f5f0 100%);
  }

  .bg-svg {
    position: absolute;
    inset: 0;
    width: ${TOTAL_W}px;
    height: ${CARD_H}px;
    pointer-events: none;
    z-index: 1;
  }

  /* Headlines: extrem knapp, groß, ruhige Agentur-Typografie */
  .headline {
    position: absolute;
    width: ${CARD_W}px;
    padding: 0 20px;
    text-align: center;
    margin: 0;
    font-size: 44px;
    font-weight: 780;
    line-height: 1.04;
    letter-spacing: -0.034em;
    color: #15241b;
    z-index: 30;
  }
  .headline span {
    display: block;
    white-space: nowrap;
    width: fit-content;
    margin: 0 auto;
  }
  .headline .accent {
    color: #2f5d46;
  }

  /* Realistischer, minimalistischer Titan-iPhone-Rahmen */
  .phone {
    position: absolute;
    --r: 39px;
    border-radius: calc(var(--r) + 8.5px);
    padding: 2.5px;
    background: linear-gradient(
      128deg,
      #e2e6e2 0%,
      #8b928d 18%,
      #eef1ee 36%,
      #7c837e 56%,
      #f2f4f2 75%,
      #9ea5a0 100%
    );
    box-shadow:
      0 0 0 0.75px rgba(21, 36, 27, 0.42),
      0 4px 10px rgba(17, 36, 26, 0.08),
      0 20px 40px -12px rgba(17, 36, 26, 0.24),
      0 42px 76px -22px rgba(17, 36, 26, 0.26);
    z-index: 10;
  }
  .phone-glass {
    position: relative;
    background: #101311;
    padding: 6px;
    border-radius: calc(var(--r) + 6px);
    box-shadow: inset 0 0 0 0.75px rgba(255, 255, 255, 0.16);
  }
  .phone-glass img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: var(--r);
  }
  .phone .btn {
    position: absolute;
    display: block;
    width: 2.2px;
    border-radius: 2px;
    background: linear-gradient(180deg, #b8beb9, #7d847f 50%, #cfd4d0);
  }
  .phone .btn-action { left: -2px; top: 17%; height: 3.4%; }
  .phone .btn-vol1 { left: -2px; top: 23.5%; height: 6.4%; }
  .phone .btn-vol2 { left: -2px; top: 31.8%; height: 6.4%; }
  .phone .btn-power { right: -2px; top: 26%; height: 9.8%; }

  /* Telefon 2 gekippt über Screen 2 & 3 */
  .phone-bridge {
    z-index: 12;
    transform-origin: center center;
    transform: rotate(-11.5deg);
    box-shadow:
      0 0 0 0.75px rgba(21, 36, 27, 0.42),
      -8px 18px 34px -8px rgba(17, 36, 26, 0.26),
      -18px 42px 72px -18px rgba(17, 36, 26, 0.28);
  }
  .phone-front {
    z-index: 16;
  }

  /* Telefon 4 hängt von oben herein */
  .phone-top {
    z-index: 14;
    box-shadow:
      0 0 0 0.75px rgba(21, 36, 27, 0.42),
      0 14px 28px -8px rgba(17, 36, 26, 0.20),
      0 34px 64px -18px rgba(17, 36, 26, 0.26);
  }

  /* Hervorgehobene echte App-Features (100 % Original-UI-Ausschnitte) */
  .callout {
    position: absolute;
    z-index: 24;
    box-shadow:
      0 2px 6px rgba(17, 36, 26, 0.08),
      0 14px 28px -8px rgba(17, 36, 26, 0.22),
      0 28px 50px -16px rgba(17, 36, 26, 0.18);
  }
  .callout img {
    display: block;
    width: 100%;
    height: auto;
  }

  /* Screen 2: Hervorgehobene echte Cookly Share-Sheet-Kachel */
  .share-tile {
    width: 88px;
    padding: 9px 9px 8px;
    border-radius: 20px;
    background: rgba(255, 255, 255, 0.97);
    border: 1px solid rgba(47, 93, 70, 0.10);
    text-align: center;
    transform: rotate(-7deg);
  }
  .share-tile img {
    width: 68px;
    height: 68px;
    margin: 0 auto;
    border-radius: 16px;
    box-shadow: 0 4px 10px rgba(232, 135, 58, 0.22);
  }
  .share-tile span {
    display: block;
    margin-top: 5px;
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: #1c2420;
  }

  /* Screen 3: Schwebende echte Zutaten-Karte aus recipe.png (deckt Originale sauber ab) */
  .pills-card {
    border-radius: 22px;
    overflow: hidden;
    background: #ffffff;
    padding: 5px 6px;
    border: 1.5px solid rgba(255, 255, 255, 0.96);
    box-shadow:
      0 4px 10px rgba(17, 36, 26, 0.08),
      0 18px 34px -8px rgba(17, 36, 26, 0.22),
      0 32px 54px -18px rgba(17, 36, 26, 0.16);
  }
  .pills-card img {
    border-radius: 16px;
  }

  /* Screen 4: Hervorgehobener echter laufender Timer aus cook.png */
  .timer-lift {
    border-radius: 999px;
    overflow: hidden;
    background: #f0f2f5;
    padding: 3px;
    border: 1.5px solid rgba(255, 255, 255, 0.96);
    box-shadow:
      0 4px 10px rgba(17, 36, 26, 0.10),
      0 18px 34px -8px rgba(17, 36, 26, 0.24);
  }
  .timer-lift img {
    border-radius: 999px;
  }

  /* Screen 5: Echter dunkler Quellen-Banner aus add.png */
  .banner-lift {
    border-radius: 17px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow:
      0 4px 12px rgba(21, 36, 27, 0.18),
      0 20px 38px -10px rgba(21, 36, 27, 0.34);
  }

  /* Screen 6: Echte Mittwochs-Zeile aus plan.png */
  .card-lift {
    border-radius: 20px;
    overflow: hidden;
    background: #f0f2f5;
    border: 1.5px solid rgba(255, 255, 255, 0.96);
    box-shadow:
      0 4px 10px rgba(17, 36, 26, 0.09),
      0 18px 34px -8px rgba(17, 36, 26, 0.22);
  }

  /* Screen 7: Echte Einkaufs-Rezeptgruppe aus shopping.png */
  .shop-lift {
    border-radius: 22px;
    overflow: hidden;
    background: #f0f2f5;
    padding: 4px;
    border: 1.5px solid rgba(255, 255, 255, 0.96);
    box-shadow:
      0 4px 10px rgba(17, 36, 26, 0.09),
      0 18px 36px -8px rgba(17, 36, 26, 0.22);
  }
  .shop-lift img {
    border-radius: 18px;
  }

  /* Kleine passende Topf-Maskottchen als witzige Begleitung */
  .mascot {
    position: absolute;
    z-index: 26;
    filter: drop-shadow(0 8px 12px rgba(21, 36, 27, 0.15));
    pointer-events: none;
  }
  .mascot img {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
</head>
<body>
<div class="stage">
  <!-- Durchlaufende organische Cookly-Botanik-Bänder über alle 8 Screens -->
  <svg class="bg-svg" viewBox="0 0 ${TOTAL_W} ${CARD_H}" preserveAspectRatio="none">
    <defs>
      <linearGradient id="sageWash" x1="0" y1="0" x2="1" y2="0.2">
        <stop offset="0%" stop-color="#c9ddd0" stop-opacity="0.72"/>
        <stop offset="48%" stop-color="#bdd5c5" stop-opacity="0.78"/>
        <stop offset="100%" stop-color="#c8ddd0" stop-opacity="0.74"/>
      </linearGradient>
      <linearGradient id="forestBand" x1="0" y1="0" x2="1" y2="0.15">
        <stop offset="0%" stop-color="#2f5d46"/>
        <stop offset="38%" stop-color="#35684f"/>
        <stop offset="68%" stop-color="#2d5a44"/>
        <stop offset="100%" stop-color="#33654c"/>
      </linearGradient>
    </defs>

    <!-- Weicher Salbei-Hintergrundfluss: steigt bei Screen 4 sanft ganz nach oben hinter das hängende Handy -->
    <path fill="url(#sageWash)" d="
      M -40 432
      C 260 364, 560 462, 860 398
      C 1085 350, 1200 22, 1407 18
      C 1620 14, 1740 384, 2020 418
      C 2310 454, 2560 336, 2860 374
      C 3030 396, 3150 358, 3260 338
      L 3260 756
      C 3020 792, 2740 698, 2410 732
      C 2080 766, 1840 712, 1610 562
      C 1465 468, 1340 454, 1185 568
      C 970 728, 740 772, 460 718
      C 250 676, 95 732, -40 708
      Z
    "/>

    <!-- Signatur-Cookly-Waldgrün-Band: klarer architektonischer Fluss durch alle 8 Bilder -->
    <path fill="url(#forestBand)" d="
      M -40 536
      C 260 468, 580 562, 890 484
      C 1105 430, 1220 152, 1407 148
      C 1598 144, 1720 472, 2015 508
      C 2320 544, 2580 428, 2880 468
      C 3045 490, 3160 454, 3260 434
      L 3260 662
      C 3030 692, 2750 604, 2425 642
      C 2090 682, 1835 628, 1615 472
      C 1475 374, 1338 366, 1190 478
      C 980 638, 745 682, 465 626
      C 260 584, 105 642, -40 620
      Z
    "/>

    <!-- Feine botanische Konturlinien als ruhiger redaktioneller Akzent -->
    <path fill="none" stroke="#2f5d46" stroke-opacity="0.15" stroke-width="1.35" d="
      M -40 400
      C 265 332, 565 430, 865 366
      C 1090 318, 1205 -12, 1407 -16
      C 1625 -20, 1745 352, 2025 386
      C 2315 422, 2565 304, 2865 342
      C 3035 364, 3155 326, 3260 306
    "/>
    <path fill="none" stroke="#2f5d46" stroke-opacity="0.11" stroke-width="1.2" d="
      M -40 740
      C 110 762, 260 706, 465 750
      C 745 804, 975 760, 1190 598
      C 1340 484, 1468 498, 1612 592
      C 1840 742, 2085 796, 2415 762
      C 2745 728, 3025 820, 3260 784
    "/>
  </svg>

  <!-- ==================== SCREEN 1: HERO EINSTIEG (ECHTER APP-SCREEN) ==================== -->
  <h1 class="headline" style="left:${sx(0, 0)}px; top:56px;">
    <span>Reels werden</span>
    <span class="accent">zu Rezepten.</span>
  </h1>
  <!-- Großzügiger Hero-Anschnitt unten (sauber über Unterkante laufend, kein knapper Abstand) -->
  ${phoneHtml(scrHome, `left:${sx(0, 41)}px; top:210px; width:320px; --r:42px;`)}

  <!-- ==================== SCREEN 2: TEILEN (GEKIPPTES HANDY ÜBER SCREEN 2 & 3) ==================== -->
  <h1 class="headline" style="left:${sx(1, 0)}px; top:56px;">
    <span>Teilen tippen.</span>
    <span class="accent">Cookly wählen.</span>
  </h1>
  <!-- Gekipptes Handy (-11.5°) ragt sichtbar über die Grenze von Screen 2 nach Screen 3 -->
  ${phoneHtml(scrShare, `left:${sx(1, 143)}px; top:246px; width:302px; --r:40px;`, 'phone-bridge')}
  <!-- Hervorgehobene echte Cookly Share-Kachel links neben dem gekippten Handy -->
  <div class="callout share-tile" style="left:${sx(1, 24)}px; top:494px;">
    <img src="${toDataUrl(appIconBuf)}" alt="Cookly">
    <span>Cookly</span>
  </div>
  <!-- Kleines winkendes Topf-Maskottchen auf der ruhigen hellen Fläche unten links -->
  <div class="mascot" style="left:${sx(1, 28)}px; top:736px; width:96px; transform:rotate(-4deg);">
    <img src="${toDataUrl(potHello)}" alt="">
  </div>

  <!-- ==================== SCREEN 3: ZUTATEN & SCHRITTE ==================== -->
  <h1 class="headline" style="left:${sx(2, 0)}px; top:56px;">
    <span>Sofort kochbereit.</span>
    <span class="accent">Ohne Abtippen.</span>
  </h1>
  ${phoneHtml(scrRecipe, `left:${sx(2, 84)}px; top:226px; width:296px; --r:39px;`, 'phone-front')}
  <!-- Echter Zutaten-Pills-Block sauber über den Original-Pills hervorgehoben (kein Durchscheinen, kein Überdecken von „Zutaten“ oder „Zubereitung“) -->
  <div class="callout pills-card" style="left:${sx(2, 60)}px; top:514px; width:316px;">
    <img src="${toDataUrl(recipePillsCard)}" alt="">
  </div>

  <!-- ==================== SCREEN 4: KOCHMODUS (HANDY VON OBEN!) ==================== -->
  ${phoneHtml(scrCook, `left:${sx(3, 55)}px; top:-48px; width:292px; --r:38.5px;`, 'phone-top')}
  <!-- Echter laufender Timer-Ausschnitt aus cook.png sauber an der Unterkante des hängenden Handys -->
  <div class="callout timer-lift" style="left:${sx(3, 76)}px; top:544px; width:250px;">
    <img src="${toDataUrl(cookTimer)}" alt="">
  </div>
  <!-- Große knappe Headline unten im ruhigen Raum -->
  <h1 class="headline" style="left:${sx(3, 0)}px; top:634px;">
    <span>Entspannt kochen.</span>
    <span class="accent">Timer läuft.</span>
  </h1>
  <!-- Kleines Topf-Maskottchen mit Klingel witzig passend zum Timer -->
  <div class="mascot" style="left:${sx(3, 148)}px; top:750px; width:106px;">
    <img src="${toDataUrl(potBell)}" alt="">
  </div>

  <!-- ==================== SCREEN 5: ALLE QUELLEN & KOCHBUCH-SCAN ==================== -->
  <h1 class="headline" style="left:${sx(4, 0)}px; top:56px;">
    <span>Video, Link</span>
    <span class="accent">oder Kochbuch.</span>
  </h1>
  ${phoneHtml(scrAdd, `left:${sx(4, 55)}px; top:208px; width:292px; --r:38.5px;`)}
  <!-- Echter dunkler Social/Web-Banner aus add.png exakt zentriert über seinem Platz (kein Rand-Durchscheinen) -->
  <div class="callout banner-lift" style="left:${sx(4, 30)}px; top:548px; width:342px;">
    <img src="${toDataUrl(addBanner)}" alt="">
  </div>
  <!-- Kleines Topf-Maskottchen mit Kochbuch unten rechts, lässt alle Karten-Texte frei -->
  <div class="mascot" style="left:${sx(4, 306)}px; top:766px; width:82px; transform:rotate(4deg);">
    <img src="${toDataUrl(potAccount)}" alt="">
  </div>

  <!-- ==================== SCREEN 6: WOCHENPLAN ==================== -->
  <h1 class="headline" style="left:${sx(5, 0)}px; top:56px;">
    <span>Was kochen wir?</span>
    <span class="accent">Schon geklärt.</span>
  </h1>
  ${phoneHtml(scrPlan, `left:${sx(5, 55)}px; top:208px; width:292px; --r:38.5px;`)}
  <!-- Echte Mittwochs-Zeile aus plan.png plastisch hervorgehoben -->
  <div class="callout card-lift" style="left:${sx(5, 28)}px; top:444px; width:346px;">
    <img src="${toDataUrl(planRow)}" alt="">
  </div>

  <!-- ==================== SCREEN 7: EINKAUFSLISTE ==================== -->
  <h1 class="headline" style="left:${sx(6, 0)}px; top:56px;">
    <span>Direkt auf die</span>
    <span class="accent">Einkaufsliste.</span>
  </h1>
  ${phoneHtml(scrShopping, `left:${sx(6, 55)}px; top:208px; width:292px; --r:38.5px;`)}
  <!-- Echte Rezept-Zutaten-Gruppe aus shopping.png exakt zentriert und sauber gerahmt -->
  <div class="callout shop-lift" style="left:${sx(6, 29)}px; top:476px; width:344px;">
    <img src="${toDataUrl(shopGroup)}" alt="">
  </div>

  <!-- ==================== SCREEN 8: DEIN KOCHBUCH (ABSCHLUSS) ==================== -->
  <h1 class="headline" style="left:${sx(7, 0)}px; top:56px;">
    <span>Dein Kochbuch.</span>
    <span class="accent">Immer dabei.</span>
  </h1>
  ${phoneHtml(scrBook, `left:${sx(7, 55)}px; top:208px; width:292px; --r:38.5px;`)}
  <!-- Kleines Topf-Maskottchen mit Rezeptkasten unten rechts am Rahmen, Tab-Leiste bleibt gut sichtbar -->
  <div class="mascot" style="left:${sx(7, 290)}px; top:786px; width:100px;">
    <img src="${toDataUrl(potSetup)}" alt="">
  </div>
</div>
</body>
</html>`

const browser = await chromium.launch({
  channel: existsSync(chromium.executablePath()) ? 'chromium' : 'chrome',
})

try {
  const page = await browser.newPage({
    viewport: { width: TOTAL_W, height: CARD_H },
    deviceScaleFactor: SCALE,
  })
  await page.setContent(html, { waitUntil: 'load' })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(img => img.decode()))
    for (const span of document.querySelectorAll('.headline span')) {
      if (span.offsetWidth > 374) {
        throw new Error(`Headline zu breit (${span.offsetWidth}px): ${span.innerText}`)
      }
    }
  })

  const panorama = await page.screenshot({ type: 'png' })
  const meta = await sharp(panorama).metadata()
  if (meta.width !== OUT_W * CARDS.length || meta.height !== OUT_H) {
    throw new Error(`Unerwartete Panorama-Größe: ${meta.width}x${meta.height}`)
  }

  await mkdir(join(here, '1206x2622'), { recursive: true })
  for (const [i, slug] of CARDS.entries()) {
    const outPath = join(here, '1206x2622', `${slug}.png`)
    const info = await sharp(panorama)
      .extract({ left: i * OUT_W, top: 0, width: OUT_W, height: OUT_H })
      .removeAlpha()
      .toColourspace('srgb')
      .png({ compressionLevel: 9 })
      .toFile(outPath)
    if (info.width !== OUT_W || info.height !== OUT_H || info.channels !== 3) {
      throw new Error(`Formatfehler bei ${outPath}: ${JSON.stringify(info)}`)
    }
    console.log(`OK ${slug}.png (${info.width}x${info.height}, ${info.channels}ch)`)
  }

  // Zweites iPhone-Format aus demselben Layout in höherer Auflösung aufnehmen.
  const large = await browser.newPage({ viewport: { width: TOTAL_W, height: CARD_H }, deviceScaleFactor: 4 })
  await large.setContent(html, { waitUntil: 'load' })
  await large.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(img => img.decode()))
  })
  const strip = await sharp(await large.screenshot()).removeAlpha().toColourspace('srgb')
    .resize(1320 * CARDS.length, 2868, { fit: 'fill' }).png().toBuffer()
  await large.close()
  await mkdir(join(here, '1320x2868'), { recursive: true })
  for (const [i, slug] of CARDS.entries()) {
    const outPath = join(here, '1320x2868', `${slug}.png`)
    const info = await sharp(strip).extract({ left: i * 1320, top: 0, width: 1320, height: 2868 }).png().toFile(outPath)
    if (info.width !== 1320 || info.height !== 2868 || info.channels !== 3) throw Error(outPath)
  }
  // Übersicht als nahtloses Panorama (350px pro Screen -> 2800x761 RGB)
  const overviewPath = join(here, 'uebersicht.png')
  const ovInfo = await sharp(panorama)
    .removeAlpha()
    .toColourspace('srgb')
    .resize({ width: 350 * CARDS.length })
    .png({ compressionLevel: 9 })
    .toFile(overviewPath)
  console.log(`OK uebersicht.png (${ovInfo.width}x${ovInfo.height}, ${ovInfo.channels}ch)`)
} finally {
  await browser.close()
}
