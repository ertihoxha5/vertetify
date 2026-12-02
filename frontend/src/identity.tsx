import { useState } from 'react'

const destinations = [
  ['Platform','/?page=platform'], ['How it works','/?how'], ['For universities','/?page=universities'],
  ['For graduates','/?page=graduates'], ['Verify a diploma','/verify'], ['Sign in','/?workspace'],
  ['Request institution access','/?access']
]
export function RegistryHeader({ source, workspace, mode }: { source?: string, workspace?:boolean, mode?:string }) {
  const [open,setOpen]=useState(false)
  const current = location.pathname === '/verify' ? '/verify'
    : new URLSearchParams(location.search).has('access') ? '/?access'
    : new URLSearchParams(location.search).has('workspace') ? '/?workspace'
    : new URLSearchParams(location.search).has('how') ? '/?how'
    : new URLSearchParams(location.search).get('page') ? '/?page=' + new URLSearchParams(location.search).get('page')
    : ''
  const resolvedMode = mode === 'compellio-local' ? 'live' : mode === 'simulator' ? 'simulator' : undefined
  return <header className="masthead">
    <a className="skip-link visually-hidden" href="#main-content">Skip to main content</a>
    <div className="mast-inner">
    <a className="wordmark" href="/" aria-label="Vertetify home"><img src="/vertetify-logo.png" width="2188" height="718" alt=""/></a>
    <button type="button" className="menu-toggle secondary" aria-expanded={open} aria-controls="main-nav" onClick={()=>setOpen(!open)}>{open?'Close menu':'Menu'}</button>
    <nav id="main-nav" data-open={open} aria-label="Main navigation" onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);document.querySelector<HTMLButtonElement>('.menu-toggle')?.focus()}}}>
      {destinations.filter(([label])=>!workspace || label!=='Sign in').map(([label,url])=><a key={url} href={url} aria-current={current===url?'page':undefined}>{label}</a>)}</nav>
  </div>{source && <div className="source-line" data-mode={resolvedMode}><span className="source-dot" aria-hidden="true"/>{source}</div>}</header>
}

export function DiplomaArtwork() {
  const [shared, setShared] = useState(false)
  return <figure className="specimen">
    <div className="specimen-stack">
      <div className="specimen-sheet" key={String(shared)} aria-live="polite">
        <div className="specimen-imprint"><img src="/vertetify-logo.png" width="2188" height="718" alt="Vertetify"/><span>Synthetic specimen</span></div>
        {shared ? <><h2>Shared details</h2><dl>{[
          ['Issuer identifier','juniper'], ['Award','BSc'], ['Programme','Computer Science'], ['Award date','30 June 2026']
        ].map(([field,value])=><div key={field}><dt>{field}</dt><dd>{value}</dd></div>)}</dl></> :
        <><p className="specimen-issuer">Juniper Valley University</p><h2>Diploma</h2><p className="specimen-award">Bachelor of Science<br/><em>Computer Science</em></p>
        <div className="engraving" aria-hidden="true">{Array.from({length:32},(_,i)=><i key={i} style={{transform:'rotate('+i*5.625+'deg)'}}/>)}</div></>}
      </div>
    </div>
    <figcaption><button type="button" aria-pressed={shared} onClick={()=>setShared(!shared)}>{shared?'Show diploma':'Preview shared details'} <span aria-hidden="true">↻</span></button></figcaption>
  </figure>
}