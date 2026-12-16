import { memo, useCallback, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useKeyboard, useHorizontalMode } from '@/utils/hooks'
import { useDesignColors } from '@/theme/design'
import { useSettingValue } from '@/store/setting/hook'
import { useIsPlay, usePlayerMusicInfo, usePlayMusicInfo, useProgress, useStatusText } from '@/store/player/hook'
import { useNavActiveId, usePageVisible } from '@/store/common/hook'
import { COMPONENT_IDS, NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useI18n } from '@/lang'
import { setNavActiveId } from '@/core/common'
import { playNext, playPrev, togglePlay } from '@/core/player/player'
import { navigations } from '@/navigation'
import commonState from '@/store/common/state'
import Image from '@/components/common/Image'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import { toast } from '@/utils/tools'
import useTVMode from '@/utils/hooks/useTVMode'
import QueueButton from '@/components/player/QueueButton'

export default memo(({ isHome = false }: { isHome?: boolean }) => {
  const { keyboardShown } = useKeyboard()
  const tv = useTVMode()
  const active = useNavActiveId()
  const colors = useDesignColors()
  const t = useI18n()
  const music = usePlayerMusicInfo()
  const current = usePlayMusicInfo()
  const isPlay = useIsPlay()
  const status = useStatusText()
  const [autoUpdate, setAutoUpdate] = useState(true)
  const [trackWidth, setTrackWidth] = useState(0)
  const wide = useHorizontalMode()
  const allowSeek = useSettingValue('common.allowProgressBarSeek')
  const seek = allowSeek && !wide
  const { progress, maxPlayTime, nowPlayTimeStr } = useProgress(autoUpdate)
  const autoHide = useSettingValue('common.autoHidePlayBar')
  usePageVisible([COMPONENT_IDS.home], useCallback((visible) => { if (isHome) setAutoUpdate(visible) }, [isHome]))
  if ((autoHide && keyboardShown) || (!music.id && (!isHome || active === 'nav_search'))) return null
  const open = () => {
    if (music.id) navigations.pushPlayDetailScreen(commonState.componentIds.home!)
    else setNavActiveId('nav_search')
  }
  const info = current.musicInfo
  const local = info && ('progress' in info ? info.metadata.musicInfo : info).source === 'local'
  const playbackStatus = Object.values(global.i18n.messages).some(message => message.lyric__load_error === status) ? '' : status
  const subtitle = music.id ? playbackStatus || music.singer || t(local ? 'library_local_music' : 'library_now_playing') : t('library_empty_hint')
  if (!music.id) {
    return <Pressable onPress={open} accessibilityRole="button" style={[styles.container, styles.empty, { backgroundColor: colors.surface, borderColor: colors.separator }]}>
      <Icon name="search-2" rawSize={19} color={colors.accent} />
      <Text size={16} color={colors.text} style={{ flex: 1 }}>{t('library_choose_music')}</Text>
      <Icon name="chevron-right" rawSize={14} color={colors.secondary} />
    </Pressable>
  }
  return <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.separator }]}>
    <View style={styles.row}>
      <Pressable style={styles.info} onPress={open} onLongPress={() => { if (current.listId) global.app_event.jumpListPosition() }} accessibilityRole="button" accessibilityLabel={music.id ? `${t('library_now_playing')} ${music.name}` : t('library_choose_music')}>
        <Image url={music.pic} nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_pic} style={styles.art} />
        <View style={styles.text}><Text size={16} numberOfLines={1} style={{ fontWeight: '600' }}>{music.name}</Text><Text size={13} color={colors.secondary} numberOfLines={1}>{subtitle}</Text></View>
      </Pressable>
      <Pressable disabled={!music.id} onPress={async() => { try { await playPrev() } catch { toast(t('library_play_failed')) } }} style={styles.button} accessibilityRole="button" accessibilityLabel={t('library_previous')} accessibilityState={{ disabled: !music.id }}><Icon name="prevMusic" rawSize={21} color={colors.text} /></Pressable>
      <Pressable disabled={!music.id} onPress={togglePlay} style={styles.button} accessibilityRole="button" accessibilityLabel={t(isPlay ? 'player_pause' : 'library_play')} accessibilityState={{ disabled: !music.id }}><View style={[styles.play, { backgroundColor: colors.text }]}><Icon name={isPlay ? 'pause' : 'play'} rawSize={17} color={colors.surface} /></View></Pressable>
      <Pressable disabled={!music.id} onPress={async() => { try { await playNext() } catch { toast(t('library_play_failed')) } }} style={styles.button} accessibilityRole="button" accessibilityLabel={t('library_next')} accessibilityState={{ disabled: !music.id }}><Icon name="nextMusic" rawSize={21} color={colors.text} /></Pressable>
      {tv ? <QueueButton /> : null}
    </View>
    <View style={styles.timeline}><Pressable disabled={!seek || !music.id || maxPlayTime <= 0} accessibilityRole={seek ? 'adjustable' : 'progressbar'} accessibilityLabel={t('library_playback_progress')} accessibilityValue={{ min: 0, max: 100, now: Math.round((Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0) * 100) }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={({ nativeEvent }) => { if (seek && maxPlayTime > 0) global.app_event.setProgress(Math.max(0, Math.min(maxPlayTime, progress * maxPlayTime + (nativeEvent.actionName === 'increment' ? 10 : -10)))) }} onLayout={({ nativeEvent }) => { setTrackWidth(nativeEvent.layout.width) }} onPress={({ nativeEvent }) => { if (trackWidth > 0) global.app_event.setProgress(Math.max(0, Math.min(1, nativeEvent.locationX / trackWidth)) * maxPlayTime) }} style={[styles.seek, { minHeight: seek ? 38 : 4 }]}>
      <View pointerEvents="none" style={[styles.track, { backgroundColor: colors.separator }]}><View style={{ height: 3, width: `${(Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0) * 100}%`, backgroundColor: colors.accent }} /></View>
    </Pressable>
      {seek ? <Text size={11} color={colors.secondary} style={styles.time}>{nowPlayTimeStr}</Text> : null}
    </View>
  </View>
})

const styles = StyleSheet.create({
  container: { marginHorizontal: 12, marginVertical: 7, borderRadius: 21, borderWidth: StyleSheet.hairlineWidth, elevation: 3, shadowColor: '#11111A', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  empty: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 10, paddingRight: 6, minHeight: 58 },
  play: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  art: { width: 42, height: 42, borderRadius: 11 },
  text: { flex: 1, paddingLeft: 12, paddingRight: 6 },
  button: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  timeline: { marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  seek: { flex: 1, justifyContent: 'center' },
  time: { marginLeft: 10, fontVariant: ['tabular-nums'] },
  track: { height: 3, borderRadius: 2, overflow: 'hidden' },
})
