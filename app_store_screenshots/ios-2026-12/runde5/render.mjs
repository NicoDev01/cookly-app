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
const root='../../../'
const uri=(buf, type='image/png')=>'data:'+type+';base64,'+buf.toString('base64')
const file=(src,type)=>uri(readFileSync(src),type)
const fromApp=src=>file(root+src,'image/webp')

const base=id=>/^(send|servings|hero|basket)/.test(id)?'screens/':'../runde4/screens/'
const art=id=>base(id)+id+'.png'
const crop=async (id,[left,top,width,height])=>uri(await sharp(art(id)).extract({left,top,width,height}).png().toBuffer())
const cuts=id=>Promise.all(JSON.parse(readFileSync(base(id)+id+'.json','utf8')).map(box=>crop(id,box)))
const [send]=await cuts('send')
const [tile]=await cuts('share')
const [day]=await cuts('plan')
const [timer]=await cuts('cook')
const two=await cuts('servings2')
const four=await cuts('servings4')
const ingredients=await crop('recipe',[96,1588,1128,507])
const shopping=await crop('shopping',[52,1524,1196,500])
const pasta=await crop('book',[94,1435,1412,356])
const sourceIcons=[SiInstagram,SiTiktok,SiFacebook,Globe].map(Icon=>
  renderToStaticMarkup(createElement(Icon,{size:36,color:'currentColor'}))).join('')
const rect=(x,y,w,rotation=0)=>`left:${x}px;top:${y}px;width:${w}px;transform:rotate(${rotation}deg)`
const pot=(pose,x,y,w)=>`<img class="pot" style="${rect(x,y,w)}" src="${fromApp('public/onboarding/pot-'+pose+'.webp')}">`

const phone=(id,x,y,w,style='')=>`<div class="phone ${style}" style="left:${x}px;top:${y}px;width:${w}px;--r:${w*.132}px">
  <i class="btn btn-action"></i><i class="btn btn-vol1"></i><i class="btn btn-vol2"></i><i class="btn btn-power"></i>
  <div class="phone-glass"><img src="${file(art(id))}"></div></div>`
const title=(a,b,y=57,size=61,size2=63,mode='')=>`<h1 class="${mode}" style="top:${y}px"><span style="font-size:${size}px">${a}</span><em style="font-size:${size2}px">${b}</em></h1>`
const floating=(src,x,y,w,angle=0,r=99)=>`<img class="float" src="${src}" style="${rect(x,y,w,angle)};border-radius:${r}px">`

const dish=(name,x,y,w,a=0)=>`<img class="dish" style="${rect(x,y,w,a)}" src="${file('../source/plate-'+name+'.png')}">`
const arrow=(x,y,w,rotation=0)=>`<svg class="arrow" style="${rect(x,y,w,rotation)}" viewBox="0 0 100 100" fill="none" stroke="#ffdf94" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"><path d="M24 7C6 52 34 85 81 80M65 62L84 80L64 95"/></svg>`
const action=(src,x,y,w,angle)=>`<div class="action" style="${rect(x,y,w,angle)}"><img src="${src}"></div>`
const serving=(parts,x,y,w,angle)=>`<div class="serving" style="${rect(x,y,w,angle)}">
 <img class="amount" src="${parts[0]}"><div><img src="${parts[1]}"><img src="${parts[3]}"></div></div>`
const pagePrint=`<div class="print" style="${rect(202,116,207,8)}">
 <img src="${fromApp('lab/assets/pancakes.webp')}">
 <strong>Pancakes</strong>
 <div>200 g Mehl · 300 ml Milch<br>2 Eier · 125 g Blaubeeren</div>
 <p>Mehl, Milch und Eier glatt rühren. In der Pfanne goldbraun backen und mit Blaubeeren servieren.</p>
 </div>`


const slides=[
  ['rezept',title('Vom Reel','zum Rezept.',48,76,71)+
    `<div class="logos">${sourceIcons}</div>`+phone('hero',46,280,348)],
  ['teilen',title('Reel teilen.','Cookly wählen.',55,64,59)+
    phone('share',153,258,335,'phone-bridge')+action(send,20,362,97,-6)+
    arrow(25,501,82,36)+action(tile,63,595,113,-6)+pot('hello',27,784,128)],
  ['zutaten',title('Zutaten & Schritte','ohne Abtippen.',59,51,58)+
    phone('recipe',88,243,326,'phone-front')+
    `<div class="ingredients lift" style="${rect(54,556,360)}"><img src="${ingredients}"></div>`],
  ['portionen',title('Heute zu viert?','Cookly rechnet um.',60,60,55)+
    serving(two,34,236,319,-4)+arrow(335,341,88,78)+serving(four,52,434,354,3)+
    dish('salmon',-3,626,375,10)+pot('nice',297,726,130)],
  ['kochmodus',phone('cook',66,-40,308,'phone-top')+floating(timer,56,19,328)+
    title('Schritt für Schritt','mit Timer.',659,55,70,'ink')+pot('bell',137,801,166)],
  ['wochenplan',title('Was gibt’s','diese Woche?',56,66,61)+
    phone('plan',60,236,320)+floating(day,22,481,396,0,24)],
  ['einkaufen',title('Einkaufsliste','per Fingertipp.',56,62,59)+phone('basket',60,236,320)+
    `<div class="lift shopping" style="${rect(40,537,360)}"><img src="${shopping}"></div>`],
  ['scan',title('Vom Foto','ins Kochbuch.',642,66,65,'ink')+
    phone('photo',53,-149,320,'phone-top')+pagePrint+pot('account',155,789,130)],
  ['sammlung',title('Dein Kochbuch.','Immer dabei.',56,57,63)+
    dish('pasta',186,428,400,-15)+phone('book',39,235,310)+
    floating(pasta,17,495,360,0,21)+pot('setup',251,804,167)]
]
const width=slides.length*440
const html=`<!doctype html><html lang="de"><meta charset="utf-8"><style>
 @font-face{font-family:Outfit;src:url(${file(root+'assets/fonts/outfit-latin.woff2','font/woff2')});font-weight:100 900}
 @font-face{font-family:Fraunces;src:url(${file('../runde4/codex/Fraunces-Italic.ttf','font/ttf')});font-style:italic;font-weight:100 900}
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
 .logos{width:100%;position:absolute;top:219px;color:#fffcf0;display:flex;justify-content:center;align-items:center;gap:24px}
 .logos svg{width:31px;height:31px}
 img{width:100%;display:block}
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

  /* Telefon von oben */
  .phone-top {
    z-index: 14;
    box-shadow:
      0 0 0 0.75px rgba(21, 36, 27, 0.42),
      0 14px 28px -8px rgba(17, 36, 26, 0.20),
      0 34px 64px -18px rgba(17, 36, 26, 0.26);
  }


 .float,.pot,.dish,.print,.lift,.action,.serving,.arrow{position:absolute}
 .dish{z-index:4}
 .pot,.print,.lift,.action,.float{z-index:22}
 .lift,.action,.serving{background:white;border-radius:26px;padding:10px}
 .action{padding:9px;border-radius:23px;overflow:hidden}
 .action img{border-radius:16px}
 .action+.arrow+.action{background:#f2f2f7}
 .serving{padding:21px 13px 19px;z-index:14;border-radius:29px}
 .serving .amount{width:63%;margin:auto}
 .serving div{display:flex;gap:3%;align-items:center;margin-top:18px}
 .serving div img{border-radius:99px;width:42%;box-shadow:0 3px 6px #0001}
 .serving div img+img{width:55%}
 .ingredients{padding:9px 10px 11px}
 .shopping{background:#eff1f4;padding:11px 14px}
 .shopping img,.ingredients img{border-radius:12px}
 .serving,.lift,.action,.float,.print{box-shadow:0 3px 4px #16271c26,0 12px 18px -3px #16271c38,0 25px 32px -9px #0f261b28}
 .dish{filter:drop-shadow(0 4px 4px #37230b38) drop-shadow(0 15px 16px #281f0b36)}
 .pot{filter:drop-shadow(0 5px 5px #2c31181a)}
 .print{padding:10px 10px 18px;background:#fffdf5;border-radius:4px;font:13px/1.26 Outfit;color:#1b3e2d}
 .print strong{display:block;font:italic 600 32px/1.35 Fraunces;letter-spacing:-.035em}
 .print p{font-size:11.5px;margin:9px 0 0}
 .print img{height:115px;object-fit:cover;border-radius:1px}
 </style>
 <svg class="table" width="${width}" height="956" viewBox="0 0 ${width} 956">
 <defs><linearGradient id="stone" x2="1" y2=".2"><stop stop-color="#f8edcf"/><stop offset=".35" stop-color="#fff5da"/><stop offset=".57" stop-color="#eae8bd"/><stop offset=".8" stop-color="#f7edce"/><stop offset="1" stop-color="#f5ebc6"/></linearGradient></defs>
 <path fill="url(#stone)" d="M0 582 C331 509 486 699 840 746 S1430 841 1690 661 S2005 473 2250 607 S2660 868 3040 640 S3530 522 3960 659 V956 H0Z"/></svg>
 <canvas width="${width*2}" height="1912" style="width:${width}px;height:956px"></canvas>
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
