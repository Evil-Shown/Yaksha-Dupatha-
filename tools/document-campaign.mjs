// Run from any working directory. Only the generated campaign reference is replaced.
import {readFile, writeFile} from 'node:fs/promises'
const file = path => new URL('../' + path, import.meta.url)
const source = await readFile(file('src/story.js'))
const {missions, CHAPTERS} = await import('data:text/javascript;base64,' + source.toString('base64'))
const main = await readFile(file('src/main.js'), 'utf8')
const scenes = main.match(/const scenes\s*=\s*\{([\s\S]*?)\r?\n\}/)?.[1]
if (!scenes) throw Error('Scene structure changed. Update the documentation exporter.')
const out = ['# Campaign and scene sheets', '',
  'Generated from src/story.js and the scenes table in src/main.js. Edit the sources and run `node tools/document-campaign.mjs`. Keep interpretation in [Design](DESIGN.md).', '',
  missions.length + ' objectives. IDs are zero-based save positions. Coordinates are X, Z in world units. Times are seconds. Automatic triggers ignore the default hold value. Waves count regular enemies before bosses and summons. Dialogue is preserved verbatim, including text defects.', '']
const cell = s => String(s).replaceAll('|','\\|').replaceAll('\n',' ')
let chapter
for (const [i,m] of missions.entries()) {
  if (chapter !== m.c) {
    chapter = m.c
    out.push('', '## ' + chapter + '. ' + CHAPTERS[chapter], '',
      '| ID | Objective | X, Z | Trigger | Speaker and line |',
      '| --- | --- | --- | --- | --- |')
  }
  const trigger = m.waves ? 'Waves ' + m.waves.join(' / ') :
    m.ambush ? (m.c===1 ? 'Bell Keeper + 1 or 3' : 'Thorn Sister + ' + m.ambush) :
    ['walk','door','toy'].includes(m.type) ? 'Automatic' : 'Hold ' + m.hold + ' s'
  out.push('| ' + [i,m.label,[m.x,m.z].join(', '),m.type+' · '+trigger,m.who+' — '+m.line].map(cell).join(' | ') + ' |')
}
out.push('', '## Automatic scenes', '', 'Each shot lists the camera subject, speaker and subtitle in playback order.')
let count=0
for (const line of scenes.split(/\r?\n/).filter(l=>l.trim())) {
  const heading=line.match(/^\s*(\w+):\s*\['([^']+)',\s*$/)
  const shot=line.match(/^\s*\['([^']+)','([^']+)','([^']+)'\]\]?,?\s*$/)
  if (heading) out.push('', '### '+heading[2]+' ('+heading[1]+')','')
  else if (shot) {out.push('- **'+shot[1]+'** · '+shot[2]+' — '+shot[3]); count++}
  else throw Error('Unrecognized scene row. Update exporter before replacing documentation.')
}
if (!missions.length || !count) throw Error('Empty campaign or shot list')
await writeFile(file('docs/CAMPAIGN.md'),out.join('\n')+'\n')
console.log(missions.length+' objectives, '+count+' shots documented')
