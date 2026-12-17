export function validUser(user) {
  return typeof user === 'string' && /^[a-z\d](?:[a-z\d]|-(?!-|$)){0,38}$/i.test(user)
}

async function get(url, json = true) {
  const headers = { 'User-Agent': 'pimpMyGithub', 'Accept-Language': 'en-US' }
  if (url.startsWith('https://api.github.com/') && process.env.PMG_ACTION_TOKEN) {
    headers.Authorization = 'Bearer ' + process.env.PMG_ACTION_TOKEN
  }
  const response = await fetch(url, {
    signal: AbortSignal.timeout(15000),
    headers,
  })
  if (!response.ok)
    throw new Error(
      response.status === 404
        ? 'GitHub profile or file not found.'
        : response.status === 403 || response.status === 429
          ? 'GitHub rate limit reached. Try again later.'
          : 'GitHub is unavailable. Please retry.',
    )
  return json ? response.json() : response.text()
}

export function calendar(html) {
  const days = [
    ...html.matchAll(
      /<td [^>]*data-date="([\d-]+)"[^>]*data-level="([0-4])"[^>]*><\/td>\s*<tool-tip [^>]*>(No|[\d,]+) contributions? on /gi,
    ),
  ]
    .map(([, date, level, count]) => ({
      date,
      level: Number(level),
      count: Number(count.replaceAll(',', '')) || 0,
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
  if (
    days.length < 365 ||
    days.length > 371 ||
    days.some((day, i) => i && Date.parse(day.date) - Date.parse(days[i - 1].date) !== 86400000)
  )
    throw new Error('Could not read the GitHub contribution calendar. Please retry.')
  return days
}

export async function profile(user) {
  if (!validUser(user)) throw new Error('Enter a valid GitHub username.')
  const base = 'https://api.github.com/users/' + user
  const [account, page] = await Promise.all([
    get(base),
    get('https://github.com/users/' + user + '/contributions', false),
  ])
  const days = calendar(page)
  let stars = 0
  for (let i = 1; i <= Math.ceil(account.public_repos / 100); i++) {
    const repos = await get(base + '/repos?per_page=100&page=' + i)
    stars += repos.reduce((n, r) => n + r.stargazers_count, 0)
    if (repos.length < 100) break
  }
  return {
    user: account.login,
    name: account.name || account.login,
    bio: account.bio || '',
    followers: account.followers,
    repos: account.public_repos,
    stars,
    days,
  }
}

export async function remix(user) {
  if (!validUser(user)) throw new Error('Enter a valid GitHub username.')
  const config = await get(
    'https://raw.githubusercontent.com/' + user + '/' + user + '/HEAD/.pimpmygithub/profile.json',
  )
  return config.style
}
