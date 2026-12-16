import { useRef, forwardRef, useImperativeHandle } from 'react'
import { View } from 'react-native'

// import music from '@/utils/musicSdk'
// import InsetShadow from 'react-native-inset-shadow'
import SourceSelector, {
  type SourceSelectorType as _SourceSelectorType,
  type SourceSelectorProps as _SourceSelectorProps,
} from '@/components/SourceSelector'
import SearchInput, { type SearchInputType, type SearchInputProps } from './SearchInput'
import { createStyle } from '@/utils/tools'
import { useDesignColors } from '@/theme/design'
import { Icon } from '@/components/common/Icon'
import { type Source as MusicSource } from '@/store/search/music/state'
import { type Source as SonglistSource } from '@/store/search/songlist/state'

type Sources = Readonly<Array<MusicSource | SonglistSource>>
type SourceSelectorProps = _SourceSelectorProps<Sources>
type SourceSelectorType = _SourceSelectorType<Sources>

export interface HeaderBarProps {
  onSourceChange: SourceSelectorProps['onSourceChange']
  onTipSearch: SearchInputProps['onChangeText']
  onSearch: SearchInputProps['onSubmit']
  onHideTipList: SearchInputProps['onBlur']
  onShowTipList: SearchInputProps['onTouchStart']
}

export interface HeaderBarType {
  setSourceList: SourceSelectorType['setSourceList']
  setText: SearchInputType['setText']
  blur: SearchInputType['blur']
}


export default forwardRef<HeaderBarType, HeaderBarProps>(({ onSourceChange, onTipSearch, onSearch, onHideTipList, onShowTipList }, ref) => {
  const sourceSelectorRef = useRef<SourceSelectorType>(null)
  const searchInputRef = useRef<SearchInputType>(null)
  const colors = useDesignColors()

  useImperativeHandle(ref, () => ({
    setSourceList(list, source) {
      sourceSelectorRef.current?.setSourceList(list, source)
    },
    setText(text) {
      searchInputRef.current?.setText(text)
    },
    blur() {
      searchInputRef.current?.blur()
    },
  }), [])


  return (
    <View style={styles.searchBar}>
      <View style={[styles.field, { backgroundColor: colors.surface }]}>
        <Icon name="search-2" rawSize={17} color={colors.secondary} />
        <SearchInput
          ref={searchInputRef}
          onChangeText={onTipSearch}
          onSubmit={onSearch}
          onBlur={onHideTipList}
          onTouchStart={onShowTipList}
        />
      </View>
      <View style={[styles.selector, { backgroundColor: colors.surface }]}>
        <SourceSelector ref={sourceSelectorRef} onSourceChange={onSourceChange} center />
        <View pointerEvents="none" style={styles.arrow}><Icon name="chevron-right" rawSize={11} color={colors.secondary} /></View>
      </View>
    </View>
  )
})

const styles = createStyle({
  searchBar: { flexDirection: 'row', height: 56, zIndex: 2, paddingHorizontal: 20, paddingBottom: 10, gap: 8 },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 8, borderRadius: 14 },
  selector: { maxWidth: '40%', paddingRight: 10, borderRadius: 14, justifyContent: 'center' },
  arrow: { position: 'absolute', right: 9, transform: [{ rotate: '90deg' }] },
})
