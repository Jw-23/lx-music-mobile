import { useEffect } from 'react'
import { Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, View } from 'react-native'
import { useNavActiveId, useStatusbarHeight } from '@/store/common/hook'
import { setNavActiveId } from '@/core/common'
import { useHorizontalMode } from '@/utils/hooks'
import { useI18n } from '@/lang'
import { useDesignColors } from '@/theme/design'
import { Icon } from '@/components/common/Icon'
import Text from '@/components/common/Text'
import StatusBar from '@/components/common/StatusBar'
import PlayerBar from '@/components/player/PlayerBar'
import Main from './Vertical/Main'
import { HOME_TABS as tabs } from '@/config/homeTabs'

export default () => {
  const active = useNavActiveId()
  const colors = useDesignColors()
  const wide = useHorizontalMode()
  const statusHeight = useStatusbarHeight()
  const t = useI18n()
  useEffect(() => {
    // Older screens use this event to navigate to settings.
    const showMenu = (visible: boolean) => { if (visible) setNavActiveId('nav_setting') }
    global.app_event.on('changeMenuVisible', showMenu)
    return () => { global.app_event.off('changeMenuVisible', showMenu) }
  }, [])

  const navigationContent = (
    <>
      {wide ? <Text size={24} style={styles.brand}>LX Music</Text> : null}
      {tabs.map(tab => {
        const selected = active === tab.id
        return <Pressable key={tab.id} onPress={() => { setNavActiveId(tab.id) }} accessibilityRole="tab" accessibilityLabel={t(tab.title)} accessibilityState={{ selected }} style={({ pressed }) => [wide ? styles.sidebarItem : styles.tab, { opacity: pressed ? 0.62 : 1 }, wide && selected && { backgroundColor: colors.secondarySurface }]}>
          <View style={[!wide && styles.iconWell, !wide && selected && { backgroundColor: colors.secondarySurface }]}>
            <Icon name={tab.icon} rawSize={wide ? 21 : 22} color={selected ? colors.accent : colors.secondary} />
          </View>
          <Text numberOfLines={1} adjustsFontSizeToFit size={wide ? 17 : 11} color={selected ? colors.accent : colors.secondary} style={[wide ? styles.sidebarLabel : styles.tabLabel, selected && { fontWeight: '700' }]}>{t(tab.title)}</Text>
        </Pressable>
      })}
    </>
  )
  const navigation = wide
    ? <ScrollView style={[styles.sidebar, { backgroundColor: colors.surface, borderColor: colors.separator }]} contentContainerStyle={{ padding: 16 }}>{navigationContent}</ScrollView>
    : <View style={[styles.tabs, { backgroundColor: colors.surface, borderColor: colors.separator }]}>{navigationContent}</View>
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background, paddingTop: Platform.OS === 'android' ? statusHeight : 0 }]}>
      <StatusBar />
      <View style={[styles.body, wide ? styles.row : null, { backgroundColor: colors.background }]}>
        {wide ? navigation : null}
        <View style={styles.content}>
          <Main />
          <PlayerBar isHome />
          {!wide ? navigation : null}
        </View>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1 },
  row: { flexDirection: 'row' },
  content: { flex: 1, overflow: 'hidden' },
  tabs: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, minHeight: 62, paddingHorizontal: 8 },
  iconWell: { width: '84%', maxWidth: 62, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tab: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingVertical: 7 },
  tabLabel: { marginTop: 2, fontWeight: '500' },
  sidebar: { width: '25%', minWidth: 154, maxWidth: 220, flexGrow: 0, flexShrink: 0, borderRightWidth: StyleSheet.hairlineWidth },
  brand: { fontWeight: '700', marginVertical: 16, paddingLeft: 12 },
  sidebarItem: { minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderRadius: 12, marginBottom: 6 },
  sidebarLabel: { marginLeft: 14, fontWeight: '500' },
})
