import { createServer } from 'vite'
import { chromium, devices } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

process.chdir(fileURLToPath(new URL('../../../', import.meta.url)))
const folder = fileURLToPath(new URL('./screens/', import.meta.url))
await mkdir(folder, {recursive:true})
const server = await createServer({server:{host:'127.0.0.1', port:5324, open:false, hmr:false}})
const browser = await chromium.launch({channel:existsSync(chromium.executablePath())?'chromium':'chrome'})
try {
  await server.listen()
  const ctx=await browser.newContext({...devices['iPhone 17 Pro'],viewport:{width:400,height:870},deviceScaleFactor:4,locale:'de-DE',timezoneId:'Europe/Berlin',colorScheme:'light'})
  async function take(id,route,action) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) return
    const page=await ctx.newPage()
    page.setDefaultTimeout(15000)
    try {
      await page.clock.setFixedTime(new Date('2026-12-30T09:41:00+01:00'))
      await page.goto(server.resolvedUrls.local[0]+'#/lab/'+route, {waitUntil:'domcontentloaded'})
      await page.locator('.lab-phone').waitFor()
      const exact=s=>page.getByText(s,{exact:true}).first()
      const settle=async()=>{
        await page.waitForTimeout(800)
        await page.evaluate(async()=>{
          await document.fonts.ready
          await Promise.all([...document.images].filter(el=>el.y<innerHeight && el.src).map(el=>el.decode()))
        })
      }
      await settle()
      if(action){await action(page,exact);await settle()}
      await exact('9:41').waitFor()
      await page.screenshot({path:join(folder,id+'.png')})
      const elements = {
        recipe: page.locator('main .shadow-neomorphism-pill'),
        cook: page.getByLabel(/Timer pausieren/).locator('..'),
        plan: page.locator('section').filter({hasText:'Glasierter Lachs'}),
        share: page.locator('[data-target="cookly"]').last().locator('..')
      }[id]
      if (elements) {
        const bounds=await elements.evaluateAll(els=>els.map(el=>{
          const {x,y,width,height}=el.getBoundingClientRect()
          return [x,y,width,height].map(v=>Math.round(v*devicePixelRatio))
        }))
        if(!bounds.length) throw Error('Ausschnitt fehlt')
        await writeFile(join(folder,id+'.json'),JSON.stringify(bounds))
      }
      console.log(id)
    } catch(e) {console.error(id,e.message);process.exitCode=1}
    finally {await page.close()}
  }
  const scroll=y=>p=>p.locator('main').evaluate((el,n)=>{el.parentElement.scrollTop=n},y)
  await take('cover','recipe/v0',scroll(187))
  await take('home','recipe/v0')
  await take('book','categories/v0')
  await take('favorites','favorites/v0')
  await take('share','social/v0?p=instagram&layer=system&os=ios',async page=>{
    // Same icon as the app's share demo, using the full resolution iOS source.
    await page.locator('[data-target="cookly"]').last().locator('img').evaluate(async img=>{
      img.src='/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'
      await img.decode()
    })
  })
  await take('recipe','recipe/v0',scroll(318))
  await take('plan','weekly/v0',(_,t)=>t('Tiramisu').waitFor())
  await take('shopping','shopping/v0',(_,t)=>t('Rezepte').click())
  await take('list','shopping/v0')
  await take('photo','add/v0?os=ios&step=photo')
  await take('add','add/v0?os=ios')
  await take('cook','recipe/v0',async(p,t)=>{
    await t('Kochmodus').click()
    for(let i=0;i<2;i++){await p.waitForTimeout(650);await t('Weiter').click()}
    await p.waitForTimeout(650)
    await p.getByLabel('Timer starten: 12 Minuten').click()
  })
} finally {await browser.close();await server.close()}
