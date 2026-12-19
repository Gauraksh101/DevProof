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
