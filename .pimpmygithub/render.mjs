import { landscape, progress } from './village.mjs'
export const widgets = ['banner', 'intro', 'stats', 'activity', 'village']
export const total = (p) => p.days.reduce((sum, d) => sum + d.count, 0)
export const number = (n) => n.toLocaleString('en-US')
const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/[\x00-\x1F]/g, ' ')
const rect = (x, y, w, h, c, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const sprites = {
  box: [
    '..bbbbbbbbbb.',
    '.bllwwlllllb.',
    'blbbbbbbbbbb.',
    'bllblllllllb.',
    'bllblwwwwwlb.',
    'bllblllllllb.',
    'bllblllllllb.',
    'bllblllllllb.',
    'bllbbbbbbbbb.',
    'bbwwwwwwwwb..',
    'bwwwwwwwwwb..',
    '.bbbbbbbbbbb.',
  ],
  star: [
    '......o......',
    '.....oyo.....',
    '.....oyo.....',
    '....oyyyo....',
    'ooooyyyyyoooo',
    'oyywwyyyyyyyo',
    '.oywyyyyyyyo.',
    '..oyyyyyyyo..',
    '..oyyyyyyyo..',
    '..oyyyoyyyo..',
    '.oyyoo.ooyyo.',
    '.ooo.....ooo.',
  ],
  fire: [
    '......r......',
    '.....rpr.....',
    '.....rppr....',
    '....rpppr....',
    '..r.rpoppr...',
    '..rrpooopr.r.',
    '.rppoooooprr.',
    '.rpoooyooopr.',
    '.rpooyyyooor.',
    '.roooywyyoor.',
    '..royywyyor..',
    '...royyyor...',
    '....rrrrr....',
  ],
  people: [
    '.....vvv.....',
    '....vuuuv....',
    '..vvvuwuvvv..',
    '.vuvvuuuvvuv.',
    '.vuvvuuuvvuv.',
    '..vv.vvv.vv..',
    '....vuuuv....',
    '.vvvuuwuuvvv.',
    'vuuvuuwuuvuuv',
    'vuuvuuuuuvuuv',
    'vvvvuuuuuvvvv',
    '...vvvvvvv...',
  ],
  leaf: [
    '........gggg',
    '.......gtttg',
    'gggg..gttttg',
    'gtttg.gtttg.',
    'gttttggggg..',
    '.ggggg......',
    '.....g......',
    '.....g......',
    '.....g......',
  ],
}
const colors = {
  r: '#d43c4a',
  p: '#ff6469',
  w: '#fff',
  o: '#d77f09',
  y: '#ffcf35',
  b: '#2262af',
  l: '#60afff',
  v: '#6132b9',
  u: '#ab88fc',
  g: '#168754',
  t: '#74dd69',
}
function sprite(key, x, y, size) {
  const pattern = sprites[key],
    unit = size / pattern[0].length
  return (
    `<g transform="translate(${x} ${y}) scale(${unit})" shape-rendering="crispEdges">` +
    pattern
      .map((row, i) =>
        [...row].map((c, j) => (c === '.' ? '' : rect(j, i, 1, 1, colors[c]))).join(''),
      )
      .join('') +
    '</g>'
  )
}

export function validate(style) {
  if (
    !style ||
    typeof style.accent !== 'string' ||
    !/^#[a-f0-9]{6}$/i.test(style.accent) ||
    !Array.isArray(style.order) ||
    style.order.length !== widgets.length ||
    !widgets.every((k) => style.order.includes(k)) ||
    !Array.isArray(style.hidden) ||
    new Set(style.hidden).size !== style.hidden.length ||
    !style.hidden.every((k) => widgets.includes(k)) ||
    widgets.every((k) => style.hidden.includes(k)) ||
    !['sans', 'mono', 'serif'].includes(style.font)
  )
    throw new Error('Unsupported profile design.')
  return {
    theme: style.theme,
    accent: style.accent,
    order: style.order,
    hidden: style.hidden,
    font: style.font,
  }
}

// Keep the village growing when old contributions roll off the calendar.
export function growth(days, previous = {}, historic = 0) {
  // Omit empty days so an idle project's daily refresh doesn't create a commit.
  const recent = Object.fromEntries(days.filter((d) => d.count > 0).map((d) => [d.date, d.count]))
  let bank = previous.bank || 0
  for (const [date, count] of Object.entries(previous.recent || {})) {
    if (!count) continue
    if (date < days[0].date) bank += count
    else recent[date] = Math.max(recent[date] || 0, count)
  }
  bank = Math.max(bank, historic)
  return { recent, bank, xp: bank + Object.values(recent).reduce((sum, n) => sum + n, 0) }
}

function measure(value) {
  return Array.from(value).reduce((sum, c) => sum + (/[^ -~]|[WM@]/u.test(c) ? 1 : 0.63), 0)
}

export function render(p, config, xp = total(p)) {
  const { accent, font, order, hidden } = validate(config.style)
  const family = { sans: 'Arial, sans-serif', mono: 'monospace', serif: 'Georgia, serif' }[font]
  const ink = '#191c2c',
    gray = '#606578'
  const text = (
    x,
    y,
    s,
    value,
    color = ink,
    bold = 400,
    anchor = 'start',
    face = 'Arial, sans-serif',
  ) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${face}" font-weight="${bold}" font-size="${s}" fill="${color}">${esc(value)}</text>`
  const svg = (height, content) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="${height}" viewBox="0 0 840 ${height}"><style>@media(prefers-color-scheme:dark){text[fill="${ink}"],text[fill="${gray}"]{fill:#eee}}</style>${content}</svg>`
  const assets = {}
  const name = config.name?.trim() || p.name.trim() || p.user
  const bio = (config.bio ?? p.bio).trim()
  const size = Math.min(34, 750 / (measure(name) + 8))
  const lines = []
  for (const ch of bio.replace(/\s+/gu, ' ')) {
    if (!lines.length || measure(lines.at(-1) + ch) > 47) {
      const prev = lines.at(-1) || ''
      const split = prev.lastIndexOf(' ')
      if (split > prev.length / 2) {
        lines[lines.length - 1] = prev.slice(0, split)
        lines.push(prev.slice(split + 1))
      } else lines.push('')
    }
    lines[lines.length - 1] += ch
  }
  const centered = (value, y, s, c, weight) => text(420, y, s, value, c, weight, 'middle', family)
  assets.intro = svg(
    57 + lines.length * 23,
    centered("Hey, I'm " + name + ' 👋', 39, size, accent, 700) +
      lines.map((line, i) => centered(line.trim(), 70 + i * 23, 17, gray, 400)).join(''),
  )
  const stats = [
    ['box', p.repos, 'Repositories'],
    ['star', p.stars, 'Stars earned'],
    ['people', p.followers, 'Followers'],
    ['fire', total(p), 'Contributions'],
  ]
  assets.stats = svg(
    88,
    stats
      .map(([key, n, label], i) => {
        const x = i * 213
        return (
          `<rect x="${x + 1}" y="1" width="199" height="86" rx="12" fill="none" stroke="#dedfe8"/>` +
          sprite(key, x + 20, 27, 35) +
          text(x + 70, 42, n >= 1000000 ? 19 : 25, number(n), ink, 700) +
          text(x + 70, 64, 14, label, gray)
        )
      })
      .join(''),
  )
  const heading = (title, detail) =>
    sprite('leaf', 1, 9, 22) +
    text(33, 26, 19, title, ink, 700, 'start', family) +
    text(838, 25, 15, detail, gray, 500, 'end')
  const step = 840 / Math.ceil(p.days.length / 7)
  const cell = (x, y, k) =>
    rect(x, y, step - 3, step - 3, '#eeeef4', 2.5) +
    (k
      ? `<g opacity="${[0, 0.25, 0.47, 0.72, 1][k]}">${rect(x, y, step - 3, step - 3, accent, 2.5)}</g>`
      : '')
  let month = -1
  const grid = p.days
    .map(({ date, level }, i) => {
      const d = new Date(date),
        x = Math.floor(i / 7) * step
      let title = ''
      if (i % 7 === 0 && d.getUTCMonth() !== month && x < 809 && (i !== 0 || d.getUTCDate() < 24)) {
        month = d.getUTCMonth()
        title = text(x, 58, 13, d.toLocaleString('en', { month: 'short', timeZone: 'UTC' }), gray)
      }
      return title + cell(x, 69 + (i % 7) * step, level)
    })
    .join('')
  assets.activity = svg(
    211,
    heading('Contribution activity', number(total(p)) + ' contributions in the last year') +
      grid +
      text(685, 202, 13, 'Less', gray) +
      [0, 1, 2, 3, 4].map((i) => cell(721 + i * 16, 191, i)).join('') +
      text(806, 202, 13, 'More', gray),
  )
  const village = progress(xp, p.days)
  const { level, start, next, streak, rank, reward } = village
  const prestige = level > 25 ? ' ★' + number(level - 25) : ''
  const scene = landscape(village, config.style)
  assets.village = svg(
    380,
    '<defs><clipPath id="card">' +
      rect(0, 0, 840, 380, 'white', 14) +
      '</clipPath></defs><g clip-path="url(#card)">' +
      scene +
      rect(0, 300, 840, 80, '#201937') +
      sprite('star', 21, 322, 37) +
      text(
        72,
        337,
        level >= 10000 ? 16 : 21,
        'Level ' + number(level),
        '#ffffff',
        700,
        'start',
        family,
      ) +
      text(72, 359, level >= 10000 ? 12 : 15, rank + prestige, '#ffda75', 600) +
      text(214, 333, 16, number(xp) + ' XP', '#ffffff', 700) +
      text(630, 333, 15, number(next - xp) + ' XP to ' + reward, '#ded7fa', 500, 'end') +
      rect(214, 347, 416, 10, '#463b63', 5) +
      rect(214, 347, (416 * (xp - start)) / (next - start), 10, '#be9aff', 5) +
      sprite('fire', 665, 323, 32) +
      text(707, 337, 19, streak + ' day' + (streak === 1 ? '' : 's'), '#ffffff', 700) +
      text(707, 358, 14, 'Active streak', '#cec6e7', 500) +
      '</g>',
  )
  const labels = {
    banner: 'Profile banner',
    intro: "Hey, I'm " + name + '! ' + bio,
    stats: 'Public repositories, stars, followers and contributions',
    activity: 'GitHub contribution calendar',
    village: config.project
      ? 'Pixel village grown from project commits'
      : 'Pixel village grown from GitHub activity',
  }
  const visible = order.filter((k) => !hidden.includes(k))
  const markdown =
    visible
      .map(
        (k) =>
          `<img src="./assets/${k}.${k === 'banner' ? 'png' : 'svg'}" width="100%" alt="${esc(labels[k]).replaceAll('"', '&quot;')}" />`,
      )
      .join('\n\n') + '\n'
  return { assets, visible, markdown, labels, village }
}
