import { StyleSheet, View } from 'react-native'
import Image from '@/components/common/Image'
import { Icon } from '@/components/common/Icon'

const coverTones = ['#474CA1', '#136D72', '#85459A', '#AD4C33', '#315899', '#894265']
export default ({ songs, size, favorite = false, seed = '' }: { songs: LX.Music.MusicInfo[], size: number, favorite?: boolean, seed?: string }) => {
  const pics: string[] = []
  for (const song of songs) {
    if (song.meta.picUrl) pics.push(song.meta.picUrl)
    if (pics.length === 4) break
  }
  const tone = favorite ? '#CA244E' : coverTones[seed.split('').reduce((hash, ch) => (hash * 31 + ch.charCodeAt(0)) >>> 0, 0) % coverTones.length]
  const tile = pics.length === 4 ? '50%' : '100%'
  return <View style={[styles.art, { width: size, height: size, borderRadius: Math.min(17, size * 0.17), backgroundColor: tone }]}>
    {pics.length ? pics.slice(0, pics.length === 4 ? 4 : 1).map((url, index) => <Image key={index} url={url} style={{ width: tile, height: tile }} />) : <>
      <View style={[styles.arc, { width: size * 1.42, height: size * 1.42, borderRadius: size, right: -size * 0.34, top: -size * 0.73 }]} />
      <View style={[styles.arc, { width: size * 1.35, height: size * 1.35, borderRadius: size, left: -size * 0.58, bottom: -size * 0.7 }]} />
      <Icon name={favorite ? 'love' : 'album'} rawSize={size * 0.36} color="#FFFFFF" />
    </>}
  </View>
}

const styles = StyleSheet.create({
  arc: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.13)' },
  art: { borderRadius: 12, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
})
