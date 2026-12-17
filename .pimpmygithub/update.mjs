import { readFile, writeFile } from 'node:fs/promises'
import { profile } from './github.mjs'
import { render, growth } from './render.mjs'
const read = async (name) => JSON.parse(await readFile('.pimpmygithub/' + name + '.json', 'utf8'))
const config = await read('profile')
const previous = await read('growth')
const p = config.project
  ? (await import('./project.mjs')).projectProfile('.', config)
  : await profile(config.user)
const state = growth(p.days, previous, p.bank)
const { assets, visible } = render(p, config, state.xp)
for (const key of visible) {
  if (key !== 'banner') await writeFile('assets/' + key + '.svg', assets[key])
}
await writeFile('.pimpmygithub/growth.json', JSON.stringify(state) + '\n')
