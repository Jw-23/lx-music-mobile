import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Animated, PanResponder, StyleSheet, useWindowDimensions, View } from 'react-native'
import useReducedMotion from '@/utils/hooks/useReducedMotion'
import TVFocusScope from './TVFocusScope'
import { useDesignColors } from '@/theme/design'

// Retain both levels through a pop so the settings list keeps its scroll position.
export default ({ detailKey, detail, onVisibleChange, onBack, children }: {
  onBack?: () => void
  detailKey?: string
  detail: React.ReactNode
  onVisibleChange?: (visible: boolean) => void
  children: React.ReactNode
}) => {
  const reduced = useReducedMotion()
  const colors = useDesignColors()
  const { width: windowWidth } = useWindowDimensions()
  const [measured, setMeasured] = useState(0)
  const width = measured || windowWidth
  const [presented, setPresented] = useState(!!detailKey)
  useLayoutEffect(() => { onVisibleChange?.(presented) }, [onVisibleChange, presented])
  const lastDetail = useRef(detail)
  if (detailKey) lastDetail.current = detail
  const progress = useRef(new Animated.Value(detailKey ? 1 : 0)).current
  useLayoutEffect(() => {
    let valid = true
    const visible = !!detailKey
    if (visible) setPresented(true)
    const finish = () => { if (valid && !visible) setPresented(false) }
    if (reduced) {
      progress.setValue(visible ? 1 : 0)
      finish()
      return
    }
    const animation = Animated.spring(progress, { toValue: visible ? 1 : 0, stiffness: visible ? 240 : 290, damping: 30, mass: 1, overshootClamping: true, restDisplacementThreshold: 0.001, restSpeedThreshold: 0.001, useNativeDriver: true })
    animation.start(({ finished }) => { if (finished) finish() })
    return () => { valid = false; animation.stop() }
  }, [detailKey, reduced, progress])
  // The detail moves with the finger. A short or cancelled drag settles back in place.
  const gesture = useRef({ onBack, detailKey, width, reduced, left: Math.max(0, windowWidth - width) })
  gesture.current = { onBack, detailKey, width, reduced, left: Math.max(0, windowWidth - width) }
  const edge = useMemo(() => {
    const restore = () => {
      if (!gesture.current.detailKey) return
      if (gesture.current.reduced) progress.setValue(1)
      else Animated.spring(progress, { toValue: 1, stiffness: 320, damping: 34, mass: 1, overshootClamping: true, useNativeDriver: true }).start()
    }
    // PanResponder sets x0 and clears dx on grant. Keep the initial travel
    // so a quick flick still counts, and measure from the content's left edge.
    let initialTravel = 0
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, { moveX, dx, dy, numberActiveTouches }) => {
        const { onBack, detailKey, left } = gesture.current
        const start = moveX - dx - left
        if (!onBack || !detailKey || numberActiveTouches !== 1 || start < -1 || start > 44 || dx <= 8 || dx <= Math.abs(dy) * 1.6) return false
        initialTravel = dx
        return true
      },
      onPanResponderMove: (_, { dx }) => {
        if (gesture.current.detailKey && !gesture.current.reduced) progress.setValue(1 - Math.min(1, Math.max(0, (initialTravel + dx) / gesture.current.width)))
      },
      onPanResponderRelease: (_, { dx, vx }) => {
        const { width, onBack, detailKey } = gesture.current
        const travel = initialTravel + dx
        if (detailKey && onBack && (travel > width * 0.32 || (travel > 30 && vx > 0.55))) onBack()
        else restore()
      },
      onPanResponderTerminate: restore,
    })
  }, [progress])
  const interpolate = (from: number, to: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [from, to], extrapolate: 'clamp' })
  return <View style={styles.container} onLayout={event => { setMeasured(event.nativeEvent.layout.width) }}>
    <Animated.View pointerEvents={presented ? 'none' : 'auto'} accessibilityElementsHidden={presented} importantForAccessibility={presented ? 'no-hide-descendants' : 'auto'} style={[styles.container, { transform: [{ translateX: interpolate(0, -Math.min(width * 0.2, 64)) }] }]}><TVFocusScope blocked={presented} style={styles.container}>{children}</TVFocusScope></Animated.View>
    {presented ? <Animated.View {...edge.panHandlers} pointerEvents={detailKey ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: -3, height: 0 }, elevation: 4, transform: [{ translateX: interpolate(width, 0) }] }]}><TVFocusScope blocked={!detailKey} autoFocus style={styles.container}>{lastDetail.current}</TVFocusScope></Animated.View> : null}
  </View>
}
const styles = StyleSheet.create({ container: { flex: 1, overflow: 'hidden' } })
