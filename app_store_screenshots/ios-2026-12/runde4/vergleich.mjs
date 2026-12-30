import sharp from 'sharp'
import { readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const groups=[]
const solo=process.argv.includes('--solo')
for(const [folder,label] of [['codex','A · Codex'],['gemini','B · Gemini']]){
  if(solo && folder==='gemini') continue
  const dir=folder+'/1206x2622/'
  const files=(await readdir(dir)).filter(f=>f.endsWith('.png')).sort((a,b)=>a.localeCompare(b,'de',{numeric:true}))
  const images=[]
  for(const name of files){
    const shot=sharp(dir+name)
    const m=await shot.metadata()
    if(m.width!==1206||m.height!==2622||m.channels!==3||m.hasAlpha)throw Error(name)
    const data=await shot.resize(618).webp({quality:90}).toBuffer()
    images.push('data:image/webp;base64,'+data.toString('base64'))
  }
  groups.push({label,images})
}
const max=Math.max(...groups.map(g=>g.images.length))
const html=`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cookly · App-Store-Vergleich</title>
<style>
*{box-sizing:border-box}
body{margin:0 auto;max-width:1450px;color:var(--foreground,CanvasText);font:15px/1.3 var(--font-sans,system-ui)}
nav,header,section{display:flex;align-items:center}
nav{gap:6px;justify-content:center;margin:0 0 10px}
button{color:inherit;cursor:pointer;font:inherit;border:1px solid var(--border,#bbbbbb80);background:var(--background,transparent);border-radius:8px;padding:7px 12px}
button:focus-visible{outline:2px solid var(--ring,#3c8c66);outline-offset:1px}
button[aria-pressed=true]{background:var(--secondary,#8f968839);font-weight:650}
button:disabled{opacity:.35;cursor:default}
section{margin-top:10px;display:block}
header{margin-bottom:7px;gap:8px;font-size:15px;font-weight:650}
small{font-size:13px;font-weight:450;opacity:.72;font-variant-numeric:tabular-nums}
.row{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:clamp(3px,.62vw,10px)}
img{display:block;width:100%;border-radius:5% / 2.3%}
.focus main{display:grid;grid-template-columns:repeat(${groups.length},1fr);gap:12px;max-width:${groups.length*410}px;margin:auto}
.focus section{margin-top:0}
@media(max-width:500px){button{padding:7px 8px;font-size:13px}header{font-size:14px}.focus main{gap:6px}small{font-size:11px}}
</style></head>
<body><nav aria-label="Ansicht">
<button id="prev" aria-label="Zurück">←</button>
<button id="multi">Serie</button>
<button id="single">${solo?'Einzelbild':'Einzelvergleich'}</button>
<button id="next" aria-label="Weiter">→</button></nav>
<main aria-live="polite"></main>
<script>
const groups=${JSON.stringify(groups)},max=${max}
const $=id=>document.getElementById(id)
let index=0,focusMode=false
function render(){
  const n=focusMode?1:innerWidth<510?3:4
  document.body.classList.toggle('focus',focusMode)
  document.body.style.setProperty('--n',n)
  $('multi').setAttribute('aria-pressed',String(!focusMode))
  $('single').setAttribute('aria-pressed',String(focusMode))
  $('prev').disabled=index===0
  $('next').disabled=index+n>=max
  document.querySelector('main').innerHTML=groups.map(({label,images})=>{
    const start=Math.min(index,Math.max(0,images.length-n))
    const end=Math.min(start+n,images.length)
    const count=(n===1?String(start+1):[start+1,end].join('–'))+' / '+images.length
    const frames=images.slice(start,end).map((src,i)=>'<img src="'+src+'" alt="'+label+', Bild '+(start+i+1)+'">').join('')
    return '<section><header>'+label+' <small>'+count+'</small></header><div class="row">'+frames+'</div></section>'
  }).join('')
}
function move(offset){
  const n=focusMode?1:innerWidth<510?3:4
  index=Math.max(0,Math.min(max-n,index+offset*n))
  render()
}
$('next').onclick=()=>move(1)
$('prev').onclick=()=>move(-1)
$('multi').onclick=()=>{focusMode=false;move(0)}
$('single').onclick=()=>{focusMode=true;move(0)}
document.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight')move(1)
  if(e.key==='ArrowLeft')move(-1)
  if(e.key==='Escape'&&focusMode){$('multi').click();$('single').focus()}
})
window.addEventListener('resize',()=>move(0))
render()
</script></body></html>`
await writeFile(solo?'codex/serie.html':'vergleich.html',html)
