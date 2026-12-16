import { memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { type ListInfoItem } from '@/store/songlist/state'
import Text from '@/components/common/Text'
import { NAV_SHEAR_NATIVE_IDS } from '@/config/constant'
import { useDesignColors } from '@/theme/design'
import Image from '@/components/common/Image'

export default memo(({ item, index, width, showSource, onPress }: {
  item: ListInfoItem
  index: number
  showSource: boolean
  width: number
  onPress: (item: ListInfoItem, index: number) => void
}) => {
  const colors = useDesignColors()
  return <Pressable accessibilityRole="button" accessibilityLabel={item.name} onPress={() => { onPress(item, index) }}
    style={({ pressed }) => ({ width, marginBottom: 22, opacity: pressed ? 0.68 : 1 })}>
    <View style={[styles.cover, { backgroundColor: colors.surface }]}>
      <Image url={item.img} nativeID={`${NAV_SHEAR_NATIVE_IDS.songlistDetail_pic}_from_${item.id}`} style={{ width, height: width }} />
      {showSource ? <Text style={styles.source} size={11} color="#FFFFFF">{item.source}</Text> : null}
    </View>
    <Text size={16} numberOfLines={2} style={styles.name}>{item.name}</Text>
    {item.author ? <Text size={13} color={colors.secondary} numberOfLines={1}>{item.author}</Text> : null}
  </Pressable>
})
const styles = StyleSheet.create({
  cover: { borderRadius: 16, overflow: 'hidden' },
  source: { paddingHorizontal: 7, paddingVertical: 3, position: 'absolute', top: 9, right: 9, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.55)' },
  name: { marginTop: 9, marginBottom: 3, fontWeight: '600' },
})
