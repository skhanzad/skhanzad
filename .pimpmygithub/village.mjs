// Each level costs 5 more XP than the last, up to 100 XP.
export function threshold(level) {
  const n = Math.min(level - 1, 19)
  return (5 * n * (n + 1)) / 2 + (level - n - 1) * 100
}

export const rewards = [
  'Founder’s hall',
  'Fishing pier',
  'First cottage',
  'Apple grove',
  'Windmill',
  'Bakery',
  'River crossing',
  'Watchtower',
  'Market stall',
  'Stone keep',
  'Fishing boat',
  'East cottage',
  'Hilltop shrine',
  'Flower garden',
  'Twin spires',
  'Harbor house',
  'Merchant ship',
  'Western turret',
  'Lamp posts',
  'Lighthouse',
  'Guild hall',
  'Royal banners',
  'Clock tower',
  'Sky lanterns',
  'Golden crown',
]

export function progress(xp, days) {
  const level =
    xp >= threshold(20)
      ? 20 + Math.floor((xp - threshold(20)) / 100)
      : Math.floor((1 + Math.sqrt(1 + 1.6 * xp)) / 2)
  const rank =
    level >= 25
      ? 'Kingdom'
      : level >= 20
        ? 'Citadel'
        : level >= 15
          ? 'City'
          : level >= 10
            ? 'Town'
            : level >= 5
              ? 'Village'
              : 'Hamlet'
  let streak = 0
  for (let i = days.length - (days.at(-1)?.count ? 1 : 2); i >= 0 && days[i].count; i--) streak++
  const active = days.slice(-7).filter((d) => d.count > 0).length
  return {
    xp,
    level,
    rank,
    streak,
    active,
    start: threshold(level),
    next: threshold(level + 1),
    reward: rewards[level] ?? 'Crown star ' + (level - rewards.length + 1),
  }
}

// A tiny indexed canvas keeps the pixel grid identical in Node, browsers and README images.
// Combine horizontal runs into a single SVG path for each color.
function canvas(width, height) {
  const rows = Array.from({ length: height }, () => new Array(width))
  function box(x, y, w, h, c) {
    for (let j = Math.max(0, y); j < Math.min(height, y + h); j++)
      rows[j].fill(c, Math.max(0, x), Math.max(0, x + w))
  }
  function line(x, y, u, v, c, w = 1, h = 1) {
    const n = Math.max(1, Math.abs(u - x), Math.abs(v - y))
    for (let i = 0; i <= n; i++)
      box(Math.round(x + ((u - x) * i) / n), Math.round(y + ((v - y) * i) / n), w, h, c)
  }
  function poly(c, ...points) {
    const ys = points.filter((_, i) => i % 2)
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const xs = []
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const y1 = points[j + 1],
          y2 = points[i + 1]
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y))
          xs.push(Math.round(points[j] + ((points[i] - points[j]) * (y - y1)) / (y2 - y1)))
      }
      xs.sort((a, b) => a - b)
      for (let k = 0; k < xs.length; k += 2) box(xs[k], y, xs[k + 1] - xs[k], 1, c)
    }
  }
  function svg() {
    const paths = new Map()
    rows.forEach((row, y) => {
      for (let x = 0; x < width;) {
        const c = row[x]
        let end = x + 1
        while (end < width && row[end] === c) end++
        if (c)
          paths.set(c, (paths.get(c) || '') + 'M' + x + ' ' + y + 'h' + (end - x) + 'v1H' + x + 'z')
        x = end
      }
    })
    return [...paths].map(([c, d]) => '<path fill="' + c + '" d="' + d + '"/>').join('')
  }
  return { box, line, poly, svg }
}

// Sky, horizon, lake, mountain, forest, grass and sunlit grass.
const palettes = new Map([
  ['twilight', ['#322064', '#ff8eb3', '#4931a1', '#794bb1', '#39286f', '#498067', '#9ecb69']],
  ['meadow', ['#50b8f5', '#fff6c2', '#259fc3', '#699fc5', '#2d7577', '#5da74b', '#c5e569']],
  ['sakura', ['#9368c7', '#ffdfc9', '#6454b6', '#ca88b4', '#684479', '#81a96b', '#e1df83']],
  ['sunset', ['#873665', '#ffbc65', '#733275', '#b65664', '#602952', '#a88542', '#fbd26a']],
  ['aurora', ['#122955', '#4be4cc', '#1d467e', '#328097', '#1f3c66', '#7ab8cc', '#eefaff']],
  ['neon', ['#191650', '#e453ff', '#24217f', '#6635a2', '#241859', '#266477', '#4cc7b9']],
])
function blend(a, b, t) {
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  const end = rgb(b)
  return (
    '#' +
    rgb(a)
      .map((v, i) =>
        Math.round(v * (1 - t) + end[i] * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

export function landscape({ level, active }, { theme, accent }) {
  const { box, line, poly, svg } = canvas(420, 150)
  const [sky, light, sea, ridge, forest, grass, lime] =
    palettes.get(theme) || palettes.get('twilight')
  const ink = '#261d49',
    cream = '#fff1c0',
    gold = '#ffb74a',
    wood = '#884661',
    pink = '#ff7081'
  let seed = 22
  const rand = (n) => (seed = (seed * 16807) % 2147483647) % n
  const dot = (x, y, c) => box(x, y, 1, 1, c)
  function disc(x, y, r, c) {
    for (let i = -r; i <= r; i++) {
      const w = Math.round(Math.sqrt(r * r - i * i))
      box(x - w, y + i, 2 * w + 1, 1, c)
    }
  }
  for (let i = 0; i < 68; i += 2) box(0, i, 420, 2, blend(sky, light, i / 66))
  for (let i = 0; i < 84; i += 3)
    box(0, 66 + i, 420, 3, blend(light, sea, Math.min(1, 0.3 + i / 47)))
  for (let i = 0; i < 100; i++) {
    const x = rand(420),
      y = rand(38)
    dot(x, y, cream)
    if (i % 12 === 0) {
      box(x - 1, y, 3, 1, cream)
      box(x, y - 1, 1, 3, cream)
    }
  }
  for (let i = 18; i >= 12; i -= 3)
    disc(336, 29, i, i === 12 ? cream : blend(light, cream, (18 - i) / 10))
  if (theme === 'twilight' || theme === 'aurora') disc(341, 25, 10, blend(sky, light, 0.38))
  for (let i = 0; i < 28; i++) {
    const x = rand(440) - 20,
      y = rand(30) + 15
    const cloud = blend(sky, light, Math.min(1, y / 52 + 0.22))
    box(x, y, 12 + rand(30), 2, cloud)
    box(x + 7, y - 2, 8 + rand(12), 2, cloud)
    box(x - 4, y + 3, 10, 1, light)
  }
  for (let i = 0; i < 420; i += 25) {
    const y = 31 + rand(20)
    poly(ridge, i - 49, 67, i, y, i + 46, 67)
    poly(blend(ridge, light, 0.37), i - 49, 67, i, y, i - 8, y + 11, i - 4, y + 10, i - 23, 67)
  }
  for (let i = 0; i < 420; i += 2) {
    const y = 59 - Math.round(6 * Math.sin(i * 0.043) + 3 * Math.cos(i * 0.15)) - rand(4)
    box(i, y, 2, 68 - y, forest)
    box(i, 68, 2, rand(6), ridge)
  }
  for (let i = 0; i < 670; i++) {
    const x = rand(420),
      y = 70 + rand(80)
    box(
      x,
      y,
      1 + rand(8),
      1,
      Math.abs(x - 336) < rand(32)
        ? cream
        : [ridge, light, forest, blend(sea, '#68ebff', 0.38)][rand(4)],
    )
  }
  function pine(x, y, h) {
    box(x - 1, y - 6, 3, 6, ink)
    for (let i = 0; i < 3; i++) {
      const w = Math.floor(h / 6) + i,
        b = y - 2 - i * Math.floor(h / 5)
      poly(ink, x - w - 1, b, x + 1, b - Math.floor(h * 0.56), x + w + 2, b)
      poly('#235067', x - w, b - 1, x, b - Math.floor(h * 0.56), x + 1, b)
      line(x - w + 2, b - 3, x, b - Math.floor(h * 0.56), theme === 'aurora' ? cream : '#49a49a')
    }
  }
  // Side headlands frame the bay.
  for (const x of [0, 419]) {
    disc(x, 73, 25, forest)
    for (let i = 0; i < 19; i++) pine(x + (x ? -1 : 1) * rand(48), 70 + i, 14 + rand(25))
    box(x - 49, 89, 98, 10, sea)
    for (let j = 0; j < 23; j++) box(x - 48 + rand(90), 89 + rand(8), rand(11), 1, forest)
  }
  const shore = [
    46, 87, 125, 49, 175, 54, 206, 40, 283, 56, 319, 52, 377, 84, 335, 104, 302, 103, 238, 131, 193,
    126, 158, 130, 113, 108, 90, 109,
  ]
  const island = (c, dy) => poly(c, ...shore.map((n, i) => (i % 2 ? n + dy : n)))
  island(forest, 18)
  island(ink, 15)
  island('#704061', 12)
  for (let i = 0; i < shore.length; i += 2) {
    const x = shore[i],
      y = shore[i + 1],
      u = shore[(i + 2) % shore.length],
      v = shore[(i + 3) % shore.length]
    for (let j = 0; j < Math.abs(u - x); j += 3) {
      const xx = x + j * Math.sign(u - x),
        yy = Math.round(y + ((v - y) * j) / Math.abs(u - x))
      box(xx, yy, 3, 6 + rand(9), [ink, '#502c57', '#935064', '#bd7164'][rand(4)])
    }
  }
  island(ink, 6)
  island('#306159', 4)
  island(lime, 2)
  island(grass, 0)
  const tile = (x, y, w, h, c) => poly(c, x - w, y, x, y - h, x + w, y, x, y + h)
  for (let i = 0; i < 450; i++) {
    const x = rand(252) - 126,
      y = rand(72) - 36
    if (Math.abs(y) + Math.abs(x) * 0.23 < 40)
      tile(x + 210, y + 87, rand(6) + 1, 1, rand(4) ? lime : '#386266')
  }
  // River, a pair of switchbacks and a waterfall at the lip of the island.
  for (const [c, w] of [
    ['#346c79', 16],
    ['#37adcf', 12],
    ['#81eced', 3],
  ]) {
    line(158, 56, 181, 77, c, w, 4)
    line(181, 77, 153, 94, c, w, 4)
    line(153, 94, 185, 114, c, w, 4)
    line(185, 114, 162, 130, c, w, 3)
  }
  for (let i = 0; i < 16; i++) {
    box(161 + i, 128, 1, 15, [sea, '#41a1e1', '#8ef5ff', '#ebfffa'][i % 4])
    box(161 + i, 141 + rand(3), 2, 2, cream)
  }
  for (let j = 0; j < 25; j++) box(151 + rand(27), 143 + rand(5), rand(8), 1, '#8ef5ff')
  for (const [a, b, x, y] of [
    [94, 87, 138, 108],
    [138, 108, 210, 74],
    [210, 74, 265, 101],
    [265, 101, 316, 78],
    [210, 74, 210, 119],
  ]) {
    line(a, b, x, y, '#c48967', 6, 5)
    line(a, b, x, y, '#f6cb83', 5, 3)
  }
  function tree(x, y) {
    tile(x + 2, y, 8, 3, '#315464')
    box(x - 1, y - 11, 3, 11, ink)
    const c =
      theme === 'sakura' || rand(3) === 0
        ? ['#a13772', '#f76394', '#ffb3b6']
        : ['#286459', '#7dc34a', '#cef37b']
    for (const [dx, dy] of [
      [-3, -8],
      [3, -9],
      [0, -13],
    ]) {
      disc(x + dx, y + dy, 5, ink)
      disc(x + dx, y + dy - 1, 4, c[0])
      disc(x + dx - 1, y + dy - 2, 3, c[1])
      box(x + dx - 2, y + dy - 5, 3, 2, c[2])
      if (level >= 4) box(x + dx, y + dy, 2, 2, pink)
    }
  }
  function flag(x, y) {
    box(x, y - 11, 1, 12, ink)
    box(x + 1, y - 10, 9, 5, pink)
    box(x + 1, y - 10, 8, 1, cream)
    box(x + 9, y - 9, 3, 2, pink)
    dot(x, y - 11, gold)
  }
  const roof = blend(accent, '#6d50cc', 0.25)
  function tower(x, y, h, r, c = roof) {
    box(x - r, y - h, r * 2 + 1, h, ink)
    box(x - r + 1, y - h, r * 2 - 1, h - 1, '#ad7e9c')
    box(x - r + 1, y - h, r, h - 1, '#ffe2a3')
    box(x - r, y - h + 3, 2 * r, 2, wood)
    for (let j = y - h + 7; j < y - 4; j += 10) {
      box(x - 2, j, 4, 6, ink)
      box(x - 1, j + 1, 2, 4, gold)
      box(x - 1, j + 1, 1, 3, cream)
    }
    poly(ink, x - r - 4, y - h + 3, x, y - h - r * 2 - 4, x + r + 5, y - h + 3)
    poly(c, x - r - 2, y - h + 1, x, y - h - r * 2 - 2, x + r + 3, y - h + 1)
    poly(blend(c, ink, 0.5), x, y - h + 1, x, y - h - r * 2 - 2, x + r + 3, y - h + 1)
    line(x - r - 2, y - h, x, y - h - r * 2 - 2, cream)
    box(x - 1, y - h - r * 2 - 3, 3, 3, gold)
  }
  function house(x, y, c = roof, h = 12, w = 12) {
    const b = y - h
    tile(x + 2, y - 2, w + 5, 7, '#305060')
    poly(ink, x - w - 1, b - 5, x + w + 1, b - 5, x + w + 1, y - 4, x, y + 2, x - w - 1, y - 4)
    poly('#efa879', x - w, b - 5, x, b, x, y, x - w, y - 5)
    poly('#97506d', x, b, x + w, b - 5, x + w, y - 5, x, y)
    line(x - w, b, x, b + 5, wood, 1, 2)
    line(x, b + 5, x + w, b, ink, 1, 2)
    for (const dx of [-w + 2, 3, w - 4]) {
      const yy = b + 4 - Math.floor((Math.abs(dx) * 4) / w)
      box(x + dx - 1, yy, 5, 7, ink)
      box(x + dx, yy + 1, 3, 4, gold)
      box(x + dx, yy + 1, 2, 3, cream)
    }
    box(x - 6, y - 9, 5, 8, ink)
    box(x - 5, y - 8, 3, 7, wood)
    dot(x - 3, y - 5, gold)
    box(x + w - 6, b - 14, 5, 13, ink)
    box(x + w - 5, b - 13, 2, 10, '#cf7665')
    poly(
      ink,
      x - w - 4,
      b - 3,
      x - Math.floor(w / 2),
      b - 16,
      x + w,
      b - 10,
      x + w + 4,
      b - 2,
      x,
      b + 5,
    )
    poly(c, x - w - 2, b - 3, x - Math.floor(w / 2), b - 14, x + 1, b + 3)
    poly(
      blend(c, ink, 0.35),
      x - Math.floor(w / 2),
      b - 14,
      x + w - 1,
      b - 9,
      x + w + 2,
      b - 3,
      x + 1,
      b + 3,
    )
    for (let i = 0; i < 3; i++) line(x + 1 - i * 2, b + 1 - i * 4, x + w - i, b - 4 - i * 2, c)
    line(x - w - 2, b - 3, x - Math.floor(w / 2), b - 14, cream)
    line(x - Math.floor(w / 2), b - 14, x + w - 1, b - 9, blend(c, cream, 0.62))
    box(x - 8, b - 6, 4, 5, ink)
    box(x - 7, b - 5, 2, 3, gold)
  }
  for (const [x, y] of [
    [78, 82],
    [97, 76],
    [134, 64],
    [147, 65],
    [161, 68],
    [178, 61],
    [241, 58],
    [256, 66],
    [288, 69],
    [308, 68],
    [336, 76],
    [354, 86],
  ])
    pine(x, y, 17 + rand(19))
  for (const [x, y] of [
    [68, 93],
    [124, 75],
    [246, 70],
    [282, 79],
    [330, 92],
    [298, 94],
    [90, 103],
    [211, 67],
  ])
    tree(x, y)
  tile(211, 71, 42, 15, ink)
  tile(211, 68, 42, 15, '#a480a4')
  tile(211, 66, 42, 15, '#ffda9d')
  if (level >= 10) {
    tower(211, 61, 25, 9)
    flag(211, 16)
    box(197, 44, 29, 19, wood)
    box(199, 45, 24, 18, '#e9a27b')
    for (let x = 199; x <= 221; x += 5) box(x, 41, 3, 5, cream)
  }
  if (level >= 8) tower(229, 65, 22, 6)
  if (level >= 15) tower(193, 65, 22, 6)
  house(211, 75, roof, 17, 15)
  if (level < 10) flag(204, 44)
  if (level >= 18) tower(181, 73, 15, 5, pink)
  if (level >= 22) {
    flag(181, 45)
    flag(229, 28)
  }
  if (level >= 25) {
    for (let i = 0; i < 3; i++) box(205 + i * 5, 29, 3, 6, gold)
    box(205, 33, 13, 4, gold)
    box(205, 33, 13, 1, cream)
    dot(211, 35, pink)
  }
  if (level >= 13) tower(275, 71, 15, 6, '#d5416a')
  if (level >= 5) {
    tower(105, 86, 18, 8, '#d84a57')
    for (const [dx, dy] of [
      [14, 7],
      [-7, 14],
      [-14, -7],
      [7, -14],
    ]) {
      line(105, 63, 105 + dx, 63 + dy, ink, 3, 3)
      line(105 + Math.trunc(dx / 3), 63 + Math.trunc(dy / 3), 105 + dx, 63 + dy, cream, 3, 3)
      line(106, 64, 106 + dx, 64 + dy, wood)
    }
    disc(106, 64, 3, ink)
    disc(106, 64, 2, gold)
  }
  if (level >= 6) house(144, 86, '#e85257')
  if (level >= 12) house(305, 81, '#438cdc')
  if (level >= 20) {
    tower(347, 93, 29, 6, '#ee435a')
    box(342, 70, 11, 5, cream)
    box(342, 82, 11, 4, pink)
    box(340, 68, 15, 2, ink)
    box(340, 75, 15, 2, ink)
    for (let i = 0; i < 3; i++) box(343 + i * 4, 70, 1, 5, gold)
  }
  if (level >= 23) {
    tower(252, 88, 28, 7)
    disc(252, 70, 5, ink)
    disc(252, 70, 4, cream)
    box(252, 67, 1, 4, ink)
    box(252, 70, 3, 1, ink)
  }
  if (level >= 7) {
    line(149, 95, 175, 83, ink, 3, 9)
    for (let i = 0; i < 14; i++) box(149 + 2 * i, 95 - i, 2, 6, i % 2 ? wood : '#fab377')
    for (const x of [149, 174])
      for (const y of [91, 99]) box(x, y - Math.floor((x - 149) / 2), 2, 6, ink)
  }
  if (level >= 3) house(117, 109, '#4886e6')
  if (level >= 16) house(280, 103, '#e46844')
  if (level >= 21) house(233, 118, roof, 14, 13)
  if (level >= 9) {
    box(190, 91, 14, 11, ink)
    box(192, 92, 10, 8, wood)
    for (let i = 0; i < 6; i++) box(188 + 3 * i, 89, 3, 6, i % 2 ? pink : cream)
    box(191, 98, 12, 2, gold)
  }
  for (const [x, y] of [
    [140, 116],
    [261, 111],
    [316, 100],
    [190, 124],
    [79, 100],
  ])
    tree(x, y)
  if (level >= 2) {
    line(104, 111, 69, 128, ink, 6, 6)
    for (let i = 0; i < 18; i++) box(69 + i * 2, 128 - i, 4, 4, i % 2 ? wood : '#f39763')
    for (const x of [71, 87, 103]) box(x, 125 - (x - 71) / 2, 2, 9, ink)
  }
  function ship(x, y) {
    poly(ink, x - 13, y, x + 14, y, x + 9, y + 6, x - 8, y + 6)
    box(x - 8, y + 2, 17, 2, wood)
    box(x, y - 20, 1, 21, ink)
    poly(cream, x - 10, y - 2, x - 1, y - 18, x - 1, y - 2)
    poly(pink, x + 2, y - 15, x + 10, y - 2, x + 2, y - 2)
    box(x - 4, y - 21, 5, 3, gold)
    box(x - 10, y + 7, 16, 1, light)
  }
  if (level >= 11) ship(362, 125)
  if (level >= 17) ship(45, 116)
  if (level >= 14)
    for (let i = 0; i < 54; i++) {
      const x = rand(17) + 201,
        y = rand(8) + 115
      box(x, y, 2, 2, i % 2 ? pink : cream)
    }
  if (level >= 19)
    for (const [x, y] of [
      [94, 90],
      [135, 103],
      [191, 83],
      [238, 89],
      [267, 98],
      [302, 86],
      [209, 116],
    ]) {
      box(x, y - 8, 1, 9, ink)
      disc(x, y - 9, 3, ink)
      disc(x, y - 9, 2, gold)
      dot(x, y - 9, cream)
    }
  if (level >= 24)
    for (const [x, y] of [
      [66, 33],
      [78, 19],
      [297, 27],
      [311, 20],
      [373, 39],
    ]) {
      box(x, y, 4, 6, pink)
      box(x + 1, y + 1, 2, 4, cream)
      box(x + 1, y + 6, 2, 1, ink)
    }
  // Extra stars form a constellation in the sky, one per level after the crown.
  if (level > 25) {
    const stars = [
      [104, 23],
      [117, 11],
      [135, 18],
      [148, 10],
      [163, 19],
      [253, 20],
      [263, 9],
      [279, 14],
      [291, 7],
      [303, 13],
    ]
    const color = [gold, '#75ecff', pink][Math.floor((level - 26) / 10) % 3]
    for (let i = 0; i <= (level - 26) % 10; i++) {
      const [x, y] = stars[i]
      if (i % 5 !== 0) line(...stars[i - 1], x, y, color)
      tile(x, y, 3, 4, color)
      dot(x, y, cream)
    }
  }
  // The weekly quest lights a festival garland between the gateposts.
  if (active >= 5) {
    for (const x of [186, 237]) box(x, 64, 1, 19, ink)
    for (let i = 0; i < 52; i++) {
      const y = 65 + Math.round(8 * Math.sin((i * Math.PI) / 51))
      dot(186 + i, y, ink)
      if (i % 5 === 2) {
        box(185 + i, y + 1, 3, 4, i % 2 ? pink : gold)
        dot(186 + i, y + 2, cream)
      }
    }
  }
  return '<g shape-rendering="crispEdges" transform="scale(2)">' + svg() + '</g>'
}
