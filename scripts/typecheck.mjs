// Runs nuxt typecheck and fails only on errors in this project.
// @grundtone/vue ships .vue sources that do not pass Nuxt 4's strict checks, so those are skipped.
import { spawnSync } from 'node:child_process'

const run = spawnSync('npx', ['nuxt', 'typecheck'], { encoding: 'utf8' })
const out = `${run.stdout}${run.stderr}`
const errors = out.split('\n').filter(line => / error TS\d+/.test(line) && !line.startsWith('node_modules/'))

if (errors.length) {
  console.error(errors.join('\n'))
  console.error(`\n${errors.length} type error(s) in project code`)
  process.exit(1)
}
console.log('Typecheck OK (project code)')
