import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { ScrollView, TouchableOpacity } from 'react-native'
import songlistState, { type SortInfo, type Source } from '@/store/songlist/state'
import { useI18n } from '@/lang'
import { useDesignColors } from '@/theme/design'
import Text from '@/components/common/Text'
import { createStyle } from '@/utils/tools'

export interface SortTabProps {
  onSortChange: (id: string) => void
}

export interface SortTabType {
  setSource: (source: Source, activeTab: SortInfo['id']) => void
}


export default forwardRef<SortTabType, SortTabProps>(({ onSortChange }, ref) => {
  const [sortList, setSortList] = useState<SortInfo[]>([])
  const [activeId, setActiveId] = useState<SortInfo['id']>('')
  const t = useI18n()
  const colors = useDesignColors()
  const scrollViewRef = useRef<ScrollView>(null)

  useImperativeHandle(ref, () => ({
    setSource(source, activeTab) {
      scrollViewRef.current?.scrollTo({ x: 0 })
      setSortList(songlistState.sortList[source]!)
      setActiveId(activeTab)
    },
  }))

  const sorts = useMemo(() => {
    return sortList.map(s => ({ label: t(`songlist_${s.tid}`), id: s.id }))
  }, [sortList, t])

  const handleSortChange = (id: string) => {
    onSortChange(id)
    setActiveId(id)
  }

  return (
    <ScrollView ref={scrollViewRef} style={styles.container} contentContainerStyle={styles.content} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" horizontal>
      {
        sorts.map(s => (
          <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected: activeId === s.id }} style={[styles.button, activeId === s.id && { backgroundColor: colors.surface }]} onPress={() => { handleSortChange(s.id) }} key={s.id}>
            <Text size={16} style={{ fontWeight: activeId === s.id ? '600' : '400' }} color={activeId === s.id ? colors.accent : colors.secondary}>{s.label}</Text>
          </TouchableOpacity>
        ))
      }
    </ScrollView>
  )
})


const styles = createStyle({
  container: { flexGrow: 1, flexShrink: 1 },
  content: { alignItems: 'center', gap: 4 },
  button: { minHeight: 44, justifyContent: 'center', borderRadius: 14, paddingHorizontal: 14 },
})
