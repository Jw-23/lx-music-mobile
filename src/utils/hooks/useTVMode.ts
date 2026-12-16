import { NativeModules, Platform } from 'react-native'
import { useSettingValue } from '@/store/setting/hook'

export const isTVDevice = Platform.OS === 'android' && (Platform.isTV || NativeModules.UtilsModule?.isTV === true || NativeModules.UtilsModule?.isTVBuild === true)
export default () => {
  const forced = useSettingValue('common.tvMode')
  const layout = useSettingValue('common.layoutOverride')
  return Platform.OS === 'android' && layout !== 'mobile' && (isTVDevice || forced)
}
