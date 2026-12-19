import {overview,fresh,repoId,pack,archive} from './core.mjs'
const $=id=>document.getElementById(id)
const hints=['Who has the problem? What did you learn?','Define the smallest useful outcome and how to check it.','Describe a change and link the commit.','Record the command, expected result and actual output.','Describe a finding and how you addressed it.','Link your setup guide and contributor instructions.','Record the release and how you verified it.','Explain the trigger, checks and results of an automated run.']
let db,project=fresh(),index=0, previews=[]
const sample=fresh(true)
let current=project
const record=()=>current.records[index]
function openDB(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('devproof',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('projects')
    req.onsuccess=()=>{db=req.result;const get=db.transaction('projects').objectStore('projects').get('draft')
      get.onsuccess=()=>resolve(get.result); get.onerror=reject}
    req.onerror=reject
  })
}
function jump(i) {
  index=i
  render()
  $('note').focus()
}
function dashboard() {
  const stats=overview(current)
  $('shotsCount').textContent=stats.images
  $('journalCount').textContent=stats.journals+' / 8'
  $('linksCount').textContent=Number(stats.repo)+Number(stats.release)+' / 2'
  const missing=stats.gaps[0]
  $('action').textContent=missing?'Add a note for '+missing.stage+' →':'Review all eight notes →'
  $('action').onclick=()=>jump(missing?.i??0)
  $('recent').replaceChildren()
  if(!stats.timeline.length) $('recent').textContent='Edit a stage to start your timeline.'
  for(const row of stats.timeline) {
    const button=document.createElement('button')
    button.textContent=row.stage+' · '+new Date(row.time).toLocaleString()+' — '+(row.note.slice(0,80)||'No note yet')
    button.onclick=()=>jump(row.i)
    $('recent').append(button)
  }
  $('review').replaceChildren()
  for(const row of stats.rows) {
    const button=document.createElement('button')
    button.textContent=row.stage+' · '+(row.note?'Note added':'Missing note')+' · '+row.images+' images · '+(row.journal?'Journal filled':'Journal incomplete')
    button.onclick=()=>jump(row.i)
    $('review').append(button)
  }
  $('linksHint').textContent=[!stats.repo?'Enter a GitHub repository URL.':'',!stats.release?'Enter an HTTPS release or demo link.':''].join(' ').trim()||'Link formats look valid. Check public access separately.'
}

function summary(){
  dashboard()
  $('title').textContent=current.name||'Your project'
  $('count').textContent=current.records.filter(r=>r.note.trim()).length+' of 8 stages with notes'
  $('meta').textContent=current.meta||'Optional · sends the repository name to GitHub'
  $('bars').replaceChildren()
  current.records.forEach((r,i)=>{
    const done=!!r.note.trim()
    const bar=document.createElement('span')
    if(done) bar.className='on'
    $('bars').append(bar)
    $('stages').children[i].textContent='0'+(i+1)+'  '+r.stage+(done?'  ✓':'')
  })
}
function save(){
  summary()
  if(current.sample)return
  try{
    const tx=db.transaction('projects','readwrite')
    tx.objectStore('projects').put(project,'draft')
    tx.oncomplete=()=>{if(!current.sample)$('saved').textContent='Saved on this device'}
    tx.onabort=()=>{$('saved').textContent='Save failed. Export a backup.'}
  } catch {$('saved').textContent='Storage unavailable. Export a backup.'}
}
function edit(){record().time=new Date().toISOString();save()}
function render(){
  $('feedback').textContent=''
  $('mode').textContent=current.sample?'FICTIONAL SAMPLE · TEMPORARY':'EVIDENCE STUDIO / LOCAL'
  $('toggle').textContent=current.sample?'Back to my project':'Try sample project'
  $('saved').textContent=current.sample?'Sample edits are temporary':''
  $('stages').replaceChildren()
  current.records.forEach((r,i)=>{
    const b=document.createElement('button')
    if(index===i)b.className='active'
    b.onclick=()=>{index=i;render()}
    $('stages').append(b)
  })
  for(const key of ['name','url','release']){
    $(key).value=current[key]
    $(key).oninput=()=>{current[key]=$(key).value;if(key==='url')current.meta='';save()}
  }
  $('stage').textContent=record().stage
  $('hint').textContent=hints[index]
  for(const key of ['note','model','tool','effort','why']){
    $(key).value=record()[key]||''
    $(key).oninput=()=>{record()[key]=$(key).value;edit()}
  }
  $('next').textContent=index===7?'First stage ↑':'Next stage →'
  previews.forEach(url=>URL.revokeObjectURL(url))
  previews=[]
  $('images').replaceChildren()
  record().files.forEach((file,i)=>{
    const img=document.createElement('img')
    img.src=URL.createObjectURL(file);previews.push(img.src)
    const b=document.createElement('button')
    b.append(img,'Remove ×')
    b.onclick=()=>{record().files.splice(i,1);render();edit()}
    $('images').append(b)
  })
  summary()
}
$('shots').onchange=()=>{
  const files=[...$('shots').files];$('shots').value=''
  if(files.some(f=>!['image/png','image/jpeg'].includes(f.type)) ||
    current.records.flatMap(r=>r.files).concat(files).reduce((n,f)=>n+f.size,0)>30000000){
    $('feedback').textContent='Use PNG or JPEG images totaling up to 30 MB.';return
  }
  record().files.push(...files);render();edit()
}
$('toggle').onclick=()=>{current=current.sample?project:sample;index=0;render()}
$('next').onclick=()=>{index=(index+1)%8;render()}
$('load').onclick=async()=>{
  const target=current,url=target.url
  $('feedback').textContent=''
  try{
    const id=repoId(url)
    $('load').disabled=true
    const res=await fetch('https://api.github.com/repos/'+id,{credentials:'omit',referrerPolicy:'no-referrer'})
    if(!res.ok)throw Error('GitHub returned '+res.status+'. Check the public URL or continue manually.')
    const info=await res.json()
    if(current!==target||target.url!==url)return
    if(!current.name)current.name=info.name
    current.meta=info.full_name+' · '+info.default_branch+' · last push '+info.pushed_at+' · checked '+new Date().toISOString()
    render();save()
  }catch(e){$('feedback').textContent=e.message}
  finally{$('load').disabled=false}
}
$('download').onclick=async()=>{
  try{
    const label=current.sample?'Sample':'Evidence'
    const blob=await archive(pack(current))
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob);a.download='DevProof-'+label+'.zip';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch{$('feedback').textContent='Export failed. Try smaller images.'}
}
try{const saved=await openDB();if(saved)current=project=saved}
catch{$('status').textContent='Storage unavailable. Export before closing.'}
render()
