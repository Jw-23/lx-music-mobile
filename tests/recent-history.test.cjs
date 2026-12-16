const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

const root = path.join(__dirname, '..')
function loadModule(filename, imports = {}) {
  const source = fs.readFileSync(path.join(root, filename), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021 },
  })
  const exports = {}
  vm.runInNewContext(outputText, {
    exports, console,
    require(name) {
      if (!(name in imports)) throw new Error(`Unexpected import ${name}`)
      return imports[name]
    },
  }, { filename })
  return exports
}
const model = loadModule('src/core/player/recentHistoryModel.ts')
const music = id => ({ id, name: `Track ${id}`, singer: 'Artist', source: 'kw', interval: '03:00', meta: { songId: id, albumName: 'Album', qualitys: [], _qualitys: {} } })
const ids = entries => Array.from(entries, entry => entry.musicInfo.id)

function service(saved = [], save = async() => {}) {
  let disk = saved
  const events = new Map()
  const state = { playMusicInfo: { musicInfo: null } }
  const source = fs.readFileSync(path.join(root, 'src/core/player/recentHistory.ts'), 'utf8')
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021 } })
  const exports = {}
  const imports = {
    react: { useSyncExternalStore: (_subscribe, get) => get() },
    '@/plugins/storage': {
      getData: async() => disk,
      saveData: async(_key, data) => { await save(data); disk = JSON.parse(JSON.stringify(data)) },
    },
    '@/store/player/state': { default: state },
    '@/config/constant': { storageDataPrefix: { recentHistory: '@recent_history_v1' } },
    './recentHistoryModel': model,
  }
  vm.runInNewContext(outputText, { exports, console, require: name => imports[name], global: { app_event: { on: (name, callback) => events.set(name, callback) } } })
  return { ...exports, state, emit: name => events.get(name)?.(), disk: () => disk }
}
const tick = () => new Promise(resolve => setImmediate(resolve))

test('a replay moves the song to the front without duplicates and retains only 200 songs', () => {
  let entries = []
  for (let i = 0; i < 205; i++) entries = model.addRecentEntry(entries, music(String(i)), i)
  assert.equal(entries.length, 200)
  assert.equal(ids(entries)[0], '204')
  assert.equal(ids(entries).at(-1), '5')
  entries = model.addRecentEntry(entries, music('100'), 999)
  assert.equal(ids(entries)[0], '100')
  assert.equal(entries[0].playedAt, 999)
  assert.equal(ids(entries).filter(id => id === '100').length, 1)
})

test('restoration ignores malformed entries and keeps the most recent duplicate', () => {
  const good = { musicInfo: music('a'), playedAt: 123 }
  assert.deepEqual(ids(model.parseRecentEntries([null, {}, { ...good, playedAt: 'bad' }, good, good])), ['a'])
  assert.equal(model.parseRecentEntries({ bad: true }).length, 0)
})

test('history survives a new service instance', async() => {
  const first = service()
  await first.recordRecentMusic(music('a'))
  await first.recordRecentMusic(music('b'))
  const restored = service(first.disk())
  await restored.loadRecentHistory()
  assert.deepEqual(ids(restored.useRecentHistory()), ['b', 'a'])
})

test('clear racing a slow save and a new play leaves only the new song on disk and in the UI', async() => {
  let release
  let first = true
  const history = service([], async() => {
    if (first) { first = false; await new Promise(resolve => { release = resolve }) }
  })
  const recording = history.recordRecentMusic(music('a'))
  await tick()
  const clearing = history.clearRecentHistory()
  await tick()
  const newPlay = history.recordRecentMusic(music('b'))
  await tick()
  release()
  await Promise.all([recording, clearing, newPlay])
  assert.deepEqual(ids(history.disk()), ['b'])
  assert.deepEqual(ids(history.useRecentHistory()), ['b'])
})

test('selection and failed loading do not count as listening; resuming does not reorder history', async() => {
  const history = service()
  await history.initRecentHistory()
  history.state.playMusicInfo.musicInfo = music('a')
  history.emit('musicToggled')
  assert.equal(history.useRecentHistory().length, 0)
  history.emit('playerPlaying')
  await tick()
  assert.deepEqual(ids(history.useRecentHistory()), ['a'])
  await history.recordRecentMusic(music('b'))
  history.emit('playerPlaying')
  await tick()
  assert.deepEqual(ids(history.useRecentHistory()), ['b', 'a'])
  history.emit('musicToggled')
  history.emit('playerPlaying')
  await tick()
  assert.deepEqual(ids(history.useRecentHistory()), ['a', 'b'])
})

test('failed clear restores the visible history, and a subsequent write can succeed', async() => {
  let fail = true
  const history = service([{ musicInfo: music('a'), playedAt: 1 }], async() => {
    if (fail) { fail = false; throw new Error('Disk unavailable') }
  })
  await assert.rejects(history.clearRecentHistory(), /Disk unavailable/)
  assert.deepEqual(ids(history.useRecentHistory()), ['a'])
  await history.recordRecentMusic(music('b'))
  assert.deepEqual(ids(history.disk()), ['b', 'a'])
})

test('removing one listening record preserves the others and replay can add it again', async() => {
  const history = service()
  for (const id of ['a', 'b', 'c']) await history.recordRecentMusic(music(id))
  await history.removeRecentMusic('b')
  await history.removeRecentMusic('missing')
  assert.deepEqual(ids(history.useRecentHistory()), ['c', 'a'])
  assert.deepEqual(ids(history.disk()), ['c', 'a'])
  await history.recordRecentMusic(music('b'))
  assert.deepEqual(ids(history.useRecentHistory()), ['b', 'c', 'a'])
})

test('failed deletion restores the original record and timestamp', async() => {
  const history = service([{ musicInfo: music('a'), playedAt: 123 }], async() => { throw Error('save failed') })
  await assert.rejects(history.removeRecentMusic('a'), /save failed/)
  assert.equal(history.useRecentHistory()[0].playedAt, 123)
})

test('filtering recent songs matches title, artist and album without changing their order', () => {
  const entries = ['z', 'y', 'x'].map(id => ({ musicInfo: music(id), playedAt: 123 }))
  entries[0].musicInfo.singer = 'Alice'
  entries[2].musicInfo.meta.albumName = 'Alice Live'
  assert.deepEqual(ids(model.filterRecentEntries(entries, '  ALIce ')), ['z', 'x'])
  assert.deepEqual(ids(model.filterRecentEntries(entries, 'track y')), ['y'])
  assert.deepEqual(ids(model.filterRecentEntries(entries, '  ')), ['z', 'y', 'x'])
})

test('history time labels use local calendar days across midnight and year boundaries', () => {
  const now = new Date(2026, 0, 1, 0, 2)
  assert.equal(model.recentTime(+now, now).day, 'library_recent_today')
  assert.equal(model.recentTime(+now, now).time, '00:02')
  assert.equal(model.recentTime(+new Date(2025, 11, 31, 23, 59), now).day, 'library_recent_yesterday')
  assert.equal(model.recentTime(+new Date(2025, 11, 30, 12, 31), now).time, '2025/12/30 12:31')
})

test('a late history tap cannot override the new choice or start a missing track', async() => {
  let release
  const played = []
  const recent = loadModule('src/core/player/recentPlayback.ts', {
    '@/config/constant': { LIST_IDS: { TEMP: 'temp' } },
    '@/core/list': { setTempList: async() => { if (!release) await new Promise(resolve => { release = resolve }) } },
    './player': { playListById: async(list, id) => { played.push([list, id]) } },
    './playedList': { clearPlayedList() {} },
  })
  const entries = ['z', 'y'].map(id => ({ musicInfo: music(id), playedAt: 123 }))
  const pending = recent.playRecent(entries, 'z')
  await recent.playRecent(entries, 'y')
  release()
  await pending
  await recent.playRecent(entries, 'missing')
  assert.deepEqual(played, [['temp', 'y']])
})
