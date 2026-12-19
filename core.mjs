export const stages = ['Understand','Plan','Build','Test','Review','Document','Ship','Automate']
export function fresh(sample=false) {
  const examples = ['Students lose track of library loans.','Sketch a due-date list and a renewal flow.','Added a sortable loans view.','Checked same-day and overdue loans.','Improved keyboard focus after review.']
  return {sample, name:sample?'Shelf · Demo':'', url:'', release:'', records:stages.map((stage,i)=>({
    stage, note:sample?examples[i]||'':'', files:[]
  }))}
}
export function repoId(value) {
  const match = value.trim().match(/^https:\/\/github\.com\/([a-z\d-]+\/[\w.-]+)\/?$/i)
  if (!match || /\/\.+$/.test(match[1])) throw Error('Enter a public URL like https://github.com/owner/project')
  return match[1]
}
export function pack(project) {
  const entries = []
  const lines = ['# '+(project.sample?'FICTIONAL SAMPLE — ':'')+(project.name||'Untitled'), '',
    'Repository: '+(project.url||'Missing'), 'Release: '+(project.release||'Missing')]
  if (project.meta) lines.push('GitHub snapshot: '+project.meta)
  if (project.snapshot) {
    lines.push('', '### Repository files', ...project.snapshot.results,
      'File names only. No test or workflow results inferred.', '', '### Recent commits', ...project.snapshot.history)
  }
  for (const [i,r] of project.records.entries()) {
    lines.push('', '## '+r.stage,'',r.note||'No note recorded','',
      'Last edited: '+(r.time||'—'),'Capability: '+(r.tool||'—'),'Model: '+(r.model||'—'),
      'Reasoning effort: '+(r.effort||'—'),'Why: '+(r.why||'—'),'')
    r.files.forEach((file,j)=>{
      const path = 'images/'+(i+1)+'-'+r.stage+'-'+(j+1)+(file.type==='image/png'?'.png':'.jpg')
      entries.push([path,file])
      lines.push('![Screenshot]('+path+')')
    })
  }
  entries.push(['Evidence.md',new Blob([lines.join('  \n')])])
  return entries
}

// ZIP store mode: PNG and JPEG inputs are already compressed.
export async function archive(entries) {
  const parts=[], directory=[]
  let offset=0, size=0
  const u16=n=>[n&255,(n>>>8)&255]
  const u32=n=>[...u16(n),...u16(n>>>16)]
  for(const [path,file] of entries) {
    const name=new TextEncoder().encode(path)
    const data=new Uint8Array(await file.arrayBuffer())
    let crc=-1
    for(const byte of data) {
      crc^=byte
      for(let bit=0;bit<8;bit++) crc=(crc>>>1)^((crc&1)?0xedb88320:0)
    }
    const common=[20,0,0,0,0,0,0,0,33,0,...u32(~crc),...u32(data.length),...u32(data.length),...u16(name.length),0,0]
    const header=Uint8Array.from([80,75,3,4,...common,...name])
    const record=Uint8Array.from([80,75,1,2,20,0,...common,...Array(10).fill(0),...u32(offset),...name])
    parts.push(header,data)
    directory.push(record)
    offset+=header.length+data.length
    size+=record.length
  }
  const count=u16(entries.length)
  return new Blob([...parts,...directory,Uint8Array.from([80,75,5,6,0,0,0,0,...count,...count,...u32(size),...u32(offset),0,0])],{type:'application/zip'})
}

export function overview(project) {
  const rows = project.records.map((r,i) => ({
    i, stage:r.stage, time:r.time, note:r.note.trim(), images:r.files.length,
    journal:['model','effort','tool','why'].every(key => r[key]?.trim())
  }))
  const timeline = rows.filter(row => row.time).sort((a,b) => b.time.localeCompare(a.time))
  const gaps = rows.filter(row => !row.note)
  let repo = false, release = false
  try { repo = Boolean(repoId(project.url)) } catch {}
  try {
    const site = new URL(project.release)
    release = site.protocol === 'https:' && !site.username && !site.password
  } catch {}
  return {rows, timeline, gaps, repo, release,
    images:rows.reduce((sum,row) => sum+row.images,0),
    journals:rows.filter(row => row.journal).length}
}

export async function inspectRepo(url, request=fetch) {
  const id=repoId(url)
  async function read(path) {
    const response=await request('https://api.github.com/repos/'+id+path,{
      credentials:'omit', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(12000)
    })
    if (!response.ok) {
      if ([403,429].includes(response.status)) throw Error('GitHub limited this request. Try again later or continue manually.')
      throw Error('GitHub returned '+response.status+'. Check that the repository is public.')
    }
    return response.json()
  }
  const info=await read('')
  if (info.private!==false) throw Error('Only public repositories can be checked.')
  const commits=await read('/commits?per_page=5').catch(()=>null)
  const head=commits?.[0]?.sha
  const tree=head ? await read('/git/trees/'+head+'?recursive=1').catch(()=>null) : null
  const paths=tree?.tree?.filter(item=>item.type==='blob').map(item=>item.path)||[]
  function check(pattern) {
    return paths.some(path=>pattern.test(path))?'Found':!tree?.tree || tree.truncated?'Unknown':'Not detected'
  }
  const results=[
    'README · '+check(/^readme(?:\..+)?$/i),
    'AGENTS.md · '+check(/^AGENTS\.md$/),
    'Test files · '+check(/(?:^|\/)(?:test_[^/]+\.py|[^/]+\.(?:test|spec)\.[cm]?[jt]sx?|[^/]+_test\.(?:go|py)|(?:tests?|__tests__)\/[^/]+\.(?:[cm]?[jt]sx?|py|go|rb))$/i),
    'GitHub Actions · '+check(/^\.github\/workflows\/[^/]+\.ya?ml$/)
  ]
  const summary=info.full_name+' · '+info.default_branch+' · checked '+new Date().toISOString()
  const history=commits?.length ? commits.map(c=>c.commit.committer.date.slice(0,10)+' · https://github.com/'+id+'/commit/'+c.sha) : ['Commit history unavailable']
  return {name:info.name,summary,results,history}
}
