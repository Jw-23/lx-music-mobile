import { forwardRef, useImperativeHandle, useRef } from 'react'
import { useWindowDimensions, View } from 'react-native'

// import { useGetter, useDispatch } from '@/store'
import SortTab, { type SortTabProps, type SortTabType } from './SortTab'
// import Tag from './Tag'
// import OpenList from './OpenList'
import { createStyle } from '@/utils/tools'
import SourceSelector, {
  type SourceSelectorType,
  type SourceSelectorProps,
} from './SourceSelector'
import { type Source } from '@/store/songlist/state'
// import { useTheme } from '@/store/theme/hook'
import Tag, { type TagType, type TagProps } from './Tag'
import OpenList, { type OpenListType } from './OpenList'

export interface HeaderBarProps {
  onSortChange: SortTabProps['onSortChange']
  onTagChange: TagProps['onTagChange']
  onSourceChange: SourceSelectorProps['onSourceChange']
}

export interface HeaderBarType {
  setSource: (source: Source, sortId: string, tagName: string, tagId: string) => void
}


export default forwardRef<HeaderBarType, HeaderBarProps>(({ onSortChange, onTagChange, onSourceChange }, ref) => {
  const sortTabRef = useRef<SortTabType>(null)
  const tagRef = useRef<TagType>(null)
  const openListRef = useRef<OpenListType>(null)
  const sourceSelectorRef = useRef<SourceSelectorType>(null)
  const compact = useWindowDimensions().width < 600

  useImperativeHandle(ref, () => ({
    setSource(source, sortId, tagName, tagId) {
      sortTabRef.current?.setSource(source, sortId)
      tagRef.current?.setSelectedTagInfo(source, tagName, tagId)
      sourceSelectorRef.current?.setSource(source)
      openListRef.current?.setInfo(source)
    },
  }), [])


  return (
    <View style={[styles.bar, compact && styles.compact]}>
      <SortTab ref={sortTabRef} onSortChange={onSortChange} />
      <View style={[styles.actions, compact && styles.spread]}>
        <Tag ref={tagRef} onTagChange={onTagChange} />
        <OpenList ref={openListRef} />
        <SourceSelector ref={sourceSelectorRef} onSourceChange={onSourceChange} />
      </View>
    </View>
  )
})

const styles = createStyle({
  bar: { flexDirection: 'row', height: 50, paddingHorizontal: 20, zIndex: 2 },
  compact: { flexDirection: 'column', height: 90 },
  actions: { flexDirection: 'row', height: 44, alignSelf: 'center' },
  spread: { alignSelf: 'stretch', justifyContent: 'space-between' },
})
