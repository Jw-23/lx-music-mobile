import { useEffect, useRef, useState } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { useIsPlay, usePlayerMusicInfo } from '@/store/player/hook'
import { useLayout } from '@/utils/hooks'
import useReducedMotion from '@/utils/hooks/useReducedMotion'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useNavigationComponentDidAppear } from '@/navigation'
import Image from '@/components/common/Image'
import commonState from '@/store/common/state'


export default ({ componentId }: { componentId: string }) => {
  const musicInfo = usePlayerMusicInfo()
  const { width, height, onLayout } = useLayout()
  const playing = useIsPlay()
  const reduced = useReducedMotion()
  const scale = useRef(new Animated.Value(1)).current
  const size = Math.max(0, Math.min(width - 56, height - 28, 430))

  const [animated, setAnimated] = useState(!!commonState.componentIds.playDetail)
  const [pic, setPic] = useState(musicInfo.pic)
  useEffect(() => {
    if (animated) setPic(musicInfo.pic)
  }, [musicInfo.pic, animated])

  useNavigationComponentDidAppear(componentId, () => {
    setAnimated(true)
  })
  useEffect(() => {
    if (reduced || !animated) { scale.setValue(1); return }
    const motion = Animated.spring(scale, { toValue: playing ? 1 : 0.9, stiffness: 165, damping: 22, mass: 1, useNativeDriver: true })
    motion.start()
    return () => { motion.stop() }
  }, [animated, playing, reduced, scale])

  return (
    <View style={styles.container} onLayout={onLayout}>
      <Animated.View style={[styles.content, { elevation: animated ? 8 : 0, transform: [{ scale }] }]}>
        <Image url={pic} nativeID={NAV_SHEAR_NATIVE_IDS.playDetail_pic} style={{ width: size, height: size, borderRadius: 20 }} />
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    // backgroundColor: 'rgba(0,0,0,0.1)',
  },
  content: {
    // elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    backgroundColor: '#242429',
    borderRadius: 20,
  },
})
