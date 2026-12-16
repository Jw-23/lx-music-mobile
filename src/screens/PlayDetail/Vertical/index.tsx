import { memo, useRef, useEffect, useState } from 'react'
import { View, AppState, Pressable } from 'react-native'

import { useDesignColors } from '@/theme/design'
import Header from './components/Header'
// import Aside from './components/Aside'
// import Main from './components/Main'
import Player from './Player'
import PagerView, { type PagerViewOnPageSelectedEvent } from 'react-native-pager-view'
import Pic from './Pic'
import Lyric from './Lyric'
import { screenkeepAwake, screenUnkeepAwake } from '@/utils/nativeModules/utils'
import commonState, { type InitState as CommonState } from '@/store/common/state'
import { createStyle } from '@/utils/tools'

// global.iskeep = false
export default memo(({ componentId }: { componentId: string }) => {
  const showLyricRef = useRef(false)
  const pager = useRef<PagerView>(null)
  const colors = useDesignColors()
  const [page, setPage] = useState(0)

  const onPageSelected = ({ nativeEvent }: PagerViewOnPageSelectedEvent) => {
    setPage(nativeEvent.position)
    showLyricRef.current = nativeEvent.position == 1
    if (showLyricRef.current) {
      screenkeepAwake()
    } else {
      screenUnkeepAwake()
    }
  }

  useEffect(() => {
    let appstateListener = AppState.addEventListener('change', (state) => {
      switch (state) {
        case 'active':
          if (showLyricRef.current && !commonState.componentIds.comment) screenkeepAwake()
          break
        case 'background':
          screenUnkeepAwake()
          break
      }
    })

    const handleComponentIdsChange = (ids: CommonState['componentIds']) => {
      if (ids.comment) screenUnkeepAwake()
      else if (showLyricRef.current && AppState.currentState == 'active') screenkeepAwake()
    }

    global.state_event.on('componentIdsUpdated', handleComponentIdsChange)

    return () => {
      global.state_event.off('componentIdsUpdated', handleComponentIdsChange)
      appstateListener.remove()
      screenUnkeepAwake()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <Header />
      <View style={styles.container}>
        <PagerView
          ref={pager}
          offscreenPageLimit={1}
          layoutDirection="ltr"
          overScrollMode="never"
          onPageSelected={onPageSelected}
          // onPageScrollStateChanged={onPageScrollStateChanged}
          style={styles.pagerView}
        >
          <View style={styles.pagerView} collapsable={false}>
            <Pic componentId={componentId} />
          </View>
          <View style={styles.pagerView} collapsable={false}>
            <Lyric />
          </View>
        </PagerView>
        <Pressable accessibilityRole="button" accessibilityLabel={global.i18n.t(page ? 'player_cover' : 'player_lyrics')} hitSlop={8} onPress={() => { pager.current?.setPage(1 - page) }} style={styles.indicator}>
          {[0, 1].map(index => <View key={index} style={{ width: page === index ? 17 : 6, height: 6, borderRadius: 3, backgroundColor: page === index ? colors.accent : colors.secondary, opacity: page === index ? 1 : 0.45 }} />)}
        </Pressable>
        <Player />
      </View>
    </>
  )
})

const styles = createStyle({
  container: {
    flex: 1,
    flexDirection: 'column',
  },
  pagerView: {
    flex: 1,
  },
  indicator: { height: 26, alignSelf: 'center', width: 62, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
})
