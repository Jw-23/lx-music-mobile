import { useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import { setNavActiveId, updateSetting } from '@/core/common'
import { clearRecentHistory, removeRecentMusic } from '@/core/player/recentHistory'
import { filterRecentEntries, recentTime, type RecentEntry } from '@/core/player/recentHistoryModel'
import { playRecent } from '@/core/player/recentPlayback'
import { useI18n } from '@/lang'
import { usePlayerMusicInfo } from '@/store/player/hook'
import { confirmDialog, toast } from '@/utils/tools'
import Artwork from './Artwork'
import { useCollectionColors } from './colors'

interface Props {
  entries: RecentEntry[]
  onAdd: (music: LX.Music.MusicInfo) => void
}

export default ({ entries, onAdd }: Props) => {
  const t = useI18n()
  const colors = useCollectionColors()
  const player = usePlayerMusicInfo()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(false)
  const list = useRef<FlatList<RecentEntry>>(null)
  // Preserve scroll position and row order on replay. Reopening shows latest first.
  const [order] = useState(() => entries.map(entry => entry.musicInfo.id))
  const results = useMemo(() => {
    const byId = new Map(entries.map(entry => [entry.musicInfo.id, entry]))
    const known: RecentEntry[] = []
    for (const id of order) {
      const entry = byId.get(id)
      if (entry) { known.push(entry); byId.delete(id) }
    }
    return filterRecentEntries([...byId.values(), ...known], query)
  }, [entries, order, query])
  useEffect(() => {
    if (!entries.length) { setEditing(false); setQuery('') }
  }, [entries.length])
  const search = (value: string) => {
    setQuery(value)
    list.current?.scrollToOffset({ offset: 0, animated: false })
  }
  const play = async(id: string, all = false) => {
    try {
      if (all) updateSetting({ 'player.togglePlayMethod': 'listLoop' })
      await playRecent(results, id)
    } catch { toast(t('library_play_failed')) }
  }
  const remove = async(id?: string) => {
    if (id == null && !await confirmDialog({ message: t('library_clear_confirm') })) return
    try {
      if (id == null) await clearRecentHistory()
      else await removeRecentMusic(id)
    } catch { toast(t('library_save_failed')) }
  }
  if (!entries.length) {
    return <View style={styles.empty}>
      <Icon name="music_time" rawSize={44} color={colors.accent} />
      <Text size={21} style={styles.emptyTitle}>{t('library_recent_empty')}</Text>
      <Text color={colors.secondary} style={styles.hint}>{t('library_recent_empty_hint')}</Text>
      <Pressable style={styles.action} onPress={() => { setNavActiveId('nav_search') }} accessibilityRole="button"><Text size={17} color={colors.accent}>{t('library_search')}</Text></Pressable>
    </View>
  }

  const now = new Date()
  return <FlatList
    ref={list} data={results} keyExtractor={item => item.musicInfo.id}
    keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
    contentContainerStyle={styles.content}
    stickyHeaderIndices={editing ? [0] : undefined}
    ListHeaderComponent={<View style={{ backgroundColor: colors.background }}>
      <View style={[styles.search, { backgroundColor: colors.surface }]}>
        <Icon name="search-2" rawSize={17} color={colors.secondary} />
        <TextInput value={query} onChangeText={search} autoCorrect={false} returnKeyType="search"
          accessibilityLabel={t('library_recent_search')} placeholder={t('library_recent_search')}
          placeholderTextColor={colors.secondary} style={[styles.input, { color: colors.text }]} />
        {query ? <Pressable onPress={() => { search('') }} accessibilityRole="button" accessibilityLabel={t('library_close')} style={styles.action}><Icon name="close" rawSize={14} color={colors.secondary} /></Pressable> : null}
      </View>
      <View style={styles.toolbar}>
        {editing
          ? !query.trim() && <Pressable accessibilityRole="button" accessibilityLabel={t('library_clear')} style={styles.action} onPress={async() => remove()}>
              <Text size={16} color={colors.destructive}>{t('library_recent_clear')}</Text>
            </Pressable>
          : <Pressable accessibilityRole="button" disabled={!results.length} style={styles.action} onPress={async() => play(results[0].musicInfo.id, true)}>
              <Icon name="play" rawSize={15} color={results.length ? colors.accent : colors.secondary} />
              <Text size={16} color={results.length ? colors.accent : colors.secondary} style={{ fontWeight: '600' }}>{t('play_all')}</Text>
            </Pressable>}
        <Text size={13} numberOfLines={1} style={{ flex: 1 }} color={colors.secondary}>{t(results.length === 1 ? 'library_song_count_one' : 'library_song_count', { count: results.length })}</Text>
        <Pressable accessibilityRole="button" style={styles.action} onPress={() => { setEditing(!editing) }}>
          <Text size={16} color={colors.accent}>{t(editing ? 'library_done' : 'library_recent_edit')}</Text>
        </Pressable>
      </View>
    </View>}
    ListEmptyComponent={<Text color={colors.secondary} style={styles.hint}>{t('library_recent_no_matches')}</Text>}
    renderItem={({ item: { musicInfo: music, playedAt } }) => {
      const { day, time } = recentTime(playedAt, now)
      const stamp = day ? t(day) + ' ' + time : time
      const active = player.id === music.id
      return <View style={[styles.row, { borderBottomColor: colors.separator }]}>
        <Pressable style={({ pressed }) => [styles.main, pressed && { opacity: 0.65 }]} disabled={editing} onPress={async() => play(music.id)}
          accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={[t('library_play'), music.name, music.singer, stamp].join(', ')}>
          <Artwork songs={[music]} size={50} seed={music.id} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text size={17} numberOfLines={1} color={active ? colors.accent : colors.text} style={{ fontWeight: '500' }}>{music.name}</Text>
            <View style={styles.metadata}>
              {music.singer ? <Text size={13} numberOfLines={1} color={colors.secondary} style={{ flexShrink: 1 }}>{music.singer}</Text> : null}
              <Text size={12} color={colors.secondary}>{music.singer ? ' · ' : ''}{stamp}</Text>
            </View>
          </View>
        </Pressable>
        {editing
          ? <Pressable style={styles.action} onPress={async() => remove(music.id)} accessibilityRole="button" accessibilityLabel={t('library_recent_remove') + ' ' + music.name}><Text color={colors.destructive}>{t('delete')}</Text></Pressable>
          : <Pressable style={styles.action} onPress={() => { onAdd(music) }} accessibilityRole="button" accessibilityLabel={t('library_add') + ' ' + music.name}><Text size={26} color={colors.accent}>+</Text></Pressable>}
      </View>
    }}
  />
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  search: { flexDirection: 'row', alignItems: 'center', borderRadius: 13, paddingLeft: 14 },
  input: { flex: 1, fontSize: 16, minHeight: 44, paddingHorizontal: 10 },
  toolbar: { flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 56 },
  action: { minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 72, borderBottomWidth: StyleSheet.hairlineWidth },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingRight: 6 },
  metadata: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { fontWeight: '600', marginTop: 18, textAlign: 'center' },
  hint: { textAlign: 'center', marginVertical: 12, lineHeight: 23 },
})
