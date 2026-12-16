import { TouchableOpacity } from 'react-native'
import { Icon } from '@/components/common/Icon'
import { createStyle } from '@/utils/tools'
import { scaleSizeH } from '@/utils/pixelRatio'
import { HEADER_HEIGHT as _HEADER_HEIGHT } from '@/config/constant'

export const HEADER_HEIGHT = Math.max(44, scaleSizeH(_HEADER_HEIGHT))

export default ({ icon, color, onPress }: {
  icon: string
  color?: string
  onPress: () => void
}) => {
  const label = icon === 'chevron-left' ? 'library_close' : icon === 'slider' ? 'play_detail_setting_title' : 'timeout_exit_tip_off'
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={global.i18n.t(label)} onPress={onPress} style={{ ...styles.button, width: HEADER_HEIGHT }}>
      <Icon name={icon} color={color} size={18} style={icon === 'chevron-left' ? { transform: [{ rotate: '-90deg' }] } : undefined} />
    </TouchableOpacity>
  )
}

const styles = createStyle({
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    flex: 0,
  },
})
