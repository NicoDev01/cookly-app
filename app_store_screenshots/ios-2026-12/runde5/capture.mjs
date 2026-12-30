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
      const elements = id==='send'?page.locator('[data-target=more]').last().locator('..'):null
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
  await take('hero','recipe/v0',scroll(103))
  await take('basket','shopping/v0',async (page,exact)=>{
    await exact('Rezepte').click()
    const group=page.locator('section').filter({hasText:'Glasierter Lachs'})
    // Leave room for the enlarged copy from the original capture.
    await group.evaluate(el=>{el.style.height='210px';el.style.visibility='hidden'})
    const {x,y,width,height}=await group.boundingBox()
    await writeFile(join(folder,'basket.json'),JSON.stringify({x,y,width,height}))
  })
  for (const portions of [2,4]) {
    await take('servings'+portions,'recipe/v0',async (page,exact)=>{
      await scroll(318)(page)
      for(let i=2;i<portions;i++) await page.getByLabel('Eine Portion mehr').click()
      await exact(portions+' Portionen').waitFor()
      await page.waitForTimeout(500)
      const targets=[page.getByLabel('Eine Portion mehr').locator('..'),
        ...await page.locator('main .shadow-neomorphism-pill').all()]
      const boxes=await Promise.all(targets.map(async target=>{
        const {x,y,width,height}=await target.boundingBox()
        return [x,y,width,height].map(v=>Math.round(v*4))
      }))
      await writeFile(join(folder,'servings'+portions+'.json'),JSON.stringify(boxes))
    })
  }
  await take('send','social/v0?p=instagram&layer=app&os=ios')
} finally {await browser.close();await server.close()}
