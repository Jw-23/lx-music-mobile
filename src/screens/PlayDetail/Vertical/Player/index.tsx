import { memo } from 'react'
import { usePlayerMusicInfo } from '@/store/player/hook'
import { useDesignColors } from '@/theme/design'
import Text from '@/components/common/Text'
import { View, useWindowDimensions } from 'react-native'

// import Title from './components/Title'
import MoreBtn from './components/MoreBtn'
import PlayInfo from './components/PlayInfo'
import ControlBtn from './components/ControlBtn'
import { createStyle } from '@/utils/tools'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'


export default memo(() => {
  const music = usePlayerMusicInfo()
  const colors = useDesignColors()
  const { height, width } = useWindowDimensions()
  const compact = height < 680
  return (
    <View style={[styles.container, { paddingBottom: compact ? 8 : 20, paddingHorizontal: Math.min(28, Math.max(12, (width - 276) / 2)) }]} nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_player}>
      <View style={{ paddingBottom: compact ? 4 : 12 }}>
        <Text size={compact ? 21 : 25} style={{ fontWeight: '700' }} numberOfLines={1}>{music.name}</Text>
        <Text size={compact ? 15 : 18} color={colors.accent} numberOfLines={1} style={{ marginTop: 6 }}>{music.singer}</Text>
      </View>
      <PlayInfo />
      <ControlBtn />
      <MoreBtn />
    </View>
  )
})

const styles = createStyle({
  container: { width: '100%', paddingTop: 5 },
})
