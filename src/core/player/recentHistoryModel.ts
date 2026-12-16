export interface RecentEntry {
  musicInfo: LX.Music.MusicInfo
  playedAt: number
}

export const RECENT_LIMIT = 200

export const addRecentEntry = (entries: RecentEntry[], musicInfo: LX.Music.MusicInfo, playedAt: number): RecentEntry[] => [
  { musicInfo, playedAt },
  ...entries.filter(entry => entry.musicInfo.id !== musicInfo.id),
].slice(0, RECENT_LIMIT)

export const parseRecentEntries = (data: unknown): RecentEntry[] => {
  if (!Array.isArray(data)) return []
  const ids = new Set<string>()
  return data.filter((entry: RecentEntry) => {
    const music = entry?.musicInfo
    if (!music || typeof music.id !== 'string' || typeof music.name !== 'string' || typeof music.singer !== 'string' || !music.meta || !['local', 'kw', 'kg', 'tx', 'wy', 'mg'].includes(music.source) || !Number.isFinite(entry.playedAt) || Math.abs(entry.playedAt) > 8.64e15 || ids.has(music.id)) return false
    ids.add(music.id)
    return true
  }).slice(0, RECENT_LIMIT)
}

export const filterRecentEntries = (entries: RecentEntry[], query: string) => {
  const term = query.trim().toLocaleLowerCase()
  if (!term) return entries
  return entries.filter(({ musicInfo }) => [musicInfo.name, musicInfo.singer, musicInfo.meta.albumName]
    .some(value => typeof value === 'string' && value.toLocaleLowerCase().includes(term)))
}

export const recentTime = (playedAt: number, now: Date) => {
  const date = new Date(playedAt)
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const two = (n: number) => String(n).padStart(2, '0')
  const time = `${two(date.getHours())}:${two(date.getMinutes())}`
  if (date.toDateString() === now.toDateString()) return { day: 'library_recent_today', time } as const
  if (date.toDateString() === yesterday.toDateString()) return { day: 'library_recent_yesterday', time } as const
  const year = date.getFullYear() === now.getFullYear() ? '' : `${date.getFullYear()}/`
  return { day: null, time: `${year}${two(date.getMonth() + 1)}/${two(date.getDate())} ${time}` } as const
}
