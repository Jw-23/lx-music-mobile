import { LIST_IDS } from '@/config/constant'
import { setTempList } from '@/core/list'
import { playListById } from './player'
import { clearPlayedList } from './playedList'
import type { RecentEntry } from './recentHistoryModel'

export const RECENT_QUEUE = 'recent-history'
let request = 0

// The history store reorders on playerPlaying. Keep playback anchored to
// the visible results at the time of the tap, including local files.
export const playRecent = async(entries: RecentEntry[], id: string) => {
  if (!entries.some(entry => entry.musicInfo.id === id)) return
  const revision = ++request
  const songs = entries.map(({ musicInfo }) => {
    const song = { ...musicInfo }
    song.meta = { ...musicInfo.meta }
    return song
  })
  await setTempList(RECENT_QUEUE, songs)
  if (revision !== request) return
  // Different snapshots share the temporary list ID, but not shuffle history.
  clearPlayedList()
  await playListById(LIST_IDS.TEMP, id)
}
