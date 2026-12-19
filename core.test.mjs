import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,repoId,pack,archive} from './core.mjs'
test('demo and personal evidence are separate',()=>{
  const demo=fresh(true)
  assert.ok(demo.records[0].note)
  assert.equal(fresh().records[0].note,'')
})
test('only plain public repository paths',()=>{
  assert.equal(repoId('https://github.com/example/demo/'),'example/demo')
  for(const url of ['https://github.com/x/..','http://other.com/a/b','https://github.com/a/b?token=x'])assert.throws(()=>repoId(url))
})
test('all eight stages and no guessed model',async()=>{
  const report=await pack(fresh())[0][1].text()
  assert.equal(report.match(/^## /gm).length,8)
  assert.match(report,/Model: —/)
})
test('safe screenshot path and ZIP signature',async()=>{
  const p=fresh()
  p.records[0].files.push(new File(['sample'],'../../x.png',{type:'image/png'}))
  const entries=pack(p)
  assert.equal(entries[0][0],'images/1-Understand-1.png')
  assert.equal(await (await archive(entries)).slice(0,2).text(),'PK')
})
import {overview} from './core.mjs'

test('demo shows five notes but no invented journal entries or dates',()=>{
  const stats=overview(fresh(true))
  assert.equal(stats.gaps[0].stage,'Document')
  assert.equal(stats.journals,0)
  assert.deepEqual(stats.timeline,[])
})
test('timeline is newest first and does not change export order',()=>{
  const p=fresh()
  Object.assign(p.records[0],{time:'2026-01-01',note:'   ',model:'M',effort:' ',tool:'T',why:'W'})
  Object.assign(p.records[1],{time:'2026-01-02',files:[{}],model:'M',effort:'light',tool:'T',why:'W'})
  const stats=overview(p)
  assert.deepEqual(stats.timeline.map(row=>row.i),[1,0])
  assert.equal(stats.gaps.length,8)
  assert.equal(stats.journals,1)
  assert.equal(stats.images,1)
  assert.equal(p.records[0].stage,'Understand')
})
test('link format checks reject embedded credentials',()=>{
  const p=fresh()
  p.url='https://github.com/example/demo'
  p.release='https://secret@example.com'
  assert.equal(overview(p).repo,true)
  assert.equal(overview(p).release,false)
  p.release='https://example.org/demo'
  assert.equal(overview(p).release,true)
})
