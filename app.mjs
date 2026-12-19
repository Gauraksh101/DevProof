import {overview,fresh,inspectRepo,pack,archive} from './core.mjs'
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
const examples = [
  'I kept losing screenshots while preparing my project report.',
  'I planned a simple editor with a separate review screen.',
  'I added a button that exports notes and screenshots together.',
  'I ran the tests and checked the downloaded ZIP.',
  'I noticed the form was crowded and moved extra fields into a menu.',
  'I added setup instructions to the README.',
  'I opened the public link in a signed-out browser.',
  'I set up a workflow to run tests on each push.'
]
function showReview(on) {
  $('reviewPane').hidden=!on
  $('writePane').hidden=on
  $('view').textContent=on?'← Back to writing':'Review & export →'
  $('links').open=false
  $('journal').open=false
  if(on) $('checklist').open=true
  window.scrollTo(0,0)
}
$('view').onclick=()=>showReview($('reviewPane').hidden)
$('selectStage').onchange=()=>jump(Number($('selectStage').value))
$('prev').onclick=()=>jump(Math.max(0,index-1))
function jump(i) {
  showReview(false)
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
  $('action').onclick=()=>{if(missing) jump(missing.i); else { $('checklist').open=true; $('checklist').scrollIntoView() }}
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
    if(row.note) {
      const preview=document.createElement('p')
      preview.textContent=row.note
      preview.style.whiteSpace='pre-wrap'
      button.append(preview)
    }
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
    const bar=document.createElement('button')
    bar.innerHTML='<b>0'+(i+1)+'</b><em></em>'
    bar.querySelector('em').textContent=r.stage
    bar.querySelector('em').style.fontStyle='normal'
    bar.title=r.stage+(done?' · Note recorded':' · No note yet')
    bar.setAttribute('aria-label',bar.title)
    if(index===i)bar.setAttribute('aria-current','step')
    if(done)bar.className='filled'
    bar.onclick=()=>jump(i)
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
    tx.onabort=()=>{$('saved').textContent='Save failed. Download a ZIP.'}
  } catch {$('saved').textContent='Storage unavailable. Download a ZIP.'}
}
function edit(){record().time=new Date().toISOString();save()}
function render(){
  $('example').hidden=!current.sample
  showSnapshot()
  $('feedback').textContent=''
  $('mode').textContent=current.sample?'FICTIONAL SAMPLE · TEMPORARY':'EVIDENCE STUDIO / LOCAL'
  $('toggle').textContent=current.sample?'Back to my project':'Try sample project'
  $('saved').textContent=current.sample?'Sample edits are temporary':''
  $('stages').replaceChildren()
  current.records.forEach((r,i)=>{
    const b=document.createElement('button')
    if(index===i){b.className='active';b.setAttribute('aria-current','step')}
    b.onclick=()=>jump(i)
    $('stages').append(b)
  })
  for(const key of ['name','url','release']){
    $(key).value=current[key]
    $(key).oninput=()=>{current[key]=$(key).value;if(key==='url'){current.meta='';delete current.snapshot;showSnapshot();$('feedback').textContent=''}save()}
  }
  $('step').textContent='STEP '+(index+1)+' OF 8'
  $('prev').disabled=index===0
  $('note').placeholder='Example: '+examples[index]
  $('selectStage').replaceChildren(...current.records.map((r,i)=>new Option((i+1)+' · '+r.stage,i)))
  $('selectStage').value=index
  $('stage').textContent=record().stage
  $('hint').textContent=hints[index]
  for(const key of ['note','model','tool','effort','why']){
    $(key).value=record()[key]||''
    $(key).oninput=()=>{record()[key]=$(key).value;edit()}
  }
  $('next').textContent=index===7?'Review & export →':'Next: '+current.records[index+1].stage+' →'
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
$('toggle').onclick=()=>{current=current.sample?project:sample;index=0;showReview(false);render()}
$('next').onclick=()=>index===7?showReview(true):jump(index+1)
function showSnapshot(){
  const box=$('snapshot')
  box.replaceChildren()
  if(!current.snapshot)return
  const {results,history}=current.snapshot
  const checks=document.createElement('p')
  checks.textContent=results.join('   /   ')
  const info=document.createElement('p')
  info.textContent='File names only. This does not confirm tests passed or workflows ran.'
  const details=document.createElement('details')
  const caption=document.createElement('summary')
  caption.textContent='Recent commits'
  details.append(caption)
  for(const item of history){
    const line=document.createElement('p')
    const [date,url]=item.split(' · ')
    if(url && url.startsWith('https://github.com/')){
      const link=document.createElement('a')
      link.href=url
      link.rel='noreferrer'
      link.target='_blank'
      link.textContent=date+' · '+url.split('/').pop().slice(0,8)+' ↗'
      line.append(link)
    } else line.textContent=item
    details.append(line)
  }
  const remove=document.createElement('button')
  remove.textContent='Remove GitHub summary'
  remove.onclick=()=>{delete current.snapshot;current.meta='';showSnapshot();save()}
  box.append(checks,info,details,remove)
}
$('example').onclick=()=>{
  $('url').value='https://github.com/octocat/Hello-World'
  $('url').dispatchEvent(new Event('input'))
  $('url').focus()
}
$('load').onclick=async()=>{
  const target=current,url=target.url
  $('feedback').textContent=''
  try{
    $('load').disabled=true
    $('load').textContent='Checking GitHub…'
    const snapshot=await inspectRepo(url)
    if(current!==target||target.url!==url)return
    if(!current.name)current.name=snapshot.name
    current.meta=snapshot.summary
    current.snapshot=snapshot
    render();save()
  }catch(e){
    if(current===target && target.url===url) $('feedback').textContent=e.message+' Your notes are unchanged.'
  }finally{
    $('load').disabled=false
    $('load').textContent='Check public repo'
  }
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
function theme(dark) {
  document.body.classList.toggle('dark',dark)
  $('theme').textContent=dark?'Light':'Dark'
  $('theme').title=dark?'Use light mode':'Use dark mode'
}
let dark=matchMedia('(prefers-color-scheme: dark)').matches
try {dark=JSON.parse(localStorage.getItem('devproof-dark'))??dark} catch {}
theme(dark)
$('theme').onclick=()=>{
  dark=!dark
  theme(dark)
  try {localStorage.setItem('devproof-dark',JSON.stringify(dark))} catch {}
}

const reportUrls=[]
function closeReport(){
  $('report').hidden=true
  document.body.classList.remove('printing')
  $('reviewPane').hidden=false
  $('links').hidden=false
  $('hero').hidden=false
  $('toggle').disabled=false
  reportUrls.splice(0).forEach(url=>URL.revokeObjectURL(url))
  $('pages').replaceChildren()
  $('preview').focus()
}
$('close').onclick=closeReport
$('print').onclick=()=>window.print()
$('preview').onclick=()=>{
  const content=$('pages')
  const append=(parent,tag,text,style='')=>{
    const element=document.createElement(tag)
    element.textContent=text
    element.className=style
    parent.append(element)
    return element
  }
  append(content,'p',current.sample?'DEVPROOF / FICTIONAL SAMPLE':'DEVPROOF / EVIDENCE REPORT','caption')
  append(content,'h1',current.name||'Untitled project')
  append(content,'p',$('count').textContent+' · '+overview(current).images+' screenshots')
  append(content,'p','Repository: '+(current.url||'Missing')+'\nRelease: '+(current.release||'Missing'))
  if(current.meta) append(content,'p',current.meta)
  if(current.snapshot){
    append(content,'p',current.snapshot.results.join('  /  '))
    append(content,'p','File names only. Test results and workflow runs are not verified.')
    append(content,'p',current.snapshot.history.join('\n'))
  }
  current.records.forEach((r,i)=>{
    const block=append(content,'article','')
    append(block,'h2','0'+(i+1)+'   '+r.stage)
    append(block,'p',r.note.trim()||'No note recorded','entry')
    if(r.time)append(block,'p','Last edited: '+r.time)
    for(const [key,label] of Object.entries({tool:'Capability',model:'Model',effort:'Reasoning effort',why:'Why'})){
      if(r[key]?.trim())append(block,'p',label+': '+r[key])
    }
    r.files.forEach((file,n)=>{
      const image=append(block,'img','')
      image.alt=r.stage+' screenshot '+(n+1)
      image.src=URL.createObjectURL(file)
      reportUrls.push(image.src)
    })
  })
  $('links').open=false
  $('links').hidden=true
  $('hero').hidden=true
  $('toggle').disabled=true
  $('reviewPane').hidden=true
  $('report').hidden=false
  document.body.classList.add('printing')
  $('close').focus()
  window.scrollTo(0,0)
}
try{const saved=await openDB();if(saved)current=project=saved}
catch{$('links').open=true;$('status').textContent='Storage unavailable. Export before closing.'}
render()
