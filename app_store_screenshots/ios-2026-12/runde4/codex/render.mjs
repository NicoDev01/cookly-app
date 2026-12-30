import { chromium } from 'playwright'
import sharp from 'sharp'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SiInstagram, SiTiktok, SiFacebook } from 'react-icons/si'
import { Globe } from 'lucide-react'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const draft=process.argv.includes('--draft')
const root='../../../../'
const uri=(buf, type='image/png')=>'data:'+type+';base64,'+buf.toString('base64')
const file=(src,type)=>uri(readFileSync(src),type)
const fromApp=src=>file(root+src,'image/webp')
const art=id=>'../screens/'+id+'.png'
const boxes=id=>JSON.parse(readFileSync('../screens/'+id+'.json','utf8'))
const cuts=async id=>Promise.all(boxes(id).map(async ([left,top,width,height])=>
  uri(await sharp(art(id)).extract({left,top,width,height}).png().toBuffer())))
const pills=await cuts('recipe')
const [tile]=await cuts('share')
const [day]=await cuts('plan')
const [timer]=await cuts('cook')
const sourceIcons=[SiInstagram,SiTiktok,SiFacebook,Globe].map(Icon=>
  renderToStaticMarkup(createElement(Icon,{size:36,color:'currentColor'}))).join('')
const rect=(x,y,w,rotation=0)=>`left:${x}px;top:${y}px;width:${w}px;transform:rotate(${rotation}deg)`
const pot=(pose,x,y,w)=>`<img class="pot" style="${rect(x,y,w)}" src="${fromApp('public/onboarding/pot-'+pose+'.webp')}">`
const phone=(id,x,y,w,tilt=0,inside='')=>`<div class="device" style="${rect(x,y,w,tilt)};--r:${w*.132}px">
 <div class="rim"><img class="screen" src="${file(art(id))}"></div>${inside}</div>`
const title=(a,b,y=58,size=70,size2=74,mode='')=>`<h1 class="${mode}" style="top:${y}px"><span style="font-size:${size}px">${a}</span><em style="font-size:${size2}px">${b}</em></h1>`
const floating=(src,x,y,w,angle=0,r=99)=>`<img class="float" src="${src}" style="${rect(x,y,w,angle)};border-radius:${r}px">`
const plate=file('../../source/plate-salmon.png')
const pagePrint=`<div class="print" style="${rect(198,545,206,9)}">
 <img src="${fromApp('lab/assets/pancakes.webp')}">
 <strong>Pancakes</strong>
 <div>200 g Mehl · 300 ml Milch<br>2 Eier · 125 g Blaubeeren</div>
 <p>Mehl, Milch und Eier glatt rühren. In der Pfanne goldbraun backen und mit Blaubeeren servieren.</p>
 </div>`

const slides=[
  ['rezept',title('Vom Reel','zum Rezept.',51,78,71)+
    `<div class="logos">${sourceIcons}</div>`+phone('home',31,302,378)],
  ['teilen',title('Mit Cookly','teilen.',58,73,82)+
    phone('share',33,279,430,-14,`<div class="tile"><img src="${tile}"></div>`)+pot('hello',10,792,136)],
  ['zutaten',title('Nie mehr','abtippen.',58,75,80)+
    floating(pills[0],110,294,236,-6)+floating(pills[1],143,391,260,5)+
    floating(pills[2],71,492,309,-4)+floating(pills[3],141,589,258,5)+
    `<img class="dish" style="${rect(84,701,350,13)}" src="${plate}">`],
  ['kochmodus',phone('cook',47,-114,346)+floating(timer,54,24,332,0)+
    title('Schritt für','Schritt.',669,68,72,'ink')+pot('bell',142,821,155)],
  ['scan',title('Kochbücher','scannen.',58,66,76)+
    phone('photo',65,257,312,4)+pagePrint],
  ['wochenplan',title('Deine Woche','im Blick.',58,61,79)+
    phone('plan',60,250,320)+floating(day,21,494,398,0,24)],
  ['einkauf',title('Einkaufsliste','inklusive.',671,60,74,'ink')+phone('list',59,-114,346,2)+pot('setup',142,817,156)],
  ['sammlung',title('Alle Rezepte','an einem Ort.',58,65,66)+phone('favorites',18,298,404)]
]
const width=slides.length*440
const html=`<!doctype html><meta charset="utf-8"><style>
 @font-face{font-family:Outfit;src:url(${file(root+'assets/fonts/outfit-latin.woff2','font/woff2')});font-weight:100 900}
 @font-face{font-family:Fraunces;src:url(${file('Fraunces-Italic.ttf','font/ttf')});font-style:italic;font-weight:100 900}
 *{box-sizing:border-box}
 body{margin:0;width:${width}px;height:956px;overflow:hidden;display:flex;
   background:radial-gradient(ellipse 760px 830px at 6% 48%,#477558,transparent),
    radial-gradient(ellipse 930px 680px at 59% 46%,#387054,transparent),
    radial-gradient(ellipse 810px 870px at 96% 58%,#4a7655,transparent),
    linear-gradient(110deg,#204934,#0f3328 38%,#254733 62%,#143c2d 82%,#204c37)}
 article{width:440px;height:956px;position:relative;flex:none}
 .table,canvas{position:absolute;inset:0}
 canvas{opacity:.052;mix-blend-mode:overlay}
 h1{width:100%;margin:0;text-align:center;position:absolute;color:#fffef3}
 h1 span,h1 em{display:block;width:fit-content;margin:0 auto;white-space:nowrap;line-height:1}
 h1 span{font-family:Outfit;font-weight:720;letter-spacing:-.043em;word-spacing:.025em}
 h1 em{font-family:Fraunces;color:#ffdf94;font-weight:500;font-variation-settings:'opsz' 58,'SOFT' 25,'WONK' 1;letter-spacing:-.022em;line-height:1.08;word-spacing:.03em}
 .ink{color:#193d2d}.ink em{color:#34664d}
 .logos{width:100%;position:absolute;top:237px;color:#fffcf0;display:flex;justify-content:center;align-items:center;gap:24px}
 .logos svg{width:32px;height:32px}
 img{width:100%;display:block}
 .device,.float,.pot,.dish,.print{position:absolute}
 .device{transform-origin:50% 0;padding:2.7px;border-radius:calc(var(--r) + 10px);
   box-shadow:0 0 0 1.1px #222420,0 1px 3px 1px #13171450,0 10px 15px -6px #1627155c,0 30px 45px -14px #0f271662;
   background:linear-gradient(125deg,#4c4c48,#f3f5ea 8%,#858780 14%,#d1d1cb 25%,#60635d 46%,#e0e1db 70%,#62665f 84%,#edede8 93%,#7d7e78)}
 .device:before,.device:after{content:'';position:absolute;top:25%;left:-2.7px;width:2px;height:6%;background:linear-gradient(#5b5e59,#d6d6c8 5%,#8c8b87 93%,#363832);border-radius:1px 0 0 1px;box-shadow:0 55px #84837f}
 .device:after{left:auto;right:-2.7px;top:29%;height:10%;box-shadow:none}
 .rim{background:#101010;border-radius:calc(var(--r) + 7px);padding:7px;box-shadow:inset 0 0 0 1px #282826}
 .screen{border-radius:var(--r)}
 .tile{position:absolute;width:26%;left:20%;top:54.3%;border-radius:23px;background:#f2f2f7;padding:7px;transform:rotate(6deg);
 box-shadow:0 3px 5px #18242a2a,0 12px 21px -4px #0c212448}
 .float,.print{box-shadow:0 3px 4px #16271c26,0 12px 18px -3px #16271c38,0 25px 32px -9px #0f261b28}
 .dish{filter:drop-shadow(0 4px 4px #37230b38) drop-shadow(0 15px 16px #281f0b36)}
 .pot{filter:drop-shadow(0 5px 5px #2c31181a)}
 .print{padding:10px 10px 18px;background:#fffdf5;border-radius:4px;font:13px/1.26 Outfit;color:#1b3e2d}
 .print strong{display:block;font:italic 600 32px/1.35 Fraunces;letter-spacing:-.035em}
 .print p{font-size:11.5px;margin:9px 0 0}
 .print img{height:115px;object-fit:cover;border-radius:1px}
 </style>
 <svg class="table" width="${width}" height="956" viewBox="0 0 ${width} 956">
 <defs><linearGradient id="stone" x2="1" y2=".2"><stop stop-color="#f8edcf"/><stop offset=".35" stop-color="#fff5da"/><stop offset=".57" stop-color="#eae8bd"/><stop offset=".8" stop-color="#f7edce"/><stop offset="1" stop-color="#f5ebc6"/></linearGradient></defs>
 <path fill="url(#stone)" d="M0 594 C420 502 629 884 994 807 S1407 493 1750 594 S2110 919 2540 703 S3010 510 3520 739 V956 H0Z"/></svg>
 <canvas width="7040" height="1912" style="width:3520px;height:956px"></canvas>
 ${slides.map(([,content])=>'<article>'+content+'</article>').join('')}
 <script>
 const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
 const im=ctx.createImageData(canvas.width,canvas.height)
 let seed=42
 for(let i=0;i<im.data.length;i+=4){
   seed=Math.imul(seed,1664525)+1013904223|0
   im.data[i]=im.data[i+1]=im.data[i+2]=seed>>>24
   im.data[i+3]=255
 }
 ctx.putImageData(im,0,0)
 </script>`
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?'chromium':'chrome'})
try{
  const page=await browser.newPage({viewport:{width,height:956},deviceScaleFactor:draft?1:3})
  await page.setContent(html)
  await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].map(img=>img.decode()))
    for(const line of document.querySelectorAll('h1>*')) {
      const px=line.getBoundingClientRect().width
      if(px>395)line.style.fontSize=parseFloat(line.style.fontSize)*395/px+'px'
    }
  })
  const panorama=await page.screenshot()
  const rgb=()=>sharp(panorama).removeAlpha().toColourspace('srgb')
  await rgb().resize(320*slides.length).png().toFile(draft?'draft.png':'uebersicht.png')
  if(!draft)for(const [w,h] of [[1320,2868],[1206,2622]]){
    const dir=w+'x'+h
    await mkdir(dir,{recursive:true})
    const strip=await rgb().resize(w*slides.length,h,{fit:'fill'}).png().toBuffer()
    for(const [i,[slug]] of slides.entries()){
      const name=dir+'/0'+(i+1)+'-'+slug+'.png'
      const info=await sharp(strip).extract({left:i*w,top:0,width:w,height:h}).png().toFile(name)
      if(info.width!==w||info.height!==h||info.channels!==3)throw Error(name)
    }
  }
}finally{await browser.close()}
