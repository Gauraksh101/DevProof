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

import {inspectRepo} from './core.mjs'

function github(paths, truncated=false) {
  return async (url,options)=>{
    assert.equal(options.credentials,'omit')
    assert.equal(options.referrerPolicy,'no-referrer')
    const payload=url.endsWith('/demo')?{private:false,name:'demo',full_name:'test/demo',default_branch:'main'}
      :url.includes('/commits?')?[{sha:'abc123',commit:{committer:{date:'2026-01-01T00:00:00Z'}}}]
      :{truncated,tree:paths.map(path=>({path,type:'blob'}))}
    return {ok:true,json:async()=>payload}
  }
}
test('public snapshot exports evidence links without changing notes',async()=>{
  const p=fresh()
  p.url='https://github.com/test/demo'
  p.records[0].note='My note'
  p.snapshot=await inspectRepo(p.url,github(['README.md','AGENTS.md','core.test.mjs','.github/workflows/test.yml']))
  assert.ok(p.snapshot.results.every(row=>row.endsWith('Found')))
  const report=await pack(p)[0][1].text()
  assert.ok(report.includes('https://github.com/test/demo/commit/abc123'))
  assert.ok(report.includes('My note'))
})
test('partial file trees distinguish unknown from missing',async()=>{
  const url='https://github.com/test/demo'
  const partial=await inspectRepo(url,github(['README.md'],true))
  assert.ok(partial.results[0].endsWith('Found'))
  assert.ok(partial.results[1].endsWith('Unknown'))
  const full=await inspectRepo(url,github(['notes.txt']))
  assert.ok(full.results.every(row=>row.endsWith('Not detected')))
})
test('private and rate-limited requests stop before history lookup',async()=>{
  await assert.rejects(inspectRepo('https://github.com/test/demo',async()=>({ok:false,status:429})),/limited/)
  await assert.rejects(inspectRepo('https://github.com/test/demo',async()=>({ok:true,json:async()=>({private:true})})),/Only public/)
})
