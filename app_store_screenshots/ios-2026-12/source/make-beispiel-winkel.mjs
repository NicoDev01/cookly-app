// Erzeugt render-beispiel-winkel.mjs aus render.mjs: gleiche Folien, Telefone abwechselnd gekippt.
// Ausgabe landet in ios-2026-12/beispiel-winkel/, die echten Bilder bleiben unberührt.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('./', import.meta.url))
let code = readFileSync(dir + 'render.mjs', 'utf8')
const swap = (from, to) => {
  if (!code.includes(from)) throw Error('Nicht gefunden: ' + from)
  code = code.replace(from, to)
}
swap("const output = fileURLToPath(new URL('../', import.meta.url))",
  "const output = fileURLToPath(new URL('../beispiel-winkel/', import.meta.url))\nconst srcDir = fileURLToPath(new URL('./', import.meta.url))")
swap("readFile(join(output, 'source', file))", 'readFile(join(srcDir, file))')
swap("process.chdir(root)", "process.chdir(root)\nawait mkdir(output, { recursive: true })")
swap('top:${top}px;--r:', 'top:${top}px;transform:rotate(${[0, -6, 0, 5, -5, 0, 4, 0][i]}deg);--r:')
swap('${cards.map(([, line1, line2, shot, w, top, layers]) =>', '${cards.map(([, line1, line2, shot, w, top, layers], i) =>')
swap('[[1320, 2868], [1206, 2622]]', '[[1206, 2622]]')
swap("'uebersicht.png'", "'uebersicht-winkel.png'")
writeFileSync(dir + 'render-beispiel-winkel.mjs', code)
