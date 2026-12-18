// Ratchet de ESLint: falla solo si un archivo supera su número de problemas (errores + warnings) registrado
// en .eslint-baseline.json. Permite publicar mientras la deuda existente baja de forma gradual.
// Uso: node scripts/eslint-ratchet.cjs            -> verifica
//      node scripts/eslint-ratchet.cjs --update   -> regenera la línea base
const fs = require('fs')
const path = require('path')
const { ESLint } = require('eslint')

const ROOT = path.resolve(__dirname, '..')
const BASELINE = path.join(ROOT, '.eslint-baseline.json')
const PATTERNS = ['*/**/*.{js,jsx,tsx}']

async function collect () {
  const eslint = new ESLint({ cwd: ROOT, errorOnUnmatchedPattern: false })
  const results = await eslint.lintFiles(PATTERNS)
  const counts = {}
  for (const r of results) {
    const n = r.errorCount + r.warningCount
    if (n > 0) counts[path.relative(ROOT, r.filePath)] = n
  }
  return { results, counts, eslint }
}

async function main () {
  const { results, counts, eslint } = await collect()
  const total = Object.values(counts).reduce((a, b) => a + b, 0)

  if (process.argv.includes('--update')) {
    const sorted = Object.fromEntries(Object.keys(counts).sort().map(k => [k, counts[k]]))
    fs.writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n')
    console.log(`Línea base actualizada: ${total} problemas en ${Object.keys(sorted).length} archivos.`)
    return
  }

  const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {}
  const regressions = Object.keys(counts).filter(f => counts[f] > (baseline[f] ?? 0))

  if (regressions.length > 0) {
    const offending = results.filter(r => regressions.includes(path.relative(ROOT, r.filePath)))
    const formatter = await eslint.loadFormatter('stylish')
    console.error(await formatter.format(offending))
    for (const f of regressions) console.error(`${f}: ${counts[f]} problemas (línea base ${baseline[f] ?? 0})`)
    console.error('ESLint: hay problemas nuevos. Corrígelos antes de hacer push.')
    process.exit(1)
  }

  const baseTotal = Object.values(baseline).reduce((a, b) => a + b, 0)
  console.log(`ESLint ratchet OK: ${total} problemas (línea base ${baseTotal}).`)
  if (total < baseTotal) console.log('Hay menos problemas que en la línea base: ejecuta npm run lint:baseline para fijarla.')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
