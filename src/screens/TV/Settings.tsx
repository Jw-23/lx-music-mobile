import { useCallback, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import Text from '@/components/common/Text'
import { Icon } from '@/components/common/Icon'
import StackTransition from '@/components/common/StackTransition'
import { useBackHandler } from '@/utils/hooks/useBackHandler'
import { useI18n } from '@/lang'
import commonState from '@/store/common/state'
import Main, { type SettingScreenIds } from '../Home/Views/Setting/Main'
import Source from '../Home/Views/Setting/settings/Basic/Source'
import { changeTVMode } from '../Home/Views/Setting/settings/Basic/TVMode'
import { exitApp, setNavActiveId } from '@/core/common'
import { confirmDialog } from '@/utils/tools'
import { useSettingValue } from '@/store/setting/hook'
import BasicSettings from './BasicSettings'
import { TV_COLORS as c } from '@/theme/tv'

const items = [
  { id: 'source', title: 'setting_basic_source', icon: 'music_time' },
  { id: 'player', title: 'setting_player', icon: 'play' },
  { id: 'list', title: 'setting_list', icon: 'album' },
  { id: 'basic', title: 'setting_basic', icon: 'slider' },
  { id: 'backup', title: 'setting_backup', icon: 'sd-card' },
  { id: 'version', title: 'setting_version', icon: 'available_updates' },
] as const
export default () => {
  const [active, setActive] = useState<typeof items[number]['id']>()
  const t = useI18n()
  const showExit = useSettingValue('common.showExitBtn')
  useBackHandler(useCallback(() => {
    if (commonState.navActiveId !== 'nav_setting' || Object.keys(commonState.componentIds).length > 1) return false
    if (active) setActive(undefined)
    else setNavActiveId(commonState.lastNavActiveId)
    return true
  }, [active]))
  const selected = items.find(item => item.id === active)
  const detail = selected ? <View style={{ flex: 1 }}>
    <Pressable onPress={() => { setActive(undefined) }} style={styles.back} accessibilityRole="button" accessibilityLabel={t('library_back')}><Icon name="chevron-left" rawSize={19} color={c.accent} /><Text color={c.accent} size={17}>{t('library_settings')}</Text></Pressable>
    <ScrollView contentContainerStyle={styles.detail}>{active === 'source' ? <Source /> : active === 'basic' ? <BasicSettings /> : <Main activeId={active as SettingScreenIds} />}</ScrollView>
  </View> : null
  return <StackTransition onBack={() => { setActive(undefined) }} detailKey={active} detail={detail}>
    <ScrollView contentContainerStyle={styles.overview}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <Text size={26} style={{ fontWeight: '600', flexGrow: 1 }}>{t('library_settings')}</Text>
        <Pressable accessibilityRole="button" style={styles.back} onPress={() => { changeTVMode(false) }}><Icon name="chevron-left" rawSize={16} color={c.accent} /><Text size={16} color={c.accent}>{t('tv_return_mobile')}</Text></Pressable>
      </View>
      <View style={styles.grid}>{items.map(item => <Pressable key={item.id} onPress={() => { setActive(item.id) }} accessibilityRole="button" style={({ pressed }) => [styles.card, { opacity: pressed ? 0.7 : 1 }]}><Icon name={item.icon} rawSize={25} color={c.accent} /><Text size={18} style={{ fontWeight: '500' }}>{t(item.title)}</Text><Icon name="chevron-right" rawSize={14} color={c.secondary} /></Pressable>)}</View>
      {showExit ? <Pressable accessibilityRole="button" style={[styles.back, { alignSelf: 'flex-start', marginTop: 16 }]} onPress={async() => { if (await confirmDialog({ message: t('exit_app_tip') })) exitApp('TV settings') }}><Icon name="exit" rawSize={18} color={c.secondary} /><Text size={16} color={c.secondary}>{t('nav_exit')}</Text></Pressable> : null}
    </ScrollView>
  </StackTransition>
}
const styles = StyleSheet.create({ overview: { padding: 12 }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 }, card: { flexBasis: '30%', flexGrow: 1, minWidth: 180, minHeight: 94, borderRadius: 16, padding: 20, backgroundColor: c.surface, flexDirection: 'row', gap: 14, alignItems: 'center', justifyContent: 'space-between' }, back: { minHeight: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12 }, detail: { padding: 20 } })
