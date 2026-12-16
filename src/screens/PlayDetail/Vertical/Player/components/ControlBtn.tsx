import { TouchableOpacity, View, StyleSheet, useWindowDimensions } from 'react-native'
import { Icon } from '@/components/common/Icon'
import { useTheme } from '@/store/theme/hook'
import { playNext, playPrev, togglePlay } from '@/core/player/player'
import { useIsPlay } from '@/store/player/hook'

const PrevBtn = ({ size }: { size: number }) => {
  const theme = useTheme()
  const handlePlayPrev = () => {
    void playPrev()
  }
  return (
    <TouchableOpacity style={{ ...styles.control, width: size, height: size }} accessibilityRole="button" accessibilityLabel={global.i18n.t('library_previous')} activeOpacity={0.5} onPress={handlePlayPrev}>
      <Icon name='prevMusic' color={theme['c-font']} rawSize={size * 0.5} />
    </TouchableOpacity>
  )
}
const NextBtn = ({ size }: { size: number }) => {
  const theme = useTheme()
  const handlePlayNext = () => {
    void playNext()
  }
  return (
    <TouchableOpacity style={{ ...styles.control, width: size, height: size }} accessibilityRole="button" accessibilityLabel={global.i18n.t('library_next')} activeOpacity={0.5} onPress={handlePlayNext}>
      <Icon name='nextMusic' color={theme['c-font']} rawSize={size * 0.5} />
    </TouchableOpacity>
  )
}

const TogglePlayBtn = ({ size }: { size: number }) => {
  const theme = useTheme()
  const isPlay = useIsPlay()
  return (
    <TouchableOpacity style={{ ...styles.control, width: size, height: size, borderRadius: size / 2, backgroundColor: theme['c-font'] }} accessibilityRole="button" accessibilityLabel={global.i18n.t(isPlay ? 'player_pause' : 'library_play')} activeOpacity={0.5} onPress={togglePlay}>
      <Icon name={isPlay ? 'pause' : 'play'} color={theme['c-content-background']} rawSize={size * 0.44} />
    </TouchableOpacity>
  )
}

export default () => {
  const { height } = useWindowDimensions()
  const compact = height < 680
  return <View style={[styles.row, { paddingVertical: compact ? 6 : 14 }]}>
    <PrevBtn size={56} />
    <TogglePlayBtn size={compact ? 58 : 68} />
    <NextBtn size={56} />
  </View>
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center' },
  control: { justifyContent: 'center', alignItems: 'center' },
})
