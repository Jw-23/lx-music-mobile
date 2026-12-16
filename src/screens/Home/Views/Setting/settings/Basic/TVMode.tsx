import { Platform } from 'react-native'
import CheckBox from '@/components/common/CheckBox'
import { updateSetting } from '@/core/common'
import { useI18n } from '@/lang'
import useTVMode, { isTVDevice } from '@/utils/hooks/useTVMode'

export const changeTVMode = (enabled: boolean) => {
  updateSetting({
    'common.tvMode': enabled && !isTVDevice,
    'common.layoutOverride': !enabled && isTVDevice ? 'mobile' : 'auto',
  })
}

export default () => {
  const t = useI18n()
  const tv = useTVMode()
  if (Platform.OS !== 'android') return null
  return <CheckBox check={tv} label={t('tv_mode')} helpTitle={t('tv_mode')} helpDesc={t('tv_mode_hint')} onChange={changeTVMode} />
}
