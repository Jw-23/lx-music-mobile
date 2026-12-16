import { useCallback, useEffect, useRef, useState } from 'react'
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import PlaylistEditor from '@/components/PlaylistEditor'
import StackTransition from '@/components/common/StackTransition'
import { useHomeScrollLock } from '../../pagerScroll'
import MusicAddModal, { type MusicAddModalType } from '@/components/MusicAddModal'
import { useMyList, useActiveListId } from '@/store/list/hook'
import { useNavActiveId } from '@/store/common/hook'
import { design } from '@/theme/design'
import { useCollectionColors } from './colors'
import { useI18n } from '@/lang'
import { useLayout, useHorizontalMode } from '@/utils/hooks'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import { getListMusics, removeUserList, setActiveList } from '@/core/list'
import { updateSetting } from '@/core/common'
import { playList } from '@/core/player/player'
import { useRecentHistory } from '@/core/player/recentHistory'
import { LIST_IDS } from '@/config/constant'
import { confirmDialog, toast } from '@/utils/tools'
import { playRecent, RECENT_QUEUE } from '@/core/player/recentPlayback'
import RecentList from './RecentList'
import Artwork from './Artwork'
import playerState from '@/store/player/state'
import listState from '@/store/list/state'
import CollectionDetail from './CollectionDetail'
import PlaylistManager from './MyList'

type Route = 'overview' | 'recent' | 'playlist' | 'manage'
const EMPTY_SONGS: LX.Music.MusicInfo[] = []

export default () => {
  const wide = useHorizontalMode()
  const lists = useMyList()
  const activeId = useActiveListId()
  const navId = useNavActiveId()
  const recent = useRecentHistory()
  const colors = useCollectionColors()
  const t = useI18n()
  const { width, onLayout } = useLayout()
  const [route, setRoute] = useState<Route>('overview')
  const [recentVisit, setRecentVisit] = useState(0)
  const [detailVisible, setDetailVisible] = useState(false)
  useHomeScrollLock('nav_love', route !== 'overview' || detailVisible)
  const baseRoute = useRef<Route>('playlist')
  const managerOrigin = useRef<Route>('overview')
  const [query, setQuery] = useState('')
  const [songsByList, setSongsByList] = useState<Record<string, LX.Music.MusicInfo[]>>({})
  const [editorVisible, setEditorVisible] = useState(false)
  const [editingList, setEditingList] = useState<LX.List.UserListInfo>()
  const addRef = useRef<MusicAddModalType>(null)
  const list = lists.find(list => list.id === activeId) ?? (activeId === LIST_IDS.TEMP ? listState.tempList : undefined)
  const songs = songsByList[activeId] ?? EMPTY_SONGS
  const columns = Math.max(2, Math.min(4, Math.floor(width / 220)))
  const cardSize = Math.max(1, Math.floor((width - 40 - 16 * (columns - 1)) / columns))
  const recentSize = Math.max(96, Math.min(146, Math.round(width * 0.32)))

  useEffect(() => {
    let cancelled = false
    let revision = 0
    const refresh = () => {
      const current = ++revision
      void Promise.all([...lists, listState.tempList].map(async(list) => [list.id, [...await getListMusics(list.id)]] as [string, LX.Music.MusicInfo[]])).then(data => {
        if (!cancelled && current === revision) setSongsByList(Object.fromEntries(data))
      }).catch(() => { if (!cancelled) toast(t('library_save_failed')) })
    }
    refresh()
    global.app_event.on('myListMusicUpdate', refresh)
    return () => { cancelled = true; global.app_event.off('myListMusicUpdate', refresh) }
  }, [lists, t])

  useEffect(() => {
    const jump = () => {
      const id = playerState.playMusicInfo.listId
      if (id === LIST_IDS.TEMP && listState.tempListMeta.id === RECENT_QUEUE) {
        global.lx.jumpMyListPosition = false
        setRecentVisit(value => value + 1)
        setRoute('recent')
        return
      }
      if (id) setActiveList(id)
      setRoute('playlist')
      // The detail list consumes this flag after mounting.
      global.lx.jumpMyListPosition = true
    }
    global.app_event.on('jumpListPosition', jump)
    return () => { global.app_event.off('jumpListPosition', jump) }
  }, [])

  const back = useCallback(() => {
    if (navId !== 'nav_love' || route === 'overview') return false
    setRoute(route === 'manage' ? managerOrigin.current : 'overview')
    return true
  }, [navId, route])
  useBackHandler(back)
  useEffect(() => {
    // List and selection events can arrive in separate React renders after creation.
    // Consult the store before treating an intermediate missing selection as deletion.
    if (route === 'playlist' && !list && listState.activeListId !== LIST_IDS.TEMP && !listState.allList.some(item => item.id === listState.activeListId)) setRoute('overview')
  }, [list, route])

  const openList = (id: string) => { setActiveList(id); setRoute('playlist') }
  const create = () => { setEditingList(undefined); setEditorVisible(true) }
  const playSong = async(id: string) => {
    try { await playRecent(recent, id) } catch { toast(t('library_play_failed')) }
  }
  const playPlaylist = async(shuffle = false) => {
    if (!songs.length) return
    try {
      updateSetting({ 'player.togglePlayMethod': shuffle ? 'random' : 'listLoop' })
      await playList(activeId, shuffle ? Math.floor(Math.random() * songs.length) : 0)
    } catch { toast(t('library_play_failed')) }
  }
  const deletePlaylist = async() => {
    if (!list || list.id === LIST_IDS.DEFAULT || list.id === LIST_IDS.LOVE) return
    if (!await confirmDialog({ message: t('library_delete_confirm', { name: list.name }) })) return
    try { await removeUserList([list.id]); setRoute('overview') } catch { toast(t('library_save_failed')) }
  }
  const manage = () => { managerOrigin.current = 'overview'; setRoute('manage') }
  useEffect(() => {
    const showManager = (visible: boolean) => {
      if (visible) { managerOrigin.current = route === 'overview' ? 'overview' : 'playlist'; setRoute('manage') } else setRoute('playlist')
    }
    global.app_event.on('changeLoveListVisible', showManager)
    return () => { global.app_event.off('changeLoveListVisible', showManager) }
  }, [route])
  const renderScreen = (screenRoute: Route) => <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, (wide || screenRoute !== 'overview') && { flexDirection: 'row', alignItems: 'center', gap: 20 }]}>
        {screenRoute !== 'overview' ? <Pressable style={styles.back} onPress={() => { setRoute(screenRoute === 'manage' ? managerOrigin.current : 'overview') }} accessibilityRole="button" accessibilityLabel={t('library_back')}><Icon name="chevron-left" size={20} color={colors.accent} /><Text color={colors.accent} size={17}>{t('library_title')}</Text></Pressable> : null}
        <View style={[styles.heading, (wide || screenRoute !== 'overview') && { flex: 1 }]}>
          <Text color={colors.text} size={screenRoute !== 'overview' ? 17 : wide ? 24 : design.type.largeTitle} style={styles.largeTitle} accessibilityRole="header" numberOfLines={1}>{t(screenRoute === 'overview' ? 'library_title' : screenRoute === 'recent' ? 'library_recent' : screenRoute === 'manage' ? 'library_manage' : 'library_playlists')}</Text>
          {screenRoute === 'overview' ? <Pressable style={[styles.action, { backgroundColor: colors.surface, borderRadius: 22 }]} onPress={create} accessibilityRole="button" accessibilityLabel={t('library_new_playlist')}><Text size={32} color={colors.accent}>+</Text></Pressable> : null}
        </View>
      </View>
      {screenRoute === 'overview' ? <FlatList
        data={lists.filter(list => list.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))}
        key={columns} numColumns={columns} keyExtractor={item => item.id} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.overview}
        columnWrapperStyle={{ gap: 16 }}
        ListHeaderComponent={<>
          <View style={styles.sectionHeading}>
            <Pressable style={styles.recentLink} onPress={() => { setRoute('recent') }} accessibilityRole="button" accessibilityLabel={t('library_recent')}>
              <Text color={colors.text} size={22} numberOfLines={1} style={{ fontWeight: '700', flexShrink: 1 }}>{t('library_recent')}</Text>
              {recent.length ? <Text size={15} color={colors.accent} style={{ marginLeft: 'auto' }}>{t('library_all')}</Text> : null}
              <Icon name="chevron-right" rawSize={15} color={colors.secondary} />
            </Pressable>
          </View>
          {recent.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 8 }}>
              {recent.slice(0, 8).map(entry => <Pressable key={entry.musicInfo.id} style={({ pressed }) => ({ width: recentSize, opacity: pressed ? 0.68 : 1 })} onPress={async() => playSong(entry.musicInfo.id)} accessibilityRole="button" accessibilityLabel={`${t('library_play')} ${entry.musicInfo.name}`}>
                <Artwork songs={[entry.musicInfo]} size={recentSize} seed={entry.musicInfo.id} />
                <View style={styles.playBadge}><Icon name="play" rawSize={13} color="#FFFFFF" /></View>
                <Text size={15} numberOfLines={1} style={{ marginTop: 8, fontWeight: '500' }}>{entry.musicInfo.name}</Text><Text size={13} color={colors.secondary} numberOfLines={1}>{entry.musicInfo.singer}</Text>
              </Pressable>)}
            </ScrollView>
          ) : <View style={[styles.recentEmpty, { backgroundColor: colors.surface }]}>
            <Icon name="music_time" size={22} color={colors.accent} />
            <Text style={{ flex: 1 }} size={15} color={colors.secondary}>{t('library_recent_empty_hint')}</Text>
          </View>}
          <View style={[styles.sectionHeading, { marginTop: 16 }]}>
            <Text color={colors.text} size={22} style={styles.sectionTitle}>{t('library_playlists')}</Text>
            <Pressable style={styles.action} onPress={manage} accessibilityRole="button"><Text size={15} color={colors.accent}>{t('library_manage')}</Text></Pressable>
          </View>
          <View style={[styles.filter, { backgroundColor: colors.surface }]}>
            <Icon name="search-2" rawSize={17} color={colors.secondary} />
            <TextInput value={query} onChangeText={setQuery} placeholder={t('library_filter')} accessibilityLabel={t('library_filter')} placeholderTextColor={colors.secondary} style={{ flex: 1, fontSize: 16, color: colors.text, minHeight: 44, paddingHorizontal: 10 }} />
            {query ? <Pressable accessibilityRole="button" accessibilityLabel={t('library_close')} onPress={() => { setQuery('') }} style={styles.action}><Icon name="close" size={15} color={colors.secondary} /></Pressable> : null}
          </View>
        </>}
        renderItem={({ item }) => <Pressable style={({ pressed }) => [styles.card, { width: cardSize, opacity: pressed ? 0.7 : 1 }]} onPress={() => { openList(item.id) }} accessibilityRole="button" accessibilityLabel={`${item.name}, ${t('library_song_count', { count: songsByList[item.id]?.length ?? 0 })}`}>
          <Artwork songs={songsByList[item.id] ?? EMPTY_SONGS} size={cardSize} seed={item.id} favorite={item.id === LIST_IDS.LOVE} />
          <Text color={colors.text} size={17} numberOfLines={1} style={styles.cardTitle}>{item.name}</Text>
          <Text size={13} color={colors.secondary}>{t('library_song_count', { count: songsByList[item.id]?.length ?? 0 })}</Text>
        </Pressable>}
        ListEmptyComponent={<Text style={styles.emptyHint} color={colors.secondary}>{t('library_no_matches')}</Text>}
      /> : screenRoute === 'manage' ? <PlaylistManager /> : screenRoute === 'recent' ? <RecentList key={recentVisit} entries={recent} onAdd={musicInfo => { addRef.current?.show({ musicInfo, listId: '', isMove: false }) }} /> : <>
        <View style={wide ? { flexDirection: 'row', alignItems: 'center' } : undefined}>
        <View style={[styles.playlistSummary, wide && { flex: 1 }]}>
          <Artwork songs={songs} size={wide ? 48 : 72} seed={activeId} favorite={list?.id === LIST_IDS.LOVE} />
          <View style={{ flex: 1, paddingLeft: 16 }}><Text color={colors.text} size={22} style={{ fontWeight: '700' }} numberOfLines={2}>{list?.name}</Text><Text size={13} color={colors.secondary}>{t('library_song_count', { count: songs.length })}</Text></View>
          {list && 'locationUpdateTime' in list ? <Pressable style={styles.action} onPress={() => { setEditingList(list); setEditorVisible(true) }} accessibilityRole="button" accessibilityLabel={t('library_rename')}><Text size={15} color={colors.accent}>{t('list_rename')}</Text></Pressable> : null}
        </View>
        <View style={[styles.playActions, wide && { width: 260, paddingHorizontal: 12, paddingBottom: 0 }]}>
          <Pressable disabled={!songs.length} onPress={async() => playPlaylist()} accessibilityRole="button" style={[styles.playButton, { backgroundColor: colors.surface, opacity: songs.length ? 1 : 0.5 }]}><Icon name="play" size={16} color={colors.accent} /><Text size={17} color={colors.accent} style={{ marginLeft: 10, fontWeight: '600' }}>{t('library_play')}</Text></Pressable>
          <Pressable disabled={!songs.length} onPress={async() => playPlaylist(true)} accessibilityRole="button" style={[styles.playButton, { backgroundColor: colors.surface, opacity: songs.length ? 1 : 0.5 }]}><Icon name="list-random" size={20} color={colors.accent} /><Text size={17} color={colors.accent} style={{ marginLeft: 10, fontWeight: '600' }}>{t('library_shuffle')}</Text></Pressable>
          {list && 'locationUpdateTime' in list ? <Pressable style={styles.action} onPress={deletePlaylist} accessibilityRole="button" accessibilityLabel={t('library_delete_playlist')}><Icon name="remove" size={20} color={colors.destructive} /></Pressable> : null}
        </View>
        </View>
        <View style={{ flex: 1 }}>
          <CollectionDetail />
        </View>
      </>}
    </View>
  if (route !== 'overview' && route !== 'manage') baseRoute.current = route
  if (route === 'manage' && managerOrigin.current === 'overview') baseRoute.current = 'manage'
  const detail = <StackTransition onBack={back} detailKey={route === 'manage' && managerOrigin.current === 'playlist' ? 'manager' : undefined} detail={renderScreen('manage')}>
    {renderScreen(baseRoute.current)}
  </StackTransition>
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }} onLayout={onLayout}>
      <StackTransition onBack={route === 'manage' && managerOrigin.current === 'playlist' ? undefined : back} detailKey={route === 'overview' ? undefined : 'library-detail'} detail={detail} onVisibleChange={setDetailVisible}>
        {renderScreen('overview')}
      </StackTransition>
      <PlaylistEditor visible={editorVisible} list={editingList} onClose={() => { setEditorVisible(false) }} onCreated={openList} />
      <MusicAddModal ref={addRef} />
    </View>
  )
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  heading: { flexDirection: 'row', alignItems: 'center' },
  largeTitle: { flex: 1, fontWeight: '700', letterSpacing: -0.45 },
  back: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 6, alignSelf: 'flex-start' },
  overview: { paddingHorizontal: 20, paddingBottom: 28 },
  recentLink: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  recentEmpty: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16 },
  playBadge: { position: 'absolute', right: 9, top: 9, backgroundColor: 'rgba(0,0,0,0.48)', width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', marginTop: 4, marginBottom: 6 },
  sectionTitle: { fontWeight: '700', flex: 1 },
  action: { minWidth: 44, minHeight: 44, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  filter: { flexDirection: 'row', alignItems: 'center', borderRadius: 13, paddingLeft: 14, marginBottom: 18 },
  card: { paddingBottom: 20, minWidth: 0 },
  cardTitle: { marginTop: 9, marginBottom: 3, fontWeight: '600' },
  emptyHint: { textAlign: 'center', marginVertical: 12, lineHeight: 23 },
  playlistSummary: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  playActions: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingBottom: 16 },
  playButton: { flex: 1, flexDirection: 'row', minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
})
