import { onAuthStateChanged, signOut } from 'firebase/auth'
import { auth, createCloudCompany, createCompanyUser, isPlatformAdmin, signInAccount, watchCompanies, watchCompany } from './firebase'
import { useEffect, useState } from 'react'
import { loadDirectory } from './data'
import DeveloperCredit from './DeveloperCredit'

export function Brand() {
  return <a className="brand" href="#inicio"><span className="brand-icon">P</span>Patio<span>Go</span></a>
}

function LoginScreen({ themeToggle, loading, error, busy, onLogin }) {
  const [visible, setVisible] = useState(false)

  return <main className="login-screen">
    <header className="login-header"><Brand />{themeToggle}</header>
    <div className="login-main">
      <div className="login-content">
        <div className="login-intro">
          <p className="login-context">Gestão para estética automotiva</p>
          <h1><span className="login-title-desktop">Entrar no PatioGo</span><span className="login-title-mobile">Acesse sua conta</span></h1>
          <p className="login-description">Sua agenda, ordens de serviço e pátio em um só lugar.</p>
        </div>
        {loading ? <p className="login-loading" role="status">Carregando acesso…</p> : <>
          {error && <p className="login-error" role="alert">{error}</p>}
          <form className="login-form" onSubmit={onLogin}>
            <div className="login-field">
              <label htmlFor="login-username">Usuário</label>
              <input id="login-username" name="username" placeholder="Seu usuário" autoComplete="username" autoCapitalize="none" spellCheck="false" required />
            </div>
            <div className="login-field">
              <label htmlFor="login-password">Senha</label>
              <div className="login-password">
                <input id="login-password" name="password" placeholder="Sua senha" type={visible ? 'text' : 'password'} autoComplete="current-password" required />
                <button type="button" aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'} aria-controls="login-password" onClick={() => setVisible(!visible)}>
                  <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                    <circle cx="12" cy="12" r="2.5" />
                    {visible && <path d="m4 4 16 16" />}
                  </svg>
                </button>
              </div>
            </div>
            <button className="primary" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
          </form>
        </>}
        <DeveloperCredit />
      </div>
      <div className="login-photo" aria-hidden="true"><img src="/login-detailing.jpg" alt="" fetchPriority="high" /></div>
    </div>
  </main>
}

export default function Administration({ children, themeToggle }) {
  const [account, setAccount] = useState(null)
  const [accessCompany, setAccessCompany] = useState(null)
  const [notice, setNotice] = useState('')
  const admin = account?.role === 'platformAdmin'
  const [checking, setChecking] = useState(true)
  const [busy, setBusy] = useState(false)
  const [companies, setCompanies] = useState(null)
  const [cloudCompany, setCloudCompany] = useState(() => sessionStorage.getItem('patiogo:cloud-company'))
  const [directory] = useState(loadDirectory)
  const [hash, setHash] = useState(() => location.hash)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const update = () => setHash(location.hash)
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  useEffect(() => {
    let active = true
    let check = 0
    const stop = onAuthStateChanged(auth, async user => {
      const current = ++check
      setAccount(null)
      setCompanies(null)
      setChecking(Boolean(user))
      if (!user) return
      try {
        const { claims } = await user.getIdTokenResult()
        const role = claims.patioGoRole
        const allowed = role === 'platformAdmin' ? await isPlatformAdmin(user.uid)
          : role === 'company' && /^\d{14}$/.test(claims.patioGoCompany)
        if (!active || current !== check) return
        if (allowed) setAccount({ role, companyId: claims.patioGoCompany })
        else setError('Esta conta não tem acesso ao PatioGo.')
      } catch (failure) {
        if (active && current === check) {
          setError(failure.code === 'permission-denied' ? 'Esta conta não tem acesso ao PatioGo.' : 'Não foi possível verificar o acesso ao Firestore.')
        }
      } finally {
        if (active && current === check) setChecking(false)
      }
    })
    return () => { active = false; stop() }
  }, [])

  useEffect(() => {
    if (!account) return
    const onError = () => {
      setAccount(null)
      setCompanies(null)
      setError('Não foi possível acessar as empresas no Firestore.')
    }
    return account.role === 'platformAdmin'
      ? watchCompanies(setCompanies, onError)
      : watchCompany(account.companyId, setCompanies, onError)
  }, [account])

  async function provisionCompanyAccess(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const username = await createCompanyUser(accessCompany.id, values.get('username'), values.get('password'))
      setNotice('Acesso criado para ' + accessCompany.settings.name + '. Usuário: ' + username)
      setAccessCompany(null)
    } catch (failure) {
      setError(failure.message || 'Não foi possível cadastrar o acesso.')
    } finally {
      setBusy(false)
    }
  }

  async function login(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setError('')
    setBusy(true)
    try {
      await signInAccount(String(values.get('username')).trim(), values.get('password'))
    } catch (failure) {
      setError(failure.code || failure instanceof TypeError ? 'Não foi possível conectar ao serviço de login.' : failure.message)
    } finally {
      setBusy(false)
    }
  }

  function select(id) {
    sessionStorage.setItem('patiogo:cloud-company', id)
    setCloudCompany(id)
    location.hash = '#inicio'
    setHash('#inicio')
  }

  function switchCompany() {
    sessionStorage.removeItem('patiogo:cloud-company')
    setCloudCompany(null)
  }

  function logout() {
    switchCompany()
    signOut(auth).catch(() => setError('Não foi possível encerrar a sessão. Tente novamente.'))
    location.hash = '#inicio'
    setAdding(false)
    setAccessCompany(null)
    setNotice('')
    setError('')
  }

  async function createCompany(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const settings = Object.fromEntries([...values].map(([key, value]) => [key, value.trim()]))
    if (!settings.name) {
      setError('Informe o nome da empresa.')
      return
    }
    const digits = value => String(value ?? '').replace(/\D/g, '')
    if (!/^[0-9./\s-]+$/.test(settings.document) || digits(settings.document).length !== 14) {
      setError('Informe os 14 dígitos do CNPJ.')
      return
    }
    const id = digits(settings.document)
    setBusy(true)
    setError('')
    try {
      const created = await createCloudCompany(id, { ...settings, document: id })
      if (!created) {
        setError('Já existe uma empresa com esse CNPJ.')
        return
      }
      setAdding(false)
      select(id)
    } catch {
      setError('Não foi possível cadastrar a empresa no Firestore.')
    } finally {
      setBusy(false)
    }
  }

  const publicId = hash.match(/^#vitrine\/([a-z0-9-]+)$/)?.[1]
  if (publicId && directory.includes(publicId)) return children({ key: 'public-' + publicId, companyId: publicId, publicView: true })

  const selected = companies?.find(item => item.id === (admin ? cloudCompany : account?.companyId))
  if (account && selected) return children({ key: 'cloud-' + selected.id, companyId: selected.id, cloudSettings: selected.settings, switchCompany: admin ? switchCompany : undefined, logout })

  const loading = checking || (account && !companies)
  if (loading || !admin) return <LoginScreen themeToggle={themeToggle} loading={loading} error={error} busy={busy} onLogin={login} />

  return <main className="admin-screen">
    <div className="theme-header"><Brand />{themeToggle}</div>
    <section aria-labelledby="companies-title">
      <div className="section-head"><div><h1 id="companies-title">Empresas</h1><p>Escolha qual empresa deseja monitorar.</p></div><button onClick={logout}>Sair</button></div>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {accessCompany ? <form className="form admin-form" onSubmit={provisionCompanyAccess}>
        <h2>Acesso para {accessCompany.settings.name}</h2>
        <label>Usuário<input name="username" autoCapitalize="none" autoComplete="off" minLength="3" maxLength="40" required /></label>
        <label>Senha<input name="password" type="password" autoComplete="new-password" minLength="10" required /></label>
        <button className="primary" disabled={busy}>{busy ? 'Salvando…' : 'Criar acesso'}</button>
        <button type="button" disabled={busy} onClick={() => { setAccessCompany(null); setError('') }}>Cancelar</button>
      </form> : adding ? <form className="form admin-form" onSubmit={createCompany}>
        <label>Nome da empresa<input name="name" required /></label>
        <label>CNPJ<input name="document" inputMode="numeric" required /></label>
        <label>Telefone<input name="phone" type="tel" /></label>
        <label>E-mail<input name="email" type="email" /></label>
        <button className="primary" disabled={busy}>{busy ? 'Salvando…' : 'Cadastrar e abrir empresa'}</button>
        <button type="button" disabled={busy} onClick={() => { setAdding(false); setError('') }}>Cancelar</button>
      </form> : <div className="company-list">
        {companies.map(item => <div className="company-entry" key={item.id}>
          <button className="company-choice" onClick={() => select(item.id)}><span className="avatar" aria-hidden="true">{item.settings.name.slice(0, 2).toUpperCase()}</span><span><strong>{item.settings.name}</strong><small>{item.settings.document || 'CNPJ a configurar'}</small></span><span className="company-action">Abrir</span></button>
          <button onClick={() => { setAccessCompany(item); setNotice(''); setError('') }}>Criar acesso</button>
        </div>)}
        <button className="primary" onClick={() => setAdding(true)}>Cadastrar empresa</button>
      </div>}
    </section>
    <DeveloperCredit />
  </main>
}
