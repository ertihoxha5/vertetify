import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import './edition.css'
import { EditorialPage, Footer } from './editorial'
import { Credentials, Verifier } from './credentials'
import { DiplomaArtwork, RegistryHeader } from './identity'

import { ProductGuide } from './guide'

import { InstitutionAccess } from './access'

function App() {
  const [source, setSource] = useState('Checking environment…')
  const [envMode, setEnvMode] = useState<string>('')
  const workspace = new URLSearchParams(location.search).has('workspace')
  const page = new URLSearchParams(location.search).get("page")
  const access = new URLSearchParams(location.search).has('access')
  const how = new URLSearchParams(location.search).has("how")
  useEffect(() => {
    const pageTitles: Record<string, string> = {
      platform: 'Platform · Vertetify',
      universities: 'For universities · Vertetify',
      graduates: 'For graduates · Vertetify',
      privacy: 'Privacy and data handling · Vertetify'
    }
    document.title = access ? 'Institution access · Vertetify'
      : workspace ? 'Workspace · Vertetify'
      : page ? (pageTitles[page] || 'Vertetify · Registry workspace')
      : how ? 'How it works · Vertetify'
      : 'Vertetify · Verifiable digital diplomas'
  }, [access, workspace, page, how])
  useEffect(() => {
    fetch('/api/workspace').then(async response => {
      if (!response.ok) throw new Error()
      const {mode} = await response.json()
      setEnvMode(mode)
      setSource(mode === 'compellio-local' ? 'Compellio · local test blockchain' :
        mode === 'simulator' ? 'Local simulator · synthetic mode' : 'Unknown environment')
    }).catch(() => setSource('Environment unavailable'))
  }, [])
  return <><RegistryHeader workspace={workspace} mode={envMode} source={workspace || envMode === 'simulator' ? source : undefined}/><main id="main-content" tabIndex={-1} className={workspace || access ? 'workspace' : 'landing'}>
    {access ? <InstitutionAccess/> : workspace ? <Credentials/> : page ? <EditorialPage page={page}/> : how ? <ProductGuide/> : <>
      <section className="hero"><div className="hero-copy"><p className="eyebrow">Academic credential registry · Synthetic PoC</p>
        <h1><span>Digital diplomas.</span><em>Verifiable by anyone.</em></h1>
        <p className="intro">Universities issue. Graduates share. Anyone with a shared link can verify.</p>
        <div className="actions"><a href="/verify">Verify a diploma</a><a href="/?page=platform">Explore the platform <span aria-hidden="true">↗</span></a></div>
      </div><DiplomaArtwork/></section>
      <nav className="contents" aria-label="On this page"><a href="#how">The workflow</a><a href="#evidence">Inside a diploma</a><a href="#entry">Find your workspace</a></nav>
      <ProductGuide/></>}
    </main><Footer source={source}/></>
}
createRoot(document.getElementById('root')!).render(location.pathname === '/verify' ? <Verifier/> : <App/>)
