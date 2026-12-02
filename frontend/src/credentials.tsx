import { FormEvent, useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { RegistryHeader } from './identity'

import { api } from './api'
import { Management } from './access'
type Item = {id:string, snapshot:Record<string,string>, state:string, reference:string|null,version:number|null,last_matched:string|null,registry_checksum?:string,profile_tar?:string|null,mode?:string}
import { Dashboard, type Role } from './dashboard'
type ActiveShare = { id:string, expires:string, programme:string }
const example = {subject_display_name:'Drita Demo',program_name:'Shkencë Kompjuterike',award_name:'BSc',award_date:'2026-06-30'}
const labels = {subject_display_name:'Synthetic graduate',program_name:'Programme',award_name:'Award',award_date:'Award date'}
const sourceName = (mode:string) => mode === 'compellio-local' ? 'Compellio · local test blockchain' : mode==='simulator' ? 'Local simulator' : 'Unknown environment'

function timeRemaining(expires: string) {
  const diff = new Date(expires).getTime() - Date.now()
  if (diff <= 0) return 'Expired'
  const hours = Math.floor(diff / 3_600_000)
  const days = Math.floor(hours / 24)
  if (days >= 1) return `${days}d ${hours % 24}h left`
  if (hours >= 1) return `${hours}h left`
  return 'Less than 1h left'
}

export function Credentials() {
  const [role,setRole] = useState<Role|null>(null)
  const [holders,setHolders] = useState<string[]>([])
  const [institution,setInstitution] = useState('')
  const [selected,setSelected] = useState<string|null>(null)
  const detail = useRef<HTMLDialogElement>(null)
  const [items,setItems] = useState<Item[]>([])
  const [query,setQuery]=useState('')
  const [filter,setFilter]=useState('')
  const [page,setPage]=useState(0)
  const [draft,setDraft]=useState(example)
  const visibleRows=items.filter(i=>(!filter || i.state===filter) && [i.id,i.snapshot.program_name,i.snapshot.award_name,i.reference].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const pageCount=Math.ceil(visibleRows.length/12)
  const currentPage=Math.min(page,Math.max(0,pageCount-1))
  const [expired,setExpired]=useState<ActiveShare[]>([])
  const [shares,setShares] = useState<ActiveShare[]>([])
  const refreshSequence = useRef(0)
  const [message,setMessage] = useState('')
  const [link,setLink] = useState('')
  const [busy,setBusy] = useState(false)
  const [account,setAccount] = useState(new URLSearchParams(location.search).has('invited') ? 'invited' : new URLSearchParams(location.search).has('graduate') ? 'fixture-holder' : 'fixture-registrar')
  const sharePanel = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (link) sharePanel.current?.focus() }, [link])
  async function refresh(){
    const sequence = ++refreshSequence.current
    const result = await api('diplomas')
    const selectedId = new URLSearchParams(location.search).get('credential')
    const visible = result.items.some((item:Item)=>item.id===selectedId)
    const sharePath=selectedId ? 'shares?credential='+encodeURIComponent(selectedId) : 'shares'
    const [active,ended]=result.role==='holder' && (!selectedId || visible) ?
      await Promise.all([api(sharePath),api(sharePath+(selectedId?'&':'?')+'expired=true')]) : [[],[]]
    if (sequence !== refreshSequence.current) return
    setHolders(result.holders);setInstitution(result.institution); setRole(result.role); setItems(result.items); setShares(active); setExpired(ended)
  }
  useEffect(()=>{ refresh().catch(()=>{}) },[])
  useEffect(()=>{
    if(!items.some(item=>['registered','dispatching','queued'].includes(item.state))) return
    const timer = window.setTimeout(()=>refresh().catch(()=>setMessage('Refresh to check issuance.')),3000)
    return ()=>clearTimeout(timer)
  },[items])
  function resetSession() {
    refreshSequence.current++
    setRole(null); setItems([]); setShares([]); setExpired([]); setPage(0); setQuery(''); setFilter(''); setDraft(example); setLink(''); setSelected(null)
  }
  async function run(action:()=>Promise<void>) {
    setBusy(true); setMessage('')
    try { await action() } catch(error){ if (error instanceof Error && error.message === 'Sign-in required.') resetSession(); setMessage(error instanceof Error ? error.message : 'Request failed.') }
    finally {setBusy(false)}
  }
  function signIn(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    void run(async()=>{await api('session','POST',fields); await refresh()})
  }
  const detailKey = new URLSearchParams(location.search).get('credential')
  const walletItem = role === 'holder' ? items.find(i=>i.id===detailKey) : undefined
  const receipt = items.find(item => item.id === selected)
  useEffect(() => { if (receipt && !detail.current?.open) detail.current?.showModal() }, [receipt])
  if (!role) return <div className="workspace-signin">
    <section className="workspace-welcome" aria-labelledby="workspace-welcome-title">
      <p className="eyebrow">Digital credentials · Local demonstration</p>
      <h1 id="workspace-welcome-title">A diploma that can be checked, not just shared.</h1>
      <p>A university issues a credential, its graduate chooses what to share, and a recipient can check the evidence online.</p>
      <ol className="workspace-steps">
        <li><span>01</span><div><strong>Issue</strong><p>An authorized registrar creates a synthetic diploma.</p></div></li>
        <li><span>02</span><div><strong>Register proof</strong><p>A cryptographic commitment is recorded through the selected registry.</p></div></li>
        <li><span>03</span><div><strong>Share and verify</strong><p>The graduate shares a limited link; anyone can check its current evidence.</p></div></li>
      </ol>
      <div className="workspace-affiliations" aria-label="Project context">
        <span><small>Challenge</small><strong>BlockJump Kosovo</strong></span>
        <span><small>Registry integration</small><strong>Compellio</strong></span>
      </div>
      <p className="workspace-note">Synthetic records only. The default local setup uses a simulator; the separate Compellio test-chain setup is documented in the repository.</p>
      <nav className="workspace-links" aria-label="Learn more"><a href="/?how">See how it works</a><a href="/verify">Open public verifier</a></nav>
    </section>
    <section className="access-panel signin-panel"><p className="eyebrow">Account access</p><h2>Staff and graduate sign-in</h2><p className="signin-intro">Choose a demonstration role or sign in with an invitation account.</p><form onSubmit={signIn}>
      <label>Fixture account<select name={account==="invited"?undefined:"member"} value={account} onChange={e=>setAccount(e.target.value)}><option value="fixture-registrar">Registrar · Juniper Valley</option><option value="fixture-holder">Graduate · Juniper Valley</option><option value="fixture-auditor">Auditor · Alder Ridge</option><option value="fixture-operator">Platform operator</option><option value="invited">Invited account</option></select></label>
      {account==="invited" && <label>Account ID<input required name="member" autoComplete="username" autoCorrect="off" autoCapitalize="none" spellCheck={false}/></label>}
      <label>Local password<input type="password" name="password" placeholder="Enter your local password" required autoComplete="current-password"/></label>
      <button type="submit" disabled={busy}>Sign in <span aria-hidden="true">↗</span></button>{account!=="invited" && <details><summary>Find my local password</summary><p>Run this in the project terminal and enter the result above.</p><code>docker compose exec -T web python flows.py {account}</code></details>}</form><p role="status">{message}</p></section>
  </div>
  const titles = {holder:'Graduate wallet',registrar:'Registry evidence',admin:'University administration',superadmin:'Platform operations',auditor:'Institution workspace'}
  function downloadQr() {
    const svg = sharePanel.current?.parentElement?.querySelector('svg')
    if (!svg) return
    const xml = new XMLSerializer().serializeToString(svg)
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'vertetify-share-qr.svg'
    anchor.click()
    URL.revokeObjectURL(url)
    setMessage('QR code downloaded.')
  }
  return <Dashboard role={role} institution={institution} title={titles[role]} busy={busy}
    onLogout={()=>void run(async()=>{await api('session','DELETE');resetSession()})}>
      {message && <p className="dash-notice" role="status"><svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="8"/><path d="M6.5 10.2l2.3 2.3 4.7-4.8" strokeLinecap="round" strokeLinejoin="round"/></svg>{message}</p>}
      {(role==='admin' || role==='superadmin') && <Management role={role}/>}
      {role==='registrar' && <div className="overview" aria-label="Institution overview"><span><strong>{items.length}</strong> credentials</span><span><strong>{items.filter(i=>i.state==='issued').length}</strong> issued</span><span><strong>{items.filter(i=>i.state==='draft').length}</strong> drafts</span><span><strong>{items.filter(i=>['queued','dispatching','registered'].includes(i.state)).length}</strong> pending</span><span><strong>{items.filter(i=>i.state==='review').length}</strong> in review</span></div>}
      {role==='registrar' && items.length>0 && <details className="distribution"><summary>Credential status distribution</summary><p>Current records · all award dates · {sourceName(items[0].mode || '')}</p>{Array.from(new Set(items.map(i=>i.state))).sort().map(state=>{
        const count=items.filter(i=>i.state===state).length
        return <div key={state}><span>{state}</span><meter aria-label={state} value={count} max={items.length}/><b>{count} of {items.length}</b></div>
      })}</details>}
      {role==='registrar' && <details className="issue-form" id="issue"><summary>Issue a diploma</summary><form className="draft-form" onSubmit={e=>{e.preventDefault(); const fields=Object.fromEntries(new FormData(e.currentTarget)); void run(async()=>{const created=await api('diplomas','POST',fields);await refresh();setSelected(created.id);setMessage('Draft created. Review the award before confirming issuance.')})}}>
        <label>Graduate account<select name="holder" required>{holders.map(h=><option key={h}>{h}</option>)}</select></label>
        {Object.entries(example).map(([k,v])=><label key={k}>{labels[k as keyof typeof labels]}<input required name={k} value={draft[k as keyof typeof draft]} onChange={e=>setDraft({...draft,[k]:e.target.value})} placeholder={v} type={k==='award_date'?'date':'text'}/></label>)}
        <aside className="draft-preview"><small>Diploma preview · draft</small><h3>{draft.award_name} · {draft.program_name}</h3><p>{draft.subject_display_name} · {draft.award_date}</p><em>{institution}</em></aside><button type="submit" disabled={busy || !holders.length}>{holders.includes("fixture-holder") ? "Create draft for fixture holder" : "Create diploma draft"}</button></form></details>}
      {role==='registrar' && <section className="records" id="records"><h3>Institution credentials</h3>
        <div className="register-tools"><label>Search credentials<input type="search" placeholder="Award, programme, ID or TAR" value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/></label>
        <label>Issuance state<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0)}}><option value="">All states</option>{Array.from(new Set(items.map(i=>i.state))).sort().map(s=><option key={s}>{s}</option>)}</select></label></div>
        <div tabIndex={0} role="region" aria-label="Institution credentials" className="table-wrapper">
        <table><caption className="visually-hidden">Institution credentials</caption><thead><tr><th scope="col">Credential</th><th scope="col">Award date</th><th scope="col">State</th></tr></thead><tbody>
        {visibleRows.slice(currentPage*12,currentPage*12+12).map(item=><tr key={item.id}><th scope="row"><button type="button" className="record-link" onClick={()=>setSelected(item.id)}>{item.snapshot.award_name} &middot; {item.snapshot.program_name}<small>{item.id}</small></button></th>
          <td>{item.snapshot.award_date}</td><td><span className={'state state-'+item.state}>{item.state}</span></td></tr>)}</tbody></table>
        </div>
        <div className="pager"><span role="status">{visibleRows.length ? `Records ${currentPage*12+1}–${Math.min(currentPage*12+12,visibleRows.length)} of ${visibleRows.length}` : 'No credentials match this view.'}</span>{pageCount>1 && <><button type="button" className="secondary" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</button><button type="button" className="secondary" disabled={currentPage+1>=pageCount} onClick={()=>setPage(currentPage+1)}>Next</button></>}</div>
        <dialog className="receipt-drawer" ref={detail} onClose={()=>setSelected(null)} aria-labelledby="receipt-heading">{receipt && <>
          <div className="drawer-head"><div><p className="eyebrow">{institution}</p><h2 id="receipt-heading">Evidence details</h2></div><button type="button" className="secondary drawer-close" aria-label="Close details" onClick={()=>detail.current?.close()}>&times;</button></div>
          <p>{receipt.snapshot.award_name} &middot; {receipt.snapshot.program_name}</p>
          {receipt.state === 'issued' && <p className="drawer-status done" role="status"><svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="8"/><path d="M6.5 10.2l2.3 2.3 4.7-4.8" strokeLinecap="round" strokeLinejoin="round"/></svg>Diploma issued — registry evidence matched</p>}
          {['queued','dispatching','registered'].includes(receipt.state) && <p className="drawer-status pending" role="status"><svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="8"/><path d="M10 6.5V10l2.5 1.5" strokeLinecap="round"/></svg>Issuance confirmed — anchoring and verifying on registry…</p>}
          <dl><div><dt>Credential</dt><dd>{receipt.id}</dd></div><div><dt>Issuance state</dt><dd><span className={'state state-'+receipt.state}>{receipt.state}</span></dd></div></dl>
          <dl><div><dt>Matched TAR version</dt><dd>{receipt.version ?? 'Unavailable'}</dd></div><div><dt>Last issuance evidence match</dt><dd>{receipt.last_matched ? new Date(receipt.last_matched).toLocaleString() : 'Awaiting match'}</dd></div></dl><dl><div><dt>Environment</dt><dd>{receipt.mode ? sourceName(receipt.mode) : 'Unavailable'}</dd></div></dl><h3>Registry reference</h3>{receipt.reference ? <code>{receipt.reference}</code> : <p>No receipt recorded.</p>}
          {receipt.reference && <CopyField value={receipt.reference} label="Copy reference"/>}
          {receipt.reference?.startsWith('urn:tar:eip155.') && <dl><div><dt>Chain ID</dt><dd>{receipt.reference.split(':')[2].split('.')[1]}</dd></div><div><dt>Contract</dt><dd><code>{receipt.reference.split(':')[3]}</code></dd></div></dl>}
          {receipt.profile_tar && <><h3>Diploma profile TAR</h3><code>{receipt.profile_tar}</code><CopyField value={receipt.profile_tar} label="Copy profile reference"/></>}
          <h3>Issuance-time TAR checksum</h3>{receipt.registry_checksum ? <><code>{receipt.registry_checksum}</code><CopyField value={receipt.registry_checksum} label="Copy checksum"/></> : <p>{receipt.state==='issued' ? 'Issued before checksum storage (re-verify via graduate share to check live chain).' : 'Pending registry confirmation.'}</p>}
          <p>{receipt.state==='issued' ? 'Evidence matched when the institution issued this diploma. Open a current graduate share for a fresh check.' :
            receipt.state==='review' ? 'An operator must review the evidence before issuance.' : receipt.state==='registered' ? 'Receipt recorded. Independent readback is pending.' : receipt.state==='draft' ? 'Ready for registrar confirmation.' : 'Issuance is pending.'}</p>
          <div className="drawer-actions">{receipt.state==='draft' && <button type="button" disabled={busy} onClick={()=>run(async()=>{await api('diplomas/'+receipt.id+'/issue','POST');await refresh();setMessage('Issuance confirmed — queued for registry anchoring.')})}>Confirm issuance</button>}
          <button type="button" className="secondary" onClick={()=>detail.current?.close()}>Close details</button></div></>}</dialog></section>}
      {role==='holder' && <div className="overview"><span><strong>{items.length}</strong> diplomas</span><span><strong>{shares.length}</strong> {detailKey ? 'active links for this diploma' : 'active verification links'}</span></div>}
      {role==='holder' && <h2 id="wallet">My diplomas</h2>}
      {role==='holder' && <p>Each share reveals the award, programme, award date and issuer. Your name stays private.</p>}
      {role==='holder' && detailKey && <><a href="/?workspace&graduate">Back to wallet</a>{!walletItem && <p>Credential unavailable for this account.</p>}</>}
      {role!=='registrar' && (detailKey ? items.filter(i=>i.id===walletItem?.id) : items).map(i=><article key={i.id}><div className="wallet-paper" data-credential={i.id}><small>Academic credential · {institution}</small><strong>{i.snapshot.award_name} · {i.snapshot.program_name}</strong>
        <a href={'/?workspace&graduate&credential='+i.id}>Open credential details</a>
        {detailKey && <dl><div><dt>Issuer identifier</dt><dd>{i.snapshot.issuer_id}</dd></div><div><dt>Programme</dt><dd>{i.snapshot.program_name}</dd></div><div><dt>Award</dt><dd>{i.snapshot.award_name}</dd></div><div><dt>Award date</dt><dd>{i.snapshot.award_date}</dd></div></dl>}
        <p>{i.snapshot.subject_display_name} · {i.snapshot.award_date}</p>
        {role==='holder' && <p className="disclosure-pill">Shares: Award, programme, date, issuer · Name stays private</p>}
        <span className={'state state-'+i.state}>{i.state}</span>{i.reference && <details><summary>Registry reference</summary><code>{i.reference}</code></details>}</div>
        {role==='holder' && <button type="button" disabled={busy} onClick={()=>run(async()=>{const r=await api('diplomas/'+i.id+'/share','POST');setLink(location.origin+'/verify#t='+r.token);await refresh()})}>Share award, programme, date and institution</button>}</article>)}
      {!items.length && role!=="admin" && role!=="superadmin" && <p>No diplomas available for this account.</p>}
      {link && <div className="share-panel"><h3 tabIndex={-1} ref={sharePanel}>Verification link · 7 days</h3><QRCodeSVG value={link} size={144} title="Verification link QR code"/>
        <p><a href={link} target="_blank" rel="noreferrer">Open verification link</a></p>
        <div className="share-actions"><button type="button" disabled={busy} onClick={()=>run(async()=>{await navigator.clipboard.writeText(link);setMessage('Verification link copied.')})}>Copy link</button>
        <button type="button" className="secondary" disabled={busy} onClick={downloadQr}>Download QR</button>
        <button type="button" className="secondary" disabled={busy} onClick={()=>window.print()}>Print share</button>
        <button type="button" className="secondary" disabled={busy} onClick={()=>run(async()=>{await api('shares/disable','POST',{token:link.split('#t=')[1]});setLink('');setMessage('Share disabled.');await refresh()})}>Disable this link</button></div></div>}
      {role==='holder' && <div className="share-list" id="sharing"><h3>Active verification links</h3>
        {shares.length===0 ? <p>No active links.</p> : shares.map(share=><article key={share.id}>
          <div><strong>{share.programme}</strong><small>Link {share.id.slice(0,8)} · {timeRemaining(share.expires)} · Expires {new Date(share.expires).toLocaleString()}</small></div>
          <button type="button" className="secondary" disabled={busy} aria-label={'Disable link '+share.id.slice(0,8)} onClick={()=>run(async()=>{
            await api('shares/'+share.id,'DELETE');setLink('');setMessage('Share disabled.');await refresh()
          })}>Disable link</button></article>)}</div>}
      {role==='holder' && <details className="expired-shares"><summary>Expired links ({expired.length})</summary>{expired.length ? expired.map(s=><p key={s.id}>{s.programme} · Expired {new Date(s.expires).toLocaleString()}</p>) : <p>No expired links in this view.</p>}</details>}
    </Dashboard>
}

function CopyField({value,label}:{value:string,label:string}){
  const [message,setMessage]=useState('')
  return <><button type="button" className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(value);setMessage('Copied.')}catch{setMessage('Select the value above to copy it.')}}}>{label}</button> <small role="status">{message}</small></>
}

type Lang = 'en' | 'sq'

const verifyCopy = {
  en: {
    eyebrow: 'Public verification',
    title: 'Verify a diploma',
    lead: 'Scan the shared QR code or paste their shared link. No account is required.',
    inputLabel: 'Verification link',
    inputHint: 'Paste a full link from this Vertetify site (ending in #t=…).',
    submit: 'Verify',
    retry: 'Try again',
    checking: 'Checking proof…',
    pastePrompt: 'Paste the link shared by the graduate.',
    invalidUrl: 'Enter a verification link from this Vertetify site.',
    unavailableErr: 'Proof unavailable',
    checked: 'Checked',
    evidenceCheck: 'Evidence check',
    simBanner: 'Simulation — no live registry verification',
    simSource: 'Local simulator',
    liveSource: 'Compellio · local test blockchain',
    explainerTitle: 'What this check covers',
    explainerBody: 'A match confirms the institution’s recorded diploma commitment against the selected registry. Confirm the presenter’s identity and exact document separately. If a link has expired or been disabled, ask the graduate for a new one.',
    badges: {
      verified_local_chain: 'Verified',
      matched_simulator: 'Simulated',
      link_unavailable: 'Unavailable',
      proof_unavailable: 'Temporarily unavailable',
      evidence_mismatch: 'Mismatch',
      not_found: 'Not found'
    } as Record<string, string>,
    states: {
      verified_local_chain: 'Registry and local blockchain evidence match',
      matched_simulator: 'Local simulator records match',
      link_unavailable: 'Link expired, disabled or unavailable',
      proof_unavailable: 'Registry proof unavailable',
      evidence_mismatch: 'Evidence mismatch',
      not_found: 'Registry record missing'
    } as Record<string, string>,
    fields: {
      award_name: 'Award',
      program_name: 'Programme',
      award_date: 'Award date',
      issuer_id: 'Issuer identifier'
    } as Record<string, string>
  },
  sq: {
    eyebrow: 'Verifikim publik',
    title: 'Verifikoni një diplomë',
    lead: 'Skanoni kodin QR të ndarë ose ngjitni lidhjen e dërguar. Nuk nevojitet llogari.',
    inputLabel: 'Lidhja e verifikimit',
    inputHint: 'Ngjitni lidhjen e plotë nga kjo faqe Vertetify (që mbaron me #t=…).',
    submit: 'Verifiko',
    retry: 'Provo përsëri',
    checking: 'Duke kontrolluar provën…',
    pastePrompt: 'Ngjitni lidhjen e ndarë nga i diplomuari.',
    invalidUrl: 'Shkruani një lidhje verifikimi nga kjo faqe Vertetify.',
    unavailableErr: 'Prova është e padisponueshme',
    checked: 'Kontrolluar',
    evidenceCheck: 'Kontrolli i provës',
    simBanner: 'Simulim — pa verifikim të drejtpërdrejtë në regjistër',
    simSource: 'Simulatori lokal',
    liveSource: 'Compellio · blockchain lokal testues',
    explainerTitle: 'Çfarë mbulon ky kontroll',
    explainerBody: 'Përputhja konfirmon integritetin e diplomës së regjistruar në regjistrin e zgjedhur. Verifikoni veçmas identitetin e paraqitësit dhe dokumentin. Nëse lidhja ka skaduar ose është çaktivizuar, kërkoni një lidhje të re nga i diplomuari.',
    badges: {
      verified_local_chain: 'E verifikuar',
      matched_simulator: 'E simuluar',
      link_unavailable: 'E padisponueshme',
      proof_unavailable: 'Përkohësisht e padisponueshme',
      evidence_mismatch: 'Mospërputhje',
      not_found: 'Nuk u gjet'
    } as Record<string, string>,
    states: {
      verified_local_chain: 'Provat e regjistrit dhe blockchain-it lokal përputhen',
      matched_simulator: 'Të dhënat e simulatorit lokal përputhen',
      link_unavailable: 'Kjo lidhje nuk është e disponueshme. Kërkoni një lidhje të re nga i diplomuari.',
      proof_unavailable: 'Verifikimi është përkohësisht i padisponuesëm. Provoni përsëri pas një çasti.',
      evidence_mismatch: 'Mospërputhje e provës',
      not_found: 'Regjistrimi mungon në regjistër'
    } as Record<string, string>,
    fields: {
      award_name: 'Titulli',
      program_name: 'Programi',
      award_date: 'Data e lëshimit',
      issuer_id: 'Identifikuesi i lëshuesit'
    } as Record<string, string>
  }
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'verified_local_chain' || status === 'matched_simulator') {
    return <svg aria-hidden="true" className="status-icon" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="8"/><path d="M6.5 10.2l2.3 2.3 4.7-4.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
  }
  if (status === 'evidence_mismatch' || status === 'not_found') {
    return <svg aria-hidden="true" className="status-icon" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="8"/><path d="M7.2 7.2l5.6 5.6M12.8 7.2l-5.6 5.6" strokeLinecap="round"/></svg>
  }
  if (status === 'link_unavailable' || status === 'proof_unavailable' || status === 'Proof unavailable') {
    return <svg aria-hidden="true" className="status-icon" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="8"/><path d="M10 6v4.5M10 13.5h.01" strokeLinecap="round"/></svg>
  }
  return <svg aria-hidden="true" className="status-icon" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="8"/><path d="M10 6.5V10l2.5 1.5" strokeLinecap="round"/></svg>
}

export function Verifier(){
  const [lang, setLang] = useState<Lang>('en')
  const [result,setResult] = useState<{status:string,source?:string,checked_at?:string,diploma?:Record<string,string>}>({status:'idle'})
  const [input,setInput] = useState('')
  const [inputError,setInputError] = useState(false)
  const generation = useRef(0)
  const lastToken = useRef<string | null>(null)
  const t = verifyCopy[lang]

  useEffect(() => {
    document.title = t.title + ' · Vertetify'
  }, [t.title])

  function verifyToken(token: string) {
    const current = ++generation.current
    lastToken.current = token
    setInputError(false)
    setResult({status:'checking'})
    api('public/verify','POST',{token})
      .then(value => { if (current === generation.current) setResult(value) })
      .catch(() => { if (current === generation.current) setResult({status:'proof_unavailable'}) })
  }

  useEffect(()=>{
    function checkLink() {
      const token = new URLSearchParams(location.hash.slice(1)).get('t')
      history.replaceState(null,'',location.pathname)
      if (!token) { setResult({status:'idle'}); return }
      verifyToken(token)
    }
    checkLink()
    window.addEventListener('hashchange',checkLink)
    return () => { generation.current++; window.removeEventListener('hashchange',checkLink) }
  },[])

  const positive = result.status==='verified_local_chain' || result.status==='matched_simulator'
  const cardState = result.status==='verified_local_chain' ? 'positive'
    : result.status==='matched_simulator' ? 'simulated'
    : result.status==='checking' ? 'loading'
    : result.status==='evidence_mismatch' || result.status==='not_found' ? 'mismatch'
    : result.status==='proof_unavailable' ? 'unavailable'
    : 'neutral'

  const headingText = result.status === 'idle' ? t.pastePrompt
    : result.status === 'checking' ? t.checking
    : result.status === 'invalid_url' ? t.invalidUrl
    : (t.states[result.status] || result.status)

  const headerSource = result.source === 'compellio-local' ? t.liveSource
    : result.source === 'simulator' ? t.simSource
    : t.eyebrow

  const badge = t.badges[result.status]

  return <><RegistryHeader source={headerSource} mode={result.source}/><main id="main-content" tabIndex={-1} className="verify" lang={lang}>
    <div className="verify-top">
      <div><p className="eyebrow">{t.eyebrow}</p><h1>{t.title}</h1></div>
      <div className="lang-switch" role="group" aria-label="Language">
        <button type="button" className="secondary" aria-pressed={lang==='en'} onClick={()=>setLang('en')}>EN</button>
        <button type="button" className="secondary" aria-pressed={lang==='sq'} onClick={()=>setLang('sq')}>SQ</button>
      </div>
    </div>
    <p>{t.lead}</p>
    <form onSubmit={event=>{
      event.preventDefault()
      try {
        const url = new URL(input.trim())
        if (url.origin !== location.origin || url.pathname !== '/verify' || url.username || url.password || url.search || !/^#t=[A-Za-z0-9_-]{43}$/.test(url.hash)) throw new Error()
        setInputError(false);setInput('');location.hash=url.hash
      } catch {
        generation.current++;lastToken.current=null;setInputError(true);setResult({status:'invalid_url'})
      }
    }}><label>{t.inputLabel}<input value={input} onChange={event=>{setInput(event.target.value); if(inputError) setInputError(false)}} required autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} aria-invalid={inputError || undefined} aria-describedby="verify-hint"/><small id="verify-hint">{t.inputHint}</small></label><button type="submit">{t.submit}</button></form>
    <section className={'proof-card '+cardState} aria-live="polite">
      <div className="proof-head">
        <p className="eyebrow">{result.source === 'compellio-local' ? t.liveSource : result.source === 'simulator' ? t.simSource : t.evidenceCheck}</p>
        {badge && <span className={'proof-badge badge-'+cardState}><StatusIcon status={result.status}/>{badge}</span>}
      </div>
      {result.source === 'simulator' && <p className="sim-banner" role="note">{t.simBanner}</p>}
      <h2>{headingText}</h2>
      {result.checked_at && <p className="checked">{t.checked} <time dateTime={result.checked_at}>{new Date(result.checked_at).toLocaleString(lang==='sq'?'sq-AL':undefined,{dateStyle:'medium',timeStyle:'long'})}</time></p>}
      {result.status === 'proof_unavailable' && lastToken.current && <p className="retry-row"><button type="button" className="secondary" onClick={()=>{ if (lastToken.current) verifyToken(lastToken.current) }}>{t.retry}</button></p>}
      {positive && result.diploma && <dl>{Object.entries(result.diploma).map(([k,v])=><div key={k}><dt>{t.fields[k] || k}</dt><dd>{v}</dd></div>)}</dl>}
    </section>
    <aside className="check-explainer"><h3>{t.explainerTitle}</h3><p>{t.explainerBody}</p></aside>
  </main></>
}
