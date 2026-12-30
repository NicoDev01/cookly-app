import sharp from 'sharp'
import { readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const names=(await readdir('1206x2622')).filter(f=>f.endsWith('.png')).sort()
if(names.length!==9) throw Error('Unvollständige Serie')
const images=[]
for(const name of names){
  for(const size of ['1206x2622','1320x2868']){
    const {width,height,channels,space}=await sharp(size+'/'+name).metadata()
    if(width+'x'+height!==size || channels!==3 || space!=='srgb')throw Error(size+'/'+name)
  }
  const bytes=await sharp('1206x2622/'+name).resize(750).webp({quality:91}).toBuffer()
  images.push('data:image/webp;base64,'+bytes.toString('base64'))
}

await writeFile('serie.html',`<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Cookly · Runde 5</title>
<style>
*{box-sizing:border-box}
body{max-width:855px;margin:auto;color:var(--foreground,CanvasText);font:14px var(--font-sans,system-ui)}
main{display:grid;grid-template-columns:repeat(3,1fr);gap:8px 4px}
button{color:inherit;cursor:pointer;background:transparent;border:none;font:inherit;padding:0}
button:focus-visible{outline:2px solid var(--ring,#629b7c);outline-offset:1px}
img{display:block;width:100%;border-radius:5% / 2.3%}
nav{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 auto 10px}
nav button{background:var(--secondary,#80808018);border-radius:8px;padding:8px 12px}
[hidden]{display:none}
#detail{max-width:390px;margin:auto}
@media(max-width:500px){nav{gap:5px}main{gap:5px 2px}}
</style></head>
<body>
<main id="grid">${images.map((src,i)=>'<button aria-label="Bild '+(i+1)+' vergrößern"><img alt="" src="'+src+'"></button>').join('')}</main>
<section id="detail" hidden><nav>
<button id="back">Alle Bilder</button>
<button id="prev" aria-label="Vorheriges Bild">←</button><span id="counter" aria-live="polite"></span>
<button id="next" aria-label="Nächstes Bild">→</button></nav>
<img id="shot" alt="Vergrößerter Screenshot">
</section>
<script>
const el=id=>document.getElementById(id)
const cards=[...document.querySelectorAll('main button')]
let index=0,opener
function show(i){
  index=(i+cards.length)%cards.length
  el('shot').src=cards[index].firstChild.src
  el('counter').textContent=(index+1)+' / '+cards.length
}
cards.forEach((card,i)=>card.onclick=()=>{
  opener=card
  show(i)
  el('grid').hidden=true
  el('detail').hidden=false
  el('back').focus()
})
el('prev').onclick=()=>show(index-1)
el('next').onclick=()=>show(index+1)
el('back').onclick=()=>{
  el('detail').hidden=true
  el('grid').hidden=false
  opener.focus()
}
document.addEventListener('keydown',e=>{
  if(el('detail').hidden)return
  if(e.key==='Escape')el('back').click()
  if(e.key==='ArrowRight')show(index+1)
  if(e.key==='ArrowLeft')show(index-1)
})
</script></body></html>`)
