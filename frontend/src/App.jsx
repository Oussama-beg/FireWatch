// Code map: React application entry point and route/page composition.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes, useNavigate, useLocation, Navigate, useParams } from 'react-router-dom'
import { Flame, MapPin, Bell, UserRound, LogOut, Menu, X, ShieldCheck, PlusCircle, ClipboardList, Info, Settings, Users, StickyNote } from 'lucide-react'
import { api, asArray, clearSession, getUser, setSession } from './api'
import { LanguageSwitcher, useI18n } from './i18n'
import MapPage from './MapPage'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

const CATEGORIES = ['forest_fire', 'smoke', 'controlled_burn', 'other']
const STATUSES = ['reported', 'under_review', 'being_handled', 'contained', 'resolved', 'false_report', 'rejected']

// Shared navigation, responsive menu, account controls, and footer.
function Layout({ children }) {
  const { user, logout } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const isAuthority = Boolean(user?.is_authority || ['officer','admin'].includes(user?.role) || user?.is_admin)
  const canManageAccounts = ['officer','admin'].includes(user?.role) || Boolean(user?.is_admin)
  const [mode, setMode] = useState(() => localStorage.getItem('firewatch_nav_mode') === 'authority' ? 'authority' : 'user')
  // Authority pages always show the authority bar; other pages keep whichever bar the person chose.
  useEffect(() => { if (location.pathname.startsWith('/authority')) setMode('authority') }, [location.pathname])
  useEffect(() => { localStorage.setItem('firewatch_nav_mode', mode) }, [mode])
  const activeMode = isAuthority ? mode : 'user'
  useEffect(() => setMobileOpen(false), [location.pathname])
  const userLinks = [
    [t('nav.home'), '/home', Flame], [t('nav.welcome'), '/welcome', Info], [t('nav.map'), '/map', MapPin], [t('nav.submit'), '/report/submit', PlusCircle],
    [t('nav.notifications'), '/notifications', Bell], [t('nav.history'), '/reports/history', ClipboardList], [t('nav.settings'), '/profile/settings', Settings], [t('nav.help'), '/help', Info],
  ]
  const authorityLinks = [
    [t('nav.reports'), '/authority/reports', ClipboardList],
    ...(canManageAccounts ? [[t('nav.accounts'), '/authority/accounts', Users]] : []),
  ]
  const links = activeMode === 'authority' ? authorityLinks : userLinks
  function switchMode(next) {
    if (next === activeMode) return
    setMode(next)
    navigate(next === 'authority' ? '/authority/reports' : '/home')
  }
  return <div className={`app-shell ${activeMode === 'authority' ? 'mode-authority' : ''}`}>
    <header className="topbar">
      <Link className="brand" to="/welcome"><span className="brand-mark"><Flame size={22}/></span><span>Fire<span className="brand-light">Watch</span><small>{t('brand.tag')}</small></span></Link>
      <button className="mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)} aria-label={t('nav.toggle')}>{mobileOpen ? <X/> : <Menu/>}</button>
      <nav className={mobileOpen ? 'nav open' : 'nav'} aria-label={activeMode === 'authority' ? t('nav.authAria') : t('nav.mainAria')}>
        {isAuthority && <div className="mode-switch" role="group" aria-label={t('nav.switchAria')}>
          <button type="button" className={activeMode === 'user' ? 'active' : ''} aria-pressed={activeMode === 'user'} onClick={() => switchMode('user')}><UserRound size={14}/>{t('nav.user')}</button>
          <button type="button" className={activeMode === 'authority' ? 'active' : ''} aria-pressed={activeMode === 'authority'} onClick={() => switchMode('authority')}><ShieldCheck size={14}/>{t('nav.authority')}</button>
        </div>}
        {links.map(([label, href, Icon]) => <NavLink key={href} to={href} end={href === '/'} className={({isActive}) => isActive ? 'nav-link active' : 'nav-link'}><Icon size={16}/>{label}</NavLink>)}
      </nav>
      <div className="account-area">
        <LanguageSwitcher/>
        {user ? <><span className="user-pill"><UserRound size={16}/>{user.username}</span><button className="icon-button" title={t('acct.logout')} aria-label={t('acct.logout')} onClick={logout}><LogOut size={17}/></button></> : <><Link className="login-link" to="/auth">{t('acct.login')}</Link><Link className="button button-small" to="/auth?mode=register">{t('acct.create')}</Link></>}
      </div>
    </header>
    <main className="main-content">{children}</main>
    <footer><span><Flame size={15}/> FireWatch</span><span>{t('footer.tag')}</span><Link to="/help">{t('footer.help')}</Link></footer>
  </div>
}

// Live preview of files chosen in a form (images and videos) before they are uploaded.
function MediaPreview({ files, onRemove }) {
  const { t } = useI18n()
  const items = useMemo(() => files.map(file => ({ file, url: URL.createObjectURL(file), isVideo: (file.type || '').startsWith('video/') })), [files])
  useEffect(() => () => items.forEach(item => URL.revokeObjectURL(item.url)), [items])
  if (!items.length) return null
  return <div className="media-preview-grid" aria-label={t('media.preview')}>
    {items.map((item, index) => <figure className="media-preview-item" key={`${item.file.name}-${item.file.size}-${index}`}>
      {item.isVideo ? <video src={item.url} muted playsInline controls preload="metadata"/> : <img src={item.url} alt={item.file.name}/>}
      <figcaption title={item.file.name}>{item.file.name}</figcaption>
      <button type="button" className="media-preview-remove" aria-label={t('media.remove', { name: item.file.name })} onClick={() => onRemove(index)}><X size={14}/></button>
    </figure>)}
  </div>
}

// <option> list for report categories.
function CategoryOptions() {
  const { label } = useI18n()
  return CATEGORIES.map(c => <option key={c} value={c}>{label('cat', c)}</option>)
}
// <option> list for incident statuses.
function StatusOptions() {
  const { label } = useI18n()
  return STATUSES.map(s => <option key={s} value={s}>{label('status', s)}</option>)
}

// Public report feed with loading/error states and report cards.
function HomePage() {
  const { t } = useI18n()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  async function load() {
    setLoading(true); setError('')
    try { setReports(asArray(await api('/reports/'), 'Reports endpoint')) } catch (e) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])
  return <div>
    <section className="hero">
      <div className="hero-copy"><div className="eyebrow"><span className="pulse-dot"/> {t('home.eyebrow')}</div><h1>{t('home.h1a')}<br/><em>{t('home.h1b')}</em></h1><p>{t('home.lead')}</p><div className="hero-actions"><Link className="button" to="/report/submit"><PlusCircle size={17}/> {t('home.reportBtn')}</Link><Link className="button button-outline" to="/map"><MapPin size={17}/> {t('home.mapBtn')}</Link></div><div className="hero-note"><ShieldCheck size={16}/> {t('home.note')}</div></div>
      <div className="hero-visual"><div className="visual-orbit orbit-one"/><div className="visual-orbit orbit-two"/><div className="visual-icon"><Flame size={76}/></div><div className="floating-tag tag-top"><span className="tag-dot red"/> {t('home.newReport')} <b>{t('home.justNow')}</b></div><div className="floating-tag tag-bottom"><MapPin size={16}/><span>{t('home.incidentMap')}</span><b>{t('home.live')}</b></div><div className="visual-caption">{t('home.caption')}</div></div>
    </section>
    <section className="section-heading"><div><div className="eyebrow">{t('home.feedEyebrow')}</div><h2>{t('home.recent')}</h2><p>{t('home.recentSub')}</p></div><Link to="/map" className="text-link">{t('home.explore')} <span className="arrow-ne">↗</span></Link></section>
    {error && <div className="notice error">{error}{t('home.errorSuffix')}</div>}
    {loading ? <div className="empty-state">{t('home.loading')}</div> : reports.length ? <div className="report-grid">{reports.map(r => <ReportCard key={r.id} report={r}/>)}</div> : <div className="empty-state"><Flame size={28}/><h3>{t('home.emptyTitle')}</h3><p>{t('home.emptyText')}</p><Link className="button" to="/report/submit">{t('home.emptyBtn')}</Link></div>}
  </div>
}

// Single incident card with author identity, media, status, and voting controls.
function ReportCard({ report }) {
  const { user } = useAuth()
  const { t, label, fmtDate } = useI18n()
  const [votes, setVotes] = useState({up:report.upvotes||0,down:report.downvotes||0})
  const [myVote, setMyVote] = useState(0)
  async function castVote(e,value) { e.preventDefault(); e.stopPropagation(); if(!user){window.location.href='/auth';return} try { const result=await api(`/reports/${report.id}/vote/`,{method:'POST',body:JSON.stringify({value})}); setVotes({up:result.upvotes,down:result.downvotes});setMyVote(result.user_vote) } catch(err) { window.alert(err.message) } }
  const statusLabel = label('status', report.status || 'reported')
  const authorName = report.author_name || report.author_username || t('card.member')
  return <Link to={`/reports/${report.id}`} className="report-card">
    {report.media?.[0]?.url && report.media[0].media_type !== 'video' ? <img className="report-image" src={report.media[0].url} alt={t('card.attachment')}/> : report.media?.[0]?.media_type === 'video' ? <video className="report-image report-video-preview" src={report.media[0].url} muted playsInline preload="metadata"/> : <div className="report-image image-placeholder"><Flame size={32}/><span>{t('card.placeholder')}</span></div>}
    <div className="report-card-body"><div className="post-author">{report.author_photo ? <img src={report.author_photo} alt=""/> : <span className="avatar">{(report.author_name || report.author_username || '?').slice(0,1).toUpperCase()}</span>}<span><b>{authorName} {report.author_is_admin&&<span className="verified-badge" title={t('card.admin')}>✓</span>}{report.author_is_authority&&<span className="verified-badge authority-badge" title={t('card.authority')}>✓</span>}</b><small dir="ltr">@{report.author_username || t('card.unknown')}</small></span></div><div className="card-meta"><span className={`status status-${report.status}`}>{statusLabel}</span>{report.is_official && <span className="official"><ShieldCheck size={13}/> {t('card.official')}</span>}{report.has_authority_note && <span className="noted"><StickyNote size={13}/> {t('card.noted')}</span>}</div><h3 dir="auto">{report.title}</h3><p dir="auto">{report.description}</p><div className="card-footer"><span><MapPin size={14}/>{report.location_text || (report.latitude != null ? `${Number(report.latitude).toFixed(3)}, ${Number(report.longitude).toFixed(3)}` : t('card.noLoc'))}</span><span>{fmtDate(report.created_at)}</span><span>{t('card.comments', { n: report.comment_count || 0 })}</span><span className="vote-actions"><button type="button" aria-label={t('card.up')} onClick={e=>castVote(e,1)}>👍 {votes.up}</button><button type="button" aria-label={t('card.down')} onClick={e=>castVote(e,-1)}>👎 {votes.down}</button></span></div></div>
  </Link>
}

// First-visit landing page describing FireWatch and its main actions.
function WelcomePage() {
  const { user } = useAuth()
  const { t } = useI18n()
  return <div className="welcome-page"><section className="welcome-hero"><div className="eyebrow"><span className="pulse-dot"/> {t('welcome.eyebrow')}</div><h1>{t('welcome.h1a')}<br/><em>{t('welcome.h1b')}</em></h1><p>{t('welcome.lead')}</p><div className="hero-actions">{user ? <><Link className="button" to="/home">{t('welcome.openFeed')}</Link><Link className="button button-outline" to="/report/submit">{t('welcome.reportBtn')}</Link></> : <><Link className="button" to="/auth?mode=register">{t('welcome.createBtn')}</Link><Link className="button button-outline" to="/auth">{t('welcome.login')}</Link><Link className="text-link" to="/home">{t('welcome.explore')}</Link></>}</div></section><section className="welcome-features"><article><MapPin/><h3>{t('welcome.f1t')}</h3><p>{t('welcome.f1p')}</p></article><article><Bell/><h3>{t('welcome.f2t')}</h3><p>{t('welcome.f2p')}</p></article><article><ShieldCheck/><h3>{t('welcome.f3t')}</h3><p>{t('welcome.f3p')}</p></article></section><div className="welcome-safety"><b>{t('welcome.safetyB')}</b><span>{t('welcome.safetyT')}</span><Link to="/help">{t('welcome.safetyLink')}</Link></div></div>
}

// Registration and login form that stores the returned authentication token.
function AuthPage() {
  const { user, login, register } = useAuth()
  const { t } = useI18n()
  const [mode, setMode] = useState(new URLSearchParams(location.search).get('mode') === 'register' ? 'register' : 'login')
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  useEffect(() => { if (user) navigate('/home', { replace: true }) }, [user, navigate])
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try {
      if (mode === 'register') await register(form)
      else await login(form.username, form.password)
      navigate('/home')
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <div className="auth-layout"><div className="auth-art"><div className="eyebrow">{t('auth.artEyebrow')}</div><h1>{t('auth.artH1')}</h1><p>{t('auth.artP')}</p><div className="auth-art-icon"><Flame size={80}/></div></div><form className="panel auth-panel" onSubmit={submit}><div className="eyebrow">{t('auth.eyebrow')}</div><h2>{mode === 'login' ? t('auth.welcomeBack') : t('auth.createTitle')}</h2><p className="muted">{mode === 'login' ? t('auth.loginSub') : t('auth.registerSub')}</p>{error && <div className="notice error">{error}</div>}<label>{t('auth.username')}<input required autoComplete="username" dir="auto" value={form.username} onChange={e => setForm({...form, username:e.target.value})}/></label>{mode === 'register' && <label>{t('auth.email')}<input required type="email" dir="ltr" value={form.email} onChange={e => setForm({...form, email:e.target.value})}/></label>}<label>{t('auth.password')}<input required minLength="8" type="password" dir="ltr" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={e => setForm({...form, password:e.target.value})}/></label><button className="button full-width" disabled={busy}>{busy ? t('auth.wait') : mode === 'login' ? t('acct.login') : t('acct.create')}</button><p className="switch-auth">{mode === 'login' ? t('auth.newHere') : t('auth.already')} <button type="button" onClick={() => {setMode(mode === 'login' ? 'register' : 'login'); setError('')}}>{mode === 'login' ? t('acct.create') : t('acct.login')}</button></p><p className="small muted">{t('auth.authorityNote')}</p></form></div>
}

// Report submission form for incident details, location, affected area, and media.
function SubmitReportPage() {
  const { user } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const routeLocation = useLocation()
  const [reportArea, setReportArea] = useState(routeLocation.state?.reportArea || null)
  const [form, setForm] = useState(routeLocation.state?.reportDraft || { title:'', description:'', category:'forest_fire', location_text:'', latitude:'', longitude:'' })
  const [mediaFiles, setMediaFiles] = useState(routeLocation.state?.mediaFiles || [])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (routeLocation.state?.reportArea) setReportArea(routeLocation.state.reportArea); if (routeLocation.state?.reportDraft) setForm(routeLocation.state.reportDraft); if (routeLocation.state?.mediaFiles) setMediaFiles(routeLocation.state.mediaFiles) }, [routeLocation.key])
  function update(k, v) { setForm(prev => ({...prev, [k]:v})) }
  function locate() {
    if (!navigator.geolocation) { setError(t('submit.errGeoSupport')); return }
    navigator.geolocation.getCurrentPosition(pos => {
      update('latitude', String(pos.coords.latitude)); update('longitude', String(pos.coords.longitude))
    }, () => setError(t('submit.errGeoDenied')))
  }
  async function submit(e) {
    e.preventDefault(); setError('')
    if (!user) { setError(t('submit.errLogin')); return }
    setBusy(true)
    try {
      const data = new FormData()
      Object.entries(form).forEach(([k,v]) => { if (v !== '') data.append(k, v) })
      if (reportArea) data.append('report_area', JSON.stringify(reportArea))
      if(mediaFiles.length>6) throw new Error(t('submit.errMax6'));
      if(mediaFiles.some(file=>file.size>100*1024*1024)) throw new Error(t('submit.errSize'));
      mediaFiles.forEach(file => data.append('media_files', file))
      const report = await api('/reports/', { method:'POST', body:data })
      navigate(`/reports/${report.id}`)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <div className="page-wrap narrow"><div className="page-title"><div className="eyebrow">{t('submit.eyebrow')}</div><h1>{t('submit.title')}</h1><p>{t('submit.lead')}</p></div><form className="panel form-panel" onSubmit={submit}>{error && <div className="notice error">{error}</div>}<label>{t('submit.reportTitle')}<input required maxLength="180" dir="auto" placeholder={t('submit.titlePh')} value={form.title} onChange={e=>update('title',e.target.value)}/></label><label>{t('submit.description')}<textarea required rows="5" dir="auto" placeholder={t('submit.descPh')} value={form.description} onChange={e=>update('description',e.target.value)}/></label><div className="form-row"><label>{t('submit.category')}<select value={form.category} onChange={e=>update('category',e.target.value)}><CategoryOptions/></select></label><label>{t('submit.locDesc')}<input dir="auto" placeholder={t('submit.locPh')} value={form.location_text} onChange={e=>update('location_text',e.target.value)}/></label></div><div className="location-box"><div><b><MapPin size={17}/> {t('submit.geo')}</b><p className="muted">{t('submit.geoHelp')}</p></div><button type="button" className="button button-outline button-small" onClick={locate}>{t('submit.useLoc')}</button><div className="form-row"><label>{t('submit.lat')}<input type="number" step="any" dir="ltr" value={form.latitude} onChange={e=>update('latitude',e.target.value)} placeholder="36.7…"/></label><label>{t('submit.lng')}<input type="number" step="any" dir="ltr" value={form.longitude} onChange={e=>update('longitude',e.target.value)} placeholder="3.9…"/></label></div></div><div className="location-box report-area-picker"><div><b><MapPin size={17}/> {t('submit.area')}</b><p className="muted">{t('submit.areaHelp')}</p>{reportArea ? <p className="small">{t('submit.areaPoints', { name: reportArea.name || t('submit.areaSelected'), n: (reportArea.coordinates || []).length })}</p> : <p className="small muted">{t('submit.areaNone')}</p>}</div><div className="form-row"><Link className="button button-outline button-small" to="/map?pickReportArea=1" state={{ returnTo: '/report/submit', reportDraft: form, mediaFiles, reportArea }}>{t('submit.areaSelect')}</Link>{reportArea && <button type="button" className="button button-outline button-small" onClick={()=>setReportArea(null)}>{t('submit.areaClear')}</button>}</div></div><label>{t('submit.files')} <span className="muted">{t('submit.filesOpt')}</span><input type="file" multiple accept="image/*,video/mp4,video/webm,video/quicktime,video/ogg" onChange={e=>setMediaFiles(Array.from(e.target.files || []))}/><small className="muted">{t('submit.filesHelp')}</small></label><MediaPreview files={mediaFiles} onRemove={i=>setMediaFiles(files=>files.filter((_,n)=>n!==i))}/><div className="notice info"><Info size={16}/> {t('submit.notice')}</div><button className="button full-width" disabled={busy}>{busy ? t('submit.sending') : t('submit.publish')}</button>{!user && <p className="small muted">{t('submit.needLogin')}</p>}</form></div>
}

// Detailed incident view with report information and discussion comments.
function ReportDetailPage() {
  const { user } = useAuth()
  const { t, label, fmtDateTime } = useI18n()
  const navigate = useNavigate()
  const [report, setReport] = useState(null)
  const [comments, setComments] = useState([])
  const [comment, setComment] = useState('')
  const [voteCounts, setVoteCounts] = useState({up:0, down:0})
  const [myVote, setMyVote] = useState(0)
  const [error, setError] = useState('')
  const id = window.location.pathname.split('/').filter(Boolean).pop()
  async function load() {
    try { const [details,discussion] = await Promise.all([api(`/reports/${id}/`),api(`/reports/${id}/comments/`)]); setReport(details); setVoteCounts({up:details.upvotes||0,down:details.downvotes||0}); setComments(asArray(discussion, 'Comments endpoint')) } catch(e) { setError(e.message) }
  }
  useEffect(() => { load() }, [id, user?.id])
  async function deleteReport() {
    if (!window.confirm(t('detail.confirmDelete'))) return
    try { await api(`/reports/${id}/`, {method:'DELETE'}); navigate('/history') } catch(e) { setError(e.message) }
  }
  async function addComment(e) {
    e.preventDefault()
    try { await api(`/reports/${id}/comments/`, {method:'POST', body:JSON.stringify({body:comment})}); setComment(''); setComments(asArray(await api(`/reports/${id}/comments/`), 'Comments endpoint')) } catch(e) { setError(e.message) }
  }
  async function voteReport(value) { if(!user){navigate('/auth');return} try { const result=await api(`/reports/${id}/vote/`,{method:'POST',body:JSON.stringify({value})}); setVoteCounts({up:result.upvotes,down:result.downvotes}); setMyVote(result.user_vote) } catch(e) { setError(e.message) } }
  if (error && !report) return <div className="page-wrap"><div className="notice error">{error}</div></div>
  if (!report) return <div className="empty-state">{t('detail.loading')}</div>
  const authorName = report.author_name || report.author_username || t('card.member')
  return <div className="page-wrap detail-layout"><div className="detail-main"><Link to="/home" className="back-link">{t('detail.back')}</Link><div className="detail-image">{report.media?.[0]?.url ? (report.media[0].media_type === 'video' ? <video src={report.media[0].url} controls playsInline preload="metadata" aria-label={t('detail.video')}/> : <img src={report.media[0].url} alt={t('detail.image')}/>) : <div className="image-placeholder"><Flame size={42}/><span>{t('card.placeholder')}</span></div>}</div>{report.media?.length > 1 && <div className="media-gallery">{report.media.slice(1).map(item => item.media_type === 'video' ? <video key={item.id} src={item.url} controls playsInline preload="metadata" aria-label={t('detail.video')}/> : <img key={item.id} src={item.url} alt={t('detail.image')}/>)}</div>}<div className="card-meta"><span className={`status status-${report.status}`}>{label('status', report.status)}</span>{report.is_official && <span className="official"><ShieldCheck size={14}/> {t('detail.officialInfo')}</span>}{(report.has_authority_note || comments.some(c=>c.is_authority_note)) && <span className="noted"><StickyNote size={14}/> {t('card.noted')}</span>}</div><h1 dir="auto">{report.title}</h1><div className="detail-votes"><span>{t('detail.useful')}</span><button type="button" className={myVote===1?'vote-selected':''} onClick={()=>voteReport(1)}>👍 {t('detail.like')} <b>{voteCounts.up}</b></button><button type="button" className={myVote===-1?'vote-selected':''} onClick={()=>voteReport(-1)}>👎 {t('detail.dislike')} <b>{voteCounts.down}</b></button></div>{user && (user.id === report.author || user.is_authority) && <div className="detail-facts">{user.id === report.author && <Link className="button button-outline button-small" to={`/reports/${report.id}/edit`}>{t('detail.edit')}</Link>}<button className="button button-outline button-small" onClick={deleteReport}>{t('detail.delete')}</button></div>}<p className="detail-description" dir="auto">{report.description}</p><div className="post-author detail-author">{report.author_photo ? <img src={report.author_photo} alt=""/> : <span className="avatar">{(report.author_name || report.author_username || '?').slice(0,1).toUpperCase()}</span>}<span><b>{authorName} {report.author_is_admin&&<span className="verified-badge" title={t('card.admin')}>✓</span>}{report.author_is_authority&&<span className="verified-badge authority-badge" title={t('card.authority')}>✓</span>}</b><small dir="ltr">@{report.author_username || t('card.unknown')}</small></span></div><div className="detail-facts"><span><MapPin size={16}/>{report.location_text || t('detail.noLoc')}</span><span>{fmtDateTime(report.created_at)}</span></div><section className="panel comments-panel"><h2>{t('detail.discussion')}</h2>{!user && <p className="muted">{t('detail.loginToJoin')}</p>}{[...comments.filter(c=>c.is_authority_note), ...comments.filter(c=>!c.is_authority_note)].map(c=><div className={`comment${c.is_authority_note?' comment-note':''}`} key={c.id}><div className="post-author">{c.author_photo ? <img src={c.author_photo} alt=""/> : <span className="avatar">{(c.author_name || c.author_username || '?').slice(0,1).toUpperCase()}</span>}<span><b>{c.author_name || c.author_username}</b><small dir="ltr">@{c.author_username || t('card.unknown')}</small></span></div>{c.is_authority_note && <span className="official"> · {t('detail.authNote')}</span>}<small>{fmtDateTime(c.created_at)}</small><p dir="auto">{c.body}</p></div>)}{user && <form onSubmit={addComment}><label>{t('detail.addComment')}<textarea required rows="3" dir="auto" value={comment} onChange={e=>setComment(e.target.value)} placeholder={t('detail.commentPh')}/></label><button className="button button-small">{t('detail.post')}</button></form>}</section></div><aside className="detail-sidebar panel"><div className="eyebrow">{t('detail.sideEyebrow')}</div><h3>{t('detail.sideTitle')}</h3><div className="side-fact"><span>{t('detail.category')}</span><b>{label('cat', report.category)}</b></div>{report.report_area?.coordinates?.length >= 3 && <div className="side-fact"><span>{t('detail.areaReported')}</span><b>{t('detail.boundary', { n: report.report_area.coordinates.length })}</b></div>}<div className="side-fact"><span>{t('detail.status')}</span><b>{label('status', report.status)}</b></div><div className="side-fact"><span>{t('detail.verification')}</span><b>{report.is_official ? t('detail.official') : t('detail.community')}</b></div><div className="side-fact"><span>{t('detail.severity')}</span><b>{label('sev', report.severity || 'moderate')}</b></div>{report.estimated_area_hectares != null && <div className="side-fact"><span>{t('detail.estArea')}</span><b>{t('detail.hectares', { n: report.estimated_area_hectares })}</b></div>}{report.spread_direction && <div className="side-fact"><span>{t('detail.spread')}</span><b>{report.spread_direction}</b></div>}{report.containment_progress != null && <div className="side-fact"><span>{t('detail.containment')}</span><b dir="ltr">{report.containment_progress}%</b></div>}{report.incident_reference && <div className="side-fact"><span>{t('detail.reference')}</span><b>{report.incident_reference}</b></div>}{report.authority_update && <div className="side-fact"><span>{t('detail.authUpdate')}</span><b>{report.authority_update}</b></div>}{report.tags?.length > 0 && <div className="side-fact"><span>{t('detail.tags')}</span><b>{report.tags.join(' · ')}</b></div>}{report.latitude != null && <><div className="side-fact"><span>{t('submit.lat')}</span><b dir="ltr">{report.latitude}</b></div><div className="side-fact"><span>{t('submit.lng')}</span><b dir="ltr">{report.longitude}</b></div><Link className="button button-outline full-width" to="/map">{t('detail.viewMap')} <MapPin size={15}/></Link></>}</aside></div>
}

// Lists reports submitted by the signed-in user.
function HistoryPage() {
  const { user } = useAuth()
  const { t } = useI18n()
  const [reports, setReports] = useState([])
  const [error, setError] = useState('')
  useEffect(() => { if (user) api('/reports/history/').then(data=>setReports(asArray(data, 'Report history endpoint'))).catch(e=>setError(e.message)) }, [user])
  if (!user) return <div className="empty-state"><UserRound size={30}/><h3>{t('history.needLogin')}</h3><Link className="button" to="/auth">{t('acct.login')}</Link></div>
  return <div className="page-wrap"><div className="page-title"><div className="eyebrow">{t('history.eyebrow')}</div><h1>{t('history.title')}</h1><p>{t('history.lead')}</p></div>{error && <div className="notice error">{error}</div>}{reports.length ? <div className="report-grid">{reports.map(r=><ReportCard key={r.id} report={r}/>)}</div> : <div className="empty-state">{t('history.empty')}</div>}</div>
}

// Displays in-app notifications and lets users manage read state.
function NotificationsPage() {
  const { user } = useAuth()
  const { t, fmtDateTime } = useI18n()
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  async function load() { try { setItems(asArray(await api('/notifications/'), 'Notifications endpoint')); setError('') } catch(e) { setError(e.message) } }
  useEffect(() => {
    if (!user) return
    load()
    const timer = window.setInterval(load, 20000)
    return () => window.clearInterval(timer)
  }, [user])
  async function markRead(item) {
    try { await api(`/notifications/${item.id}/`, {method:'PATCH', body:JSON.stringify({is_read:true})}); load() } catch(e) { setError(e.message) }
  }
  if (!user) return <div className="empty-state"><Bell size={30}/><h3>{t('notif.needLogin')}</h3><Link className="button" to="/auth">{t('acct.login')}</Link></div>
  const visible = items.filter(n => filter === 'all' || (filter === 'nearby' ? n.notification_type === 'nearby_fire' : filter === 'official' ? ['official_update','incident_update','authority_update'].includes(n.notification_type) : n.notification_type !== 'nearby_fire' && !['official_update','incident_update','authority_update'].includes(n.notification_type)))
  const tabs = [['all',t('notif.tabAll')],['nearby',t('notif.tabNearby')],['official',t('notif.tabOfficial')],['reports',t('notif.tabReports')]]
  return <div className="page-wrap narrow"><div className="page-title"><div className="eyebrow">{t('notif.eyebrow')}</div><h1>{t('notif.title')}</h1><p>{t('notif.lead')}</p><Link className="text-link" to="/profile/settings?tab=notifications">{t('notif.manage')}</Link></div>{error && <div className="notice error">{error}</div>}<div className="settings-tabs notification-tabs">{tabs.map(([key,label])=><button type="button" key={key} className={filter===key?'settings-tab active':'settings-tab'} onClick={()=>setFilter(key)}>{label}{key==='nearby' && <span className="tab-count">{items.filter(n=>n.notification_type==='nearby_fire'&&!n.is_read).length}</span>}</button>)}</div><div className="notification-list">{visible.map(n=><div className={n.is_read ? 'notification read' : 'notification'} key={n.id}><span className="notification-icon">{n.notification_type==='nearby_fire' ? <MapPin size={18}/> : <Bell size={18}/>}</span><div><p dir="auto">{n.message}</p><small>{fmtDateTime(n.created_at)}</small>{n.report && <div><Link to={`/reports/${n.report}`}>{t('notif.viewReport')}</Link></div>}</div>{!n.is_read && <button className="text-button" onClick={()=>markRead(n)}>{t('notif.markRead')}</button>}</div>)}{!visible.length && <div className="empty-state">{filter==='nearby'?t('notif.emptyNearby'):t('notif.emptyOther')}</div>}</div></div>
}

// Authority workspace for monitoring incidents and publishing official updates.
function AuthorityPage() {
  const { user } = useAuth()
  const { t, label, fmtDateTime } = useI18n()
  const { id: selectedReportId } = useParams()
  const [stats, setStats] = useState(null)
  const [reports, setReports] = useState([])
  const [drafts, setDrafts] = useState({})
  const [noteDrafts, setNoteDrafts] = useState({})
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [verificationFilter, setVerificationFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('')
  async function load() {
    try {
      const [reportPayload, dashboardStats] = await Promise.all([
        api('/authority/reports/'),
        api('/authority/dashboard/')
      ])
      const r = asArray(reportPayload, 'Authority reports endpoint')
      setStats(dashboardStats); setReports(selectedReportId ? r.filter(item => String(item.id) === String(selectedReportId)) : r)
      setDrafts(Object.fromEntries(r.map(item => [item.id, {
        status:item.status, is_official:item.is_official
      }])))
    } catch(e) { setError(e.message) }
  }
  useEffect(() => { if(user?.is_authority || ['officer','admin'].includes(user?.role) || user?.is_admin) load() }, [user, selectedReportId])
  function change(id, field, value) { setDrafts(old => ({...old, [id]: {...old[id], [field]:value}})) }
  async function save(report) {
    const d = drafts[report.id]
    try {
      setError(''); setMessage('')
      const payload = {status:d.status, is_official:!!d.is_official}
      await api(`/authority/reports/${report.id}/`, {method:'PATCH', body:JSON.stringify(payload)})
      setMessage(t('dash.saved', { title: report.title })); await load()
    } catch(e) { setError(e.message) }
  }
  function changeNote(id, value) { setNoteDrafts(old => ({...old, [id]: value})) }
  async function removeReport(report) {
    if (!window.confirm(t('dash.confirmDelete', { title: report.title }))) return
    try { await api(`/reports/${report.id}/`, {method:'DELETE'}); setMessage(t('dash.deleted')); await load() } catch(e) { setError(e.message) }
  }
  async function addNote(report) {
    const body = (noteDrafts[report.id] || '').trim()
    if (!body) return
    try {
      setError(''); setMessage('')
      await api(`/authority/reports/${report.id}/notes/`, {method:'POST', body:JSON.stringify({body})})
      setNoteDrafts(old => ({...old, [report.id]: ''}))
      setMessage(t('dash.noteAdded', { title: report.title })); await load()
    } catch(e) { setError(e.message) }
  }
  const filteredReports = reports.filter(r => { const q=searchTerm.trim().toLowerCase(); return (!q || `${r.title} ${r.description} ${r.location_text||''}`.toLowerCase().includes(q)) && (statusFilter==='all'||r.status===statusFilter) && (verificationFilter==='all'||(verificationFilter==='official'?!!r.is_official:!r.is_official)) && (categoryFilter==='all'||r.category===categoryFilter) && (!dateFilter||String(r.created_at||'').slice(0,10)===dateFilter) })
  if (!user) return <div className="empty-state"><ShieldCheck size={30}/><h3>{t('auth.accessTitle')}</h3><Link className="button" to="/auth">{t('acct.login')}</Link></div>
  if (!(user.is_authority || user.is_admin || ['officer','admin'].includes(user.role))) return <div className="empty-state"><ShieldCheck size={30}/><h3>{t('auth.adminTitle')}</h3><p>{t('auth.adminText')}</p></div>
  return <div className="page-wrap"><div className="page-title"><div className="eyebrow">{t('dash.eyebrow')}</div><h1>{selectedReportId ? t('dash.manage', { id: selectedReportId }) : t('dash.title')}</h1><p>{t('dash.lead')}</p></div>{error && <div className="notice error">{error}</div>}{message && <div className="notice info">{message}</div>}<div className="stats-grid">
  <div className="stat-card"><span>{t('dash.total')}</span><b>{stats?.total_reports ?? reports.length}</b></div>
  <div className="stat-card"><span>{t('dash.officialReports')}</span><b>{stats?.official_reports ?? 0}</b></div>
  <div className="stat-card"><span>{t('dash.underReview')}</span><b>{stats?.under_review ?? 0}</b></div>
  <div className="stat-card"><span>{t('dash.resolved')}</span><b>{stats?.resolved ?? 0}</b></div>
</div><div className="section-heading"><div><h2>{t('dash.reports')}</h2><p>{t('dash.reportsSub')}</p></div></div>{!selectedReportId && <div className="authority-filters panel"><label>{t('dash.search')}<input dir="auto" value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} placeholder={t('dash.searchPh')}/></label><label>{t('dash.date')}<input type="date" value={dateFilter} onChange={e=>setDateFilter(e.target.value)}/></label><label>{t('submit.category')}<select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">{t('dash.allCats')}</option><CategoryOptions/></select></label><label>{t('dash.verification')}<select value={verificationFilter} onChange={e=>setVerificationFilter(e.target.value)}><option value="all">{t('dash.allReports')}</option><option value="official">{t('dash.onlyOfficial')}</option><option value="unverified">{t('dash.notOfficial')}</option></select></label><label>{t('dash.incidentStatus')}<select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">{t('dash.allStatuses')}</option><StatusOptions/></select></label><button className="button button-outline button-small" onClick={()=>{setSearchTerm('');setDateFilter('');setCategoryFilter('all');setVerificationFilter('all');setStatusFilter('all')}}>{t('dash.clear')}</button></div>}<div className="authority-list">{filteredReports.map(r=>{const d=drafts[r.id] || {}; const noteValue=noteDrafts[r.id] || ''; return <div className="authority-row authority-row-expanded" key={r.id}><div className="authority-report"><b dir="auto">{r.title}</b><span>{r.location_text || t('detail.noLoc')} · {label('status', r.status)}</span><small>{t('dash.submitted', { date: fmtDateTime(r.created_at), author: r.author_username || t('dash.anonymous') })}</small><div><Link to={`/reports/${r.id}`} className="text-link">{t('dash.publicView')}</Link></div></div><div className="authority-edit-grid"><label className="compact-label">{t('dash.incidentStatus')}<select value={d.status || r.status} onChange={e=>change(r.id,'status',e.target.value)}><StatusOptions/></select></label><label className="official-toggle"><input type="checkbox" checked={!!d.is_official} onChange={e=>change(r.id,'is_official',e.target.checked)}/> {t('dash.officialToggle')}</label><button className="button button-small authority-wide" onClick={()=>save(r)}>{t('dash.save')}</button><label className="compact-label authority-wide">{t('dash.noteLabel')}<textarea rows="3" dir="auto" value={noteValue} onChange={e=>changeNote(r.id,e.target.value)} placeholder={t('dash.notePh')}/></label><button className="button button-small authority-wide" disabled={!noteValue.trim()} onClick={()=>addNote(r)}>{t('dash.addNote')}</button><button className="button button-outline button-small authority-wide" onClick={()=>removeReport(r)}>{t('detail.delete')}</button></div></div>})}{!filteredReports.length && <div className="empty-state">{reports.length ? t('dash.noMatch') : t('dash.noneYet')}</div>}</div></div>
}

// Allows the report owner or an authorized officer to edit report details.
function EditReportPage() {
  const { user } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const id = window.location.pathname.split('/').filter(Boolean)[1]
  const [form, setForm] = useState({title:'', description:'', category:'forest_fire', location_text:'', latitude:'', longitude:''})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [mediaFiles, setMediaFiles] = useState([])
  useEffect(() => { if (user) api(`/reports/${id}/`).then(r => setForm({title:r.title,description:r.description,category:r.category,location_text:r.location_text || '',latitude:r.latitude ?? '',longitude:r.longitude ?? ''})).catch(e=>setError(e.message)) }, [id,user])
  function update(k,v){ setForm(old=>({...old,[k]:v})) }
  async function submit(e){ e.preventDefault(); setBusy(true); setError(''); try { const data=new FormData(); Object.entries({...form,latitude:form.latitude===''?'':Number(form.latitude),longitude:form.longitude===''?'':Number(form.longitude)}).forEach(([k,v])=>{if(v!== '') data.append(k,v)}); if(mediaFiles.length>6) throw new Error(t('submit.errMax6')); if(mediaFiles.some(file=>file.size>100*1024*1024)) throw new Error(t('submit.errSize')); mediaFiles.forEach(file=>data.append('media_files',file)); await api(`/reports/${id}/`,{method:'PATCH',body:data}); navigate(`/reports/${id}`) } catch(e){setError(e.message)} finally{setBusy(false)} }
  if (!user) return <div className="empty-state"><h3>{t('edit.needLogin')}</h3><Link className="button" to="/auth">{t('acct.login')}</Link></div>
  return <div className="page-wrap narrow"><div className="page-title"><div className="eyebrow">{t('edit.eyebrow')}</div><h1>{t('edit.title')}</h1><p>{t('edit.lead')}</p></div><form className="panel form-panel" onSubmit={submit}>{error&&<div className="notice error">{error}</div>}<label>{t('edit.fieldTitle')}<input required dir="auto" value={form.title} onChange={e=>update('title',e.target.value)}/></label><label>{t('submit.description')}<textarea required rows="5" dir="auto" value={form.description} onChange={e=>update('description',e.target.value)}/></label><div className="form-row"><label>{t('submit.category')}<select value={form.category} onChange={e=>update('category',e.target.value)}><CategoryOptions/></select></label><label>{t('submit.locDesc')}<input dir="auto" value={form.location_text} onChange={e=>update('location_text',e.target.value)}/></label></div><div className="form-row"><label>{t('submit.lat')}<input type="number" step="any" dir="ltr" value={form.latitude} onChange={e=>update('latitude',e.target.value)}/></label><label>{t('submit.lng')}<input type="number" step="any" dir="ltr" value={form.longitude} onChange={e=>update('longitude',e.target.value)}/></label></div><label>{t('edit.addFiles')} <span className="muted">{t('edit.addFilesOpt')}</span><input type="file" multiple accept="image/*,video/mp4,video/webm,video/quicktime,video/ogg" onChange={e=>setMediaFiles(Array.from(e.target.files || []))}/><small className="muted">{t('edit.filesHelp')}</small></label><MediaPreview files={mediaFiles} onRemove={i=>setMediaFiles(files=>files.filter((_,n)=>n!==i))}/><button className="button" disabled={busy}>{busy?t('edit.saving'):t('edit.save')}</button></form></div>
}

// Shows reports matching the user configured nearby-alert areas.
function NearbyPage() {
  const { user } = useAuth()
  const { t } = useI18n()
  const [reports,setReports] = useState([])
  const [error,setError] = useState('')
  useEffect(()=>{if(user) api('/reports/nearby/').then(data=>setReports(asArray(data, 'Nearby reports endpoint'))).catch(e=>setError(e.message))},[user])
  if(!user) return <div className="empty-state"><MapPin size={30}/><h3>{t('nearby.needLogin')}</h3><p>{t('nearby.needLoginText')}</p><Link className="button" to="/auth">{t('acct.login')}</Link></div>
  return <div className="page-wrap"><div className="page-title"><div className="eyebrow">{t('nearby.eyebrow')}</div><h1>{t('nearby.title')}</h1><p>{t('nearby.lead')}</p><Link to="/profile/settings" className="button button-outline">{t('nearby.configure')}</Link></div>{error&&<div className="notice error">{error}</div>}{reports.length?<div className="report-grid">{reports.map(r=><ReportCard key={r.id} report={r}/>)}</div>:<div className="empty-state"><MapPin size={30}/><h3>{t('nearby.none')}</h3><p>{t('nearby.noneText')}</p><Link className="button" to="/map">{t('nearby.choose')}</Link></div>}</div>
}

// Explains safe reporting practices and how to use FireWatch.
function HelpPage() {
  const { t } = useI18n()
  return <div className="page-wrap narrow"><div className="page-title"><div className="eyebrow">{t('help.eyebrow')}</div><h1>{t('help.title')}</h1><p>{t('help.lead')}</p></div><div className="panel help-panel"><h2>{t('help.h1')}</h2><ul><li>{t('help.l1')}</li><li>{t('help.l2')}</li><li>{t('help.l3')}</li><li>{t('help.l4')}</li><li>{t('help.l5')}</li></ul><h2>{t('help.h2')}</h2><p>{t('help.p2')}</p></div></div>
}

// Account profile, security, location, and notification preference settings.
function ProfilePage() {
  const { user } = useAuth()
  const { t } = useI18n()
  const routeLocation = useLocation()
  const [tab, setTab] = useState(new URLSearchParams(window.location.search).get('tab') || 'profile')
  const [form,setForm] = useState({email:'',first_name:'',last_name:'',notify_nearby_fires:true,notify_authority_updates:true,notify_report_updates:true,preferred_latitude:'',preferred_longitude:'',alert_radius_km:10,alert_areas:[]})
  const [message,setMessage] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [photoBusy,setPhotoBusy] = useState(false)
  const [currentPassword,setCurrentPassword] = useState('')
  const [newPassword,setNewPassword] = useState('')
  const [confirmPassword,setConfirmPassword] = useState('')
  useEffect(()=>{if(user) api('/auth/settings/').then(d=>{const params=new URLSearchParams(window.location.search);setForm({...d,alert_areas:d.alert_areas||[],preferred_latitude:params.has('lat')?Number(params.get('lat')):(d.preferred_latitude ?? ''),preferred_longitude:params.has('lng')?Number(params.get('lng')):(d.preferred_longitude ?? '')});if(routeLocation.state?.newArea)setForm(old=>({...old,alert_areas:[...(old.alert_areas||[]),routeLocation.state.newArea]}));if(routeLocation.state?.newAreas?.length)setForm(old=>({...old,alert_areas:[...(old.alert_areas||[]),...routeLocation.state.newAreas]}));if(params.has('lat')||params.get('tab')||routeLocation.state?.newArea||routeLocation.state?.newAreas?.length)setTab(params.get('tab') || 'alert')}).catch(e=>setError(e.message))},[user,routeLocation.key])
  function update(k,v){setForm(old=>({...old,[k]:v}))}
  async function uploadProfilePhoto(file){if(!file)return; if(!file.type.startsWith('image/')){setError(t('prof.errImage'));return} if(file.size>10*1024*1024){setError(t('prof.errImageSize'));return} setPhotoBusy(true);setError('');try{const data=new FormData();data.append('file',file);const result=await api('/auth/profile-photo/',{method:'POST',body:data});setForm(old=>({...old,profile_photo_url:result.profile_photo_url}));setMessage(t('prof.photoOk'))}catch(e){setError(e.message)}finally{setPhotoBusy(false)}}
  function locate(){if(!navigator.geolocation){setError(t('submit.errGeoSupport'));return}navigator.geolocation.getCurrentPosition(pos=>setForm(old=>({...old,preferred_latitude:pos.coords.latitude,preferred_longitude:pos.coords.longitude})),()=>setError(t('prof.errGeoDenied')))}
  async function submit(e){e.preventDefault();setBusy(true);setError('');setMessage('');try{if(currentPassword||newPassword||confirmPassword){if(!currentPassword||!newPassword||!confirmPassword)throw new Error(t('prof.errPwAll'));if(newPassword!==confirmPassword)throw new Error(t('prof.errPwMatch'));if(newPassword.length<8)throw new Error(t('prof.errPwLen'))}const result=await api('/auth/settings/',{method:'PATCH',body:JSON.stringify({...form,preferred_latitude:form.preferred_latitude===''?null:Number(form.preferred_latitude),preferred_longitude:form.preferred_longitude===''?null:Number(form.preferred_longitude),alert_radius_km:Number(form.alert_radius_km),alert_areas:form.alert_areas||[]})});setSession(localStorage.getItem('firewatch_token'),result);if(currentPassword||newPassword||confirmPassword){await api('/auth/password/',{method:'POST',body:JSON.stringify({current_password:currentPassword,new_password:newPassword})});setCurrentPassword('');setNewPassword('');setConfirmPassword('')}setMessage(t('prof.saved'))}catch(e){setError(e.message)}finally{setBusy(false)}}
  if(!user)return <div className="empty-state"><p>{t('prof.needLogin')}</p><Link className="button" to="/auth">{t('acct.login')}</Link></div>
  const tabs=[['profile',t('prof.tabProfile')],['notifications',t('prof.tabNotif')],['alert',t('prof.tabAlert')]]
  const roleLabel = user.is_admin || user.role==='admin' ? t('role.admin') : user.role === 'officer' ? t('role.officer') : t('role.user')
  const saveLabel = tab==='profile' ? t('prof.saveProfile') : tab==='notifications' ? t('prof.saveNotif') : t('prof.saveAlert')
  return <div className="page-wrap narrow"><div className="page-title"><div className="eyebrow">{t('prof.eyebrow')}</div><h1>{t('prof.title')}</h1><p>{t('prof.lead')}</p></div><div className="settings-tabs">{tabs.map(([key,label])=><button type="button" key={key} className={tab===key?'settings-tab active':'settings-tab'} onClick={()=>{setTab(key);setMessage('');setError('')}}>{label}</button>)}</div><form className="panel form-panel" onSubmit={submit}>{error&&<div className="notice error">{error}</div>}{message&&<div className="notice info">{message}</div>}
  {tab==='profile'&&<><div className="profile-card">{form.profile_photo_url ? <img className="profile-avatar-image" src={form.profile_photo_url} alt={t('prof.photoAlt')}/> : <div className="avatar">{user.username.slice(0,1).toUpperCase()}</div>}<h2>{user.username}</h2><p>{roleLabel}</p></div><div className="form-row"><label>{t('prof.firstName')}<input dir="auto" value={form.first_name||''} onChange={e=>update('first_name',e.target.value)}/></label><label>{t('prof.lastName')}<input dir="auto" value={form.last_name||''} onChange={e=>update('last_name',e.target.value)}/></label></div><label>{t('prof.email')}<input type="email" dir="ltr" value={form.email||''} onChange={e=>update('email',e.target.value)}/></label><label>{t('prof.photo')}<input type="file" accept="image/*" onChange={e=>uploadProfilePhoto(e.target.files?.[0])}/><small className="muted">{t('prof.photoHelp')} {photoBusy?t('prof.uploading'):''}</small></label><h2>{t('prof.changePw')}</h2><p className="muted small">{t('prof.pwHelp')}</p><label>{t('prof.curPw')}<input type="password" dir="ltr" autoComplete="current-password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></label><div className="form-row"><label>{t('prof.newPw')}<input type="password" dir="ltr" minLength="8" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label><label>{t('prof.confirmPw')}<input type="password" dir="ltr" minLength="8" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></label></div></>}
  {tab==='notifications'&&<><h2>{t('prof.notifTitle')}</h2><p className="muted small">{t('prof.notifHelp')}</p><label className="check-label"><input type="checkbox" checked={!!form.notify_nearby_fires} onChange={e=>update('notify_nearby_fires',e.target.checked)}/> {t('prof.nNearby')}</label><label className="check-label"><input type="checkbox" checked={!!form.notify_authority_updates} onChange={e=>update('notify_authority_updates',e.target.checked)}/> {t('prof.nAuth')}</label><label className="check-label"><input type="checkbox" checked={!!form.notify_report_updates} onChange={e=>update('notify_report_updates',e.target.checked)}/> {t('prof.nComments')}</label><p className="muted small">{t('prof.notifHelp2')}</p><Link className="button button-outline" to="/notifications">{t('prof.openNotif')}</Link></>}
  {tab==='alert'&&<><h2>{t('prof.areasTitle')}</h2><p className="muted small">{t('prof.areasHelp')}</p><div className="form-row"><button type="button" className="button button-outline" onClick={locate}>{t('prof.gps')}</button><Link to="/map?pickPoints=1" state={{defaultRadius:Number(form.alert_radius_km)||10}} className="button">{t('prof.pickMap')}</Link></div><div className="alert-area-list">{(form.alert_areas||[]).map((area,index)=><div className="alert-area-item" key={`${area.name}-${index}`}><div className="alert-area-name"><input dir="auto" aria-label={t('prof.areaNameAria', { n: index+1 })} value={area.name||''} placeholder={t('prof.areaNamePh', { n: index+1 })} onChange={e=>update('alert_areas',(form.alert_areas||[]).map((item,i)=>i===index?{...item,name:e.target.value}:item))}/><small dir="ltr">{area.latitude != null && area.longitude != null ? `${Number(area.latitude).toFixed(4)}, ${Number(area.longitude).toFixed(4)}` : t('prof.savedPoints', { n: (area.coordinates||[]).length })}</small>{area.latitude != null && <label className="compact-label">{t('prof.radius', { n: area.radius_km || form.alert_radius_km })}<input type="range" min="1" max="200" value={area.radius_km || form.alert_radius_km} onChange={e=>update('alert_areas',(form.alert_areas||[]).map((item,i)=>i===index?{...item,radius_km:Number(e.target.value)}:item))}/></label>}</div><button type="button" className="text-button" onClick={()=>update('alert_areas',(form.alert_areas||[]).filter((_,i)=>i!==index))}>{t('prof.remove')}</button></div>)}{!(form.alert_areas||[]).length&&<p className="muted small">{t('prof.noPoints')}</p>}</div><h3>{t('prof.defaultRadius')}</h3><p className="muted small">{t('prof.defaultRadiusHelp')}</p><div className="form-row"><label>{t('submit.lat')}<input type="number" step="any" dir="ltr" value={form.preferred_latitude ?? ''} onChange={e=>update('preferred_latitude',e.target.value)} placeholder="36.7…"/></label><label>{t('submit.lng')}<input type="number" step="any" dir="ltr" value={form.preferred_longitude ?? ''} onChange={e=>update('preferred_longitude',e.target.value)} placeholder="3.9…"/></label></div><label>{t('prof.alertRadius', { n: form.alert_radius_km })}<input type="range" min="1" max="200" value={form.alert_radius_km} onChange={e=>update('alert_radius_km',e.target.value)}/></label></>}
  <button className="button" disabled={busy}>{busy?t('prof.saving'):saveLabel}</button></form></div>
}


// Account monitoring and moderation view for authority officers and administrators.
function AdminDashboardPage(){
  const {user}=useAuth()
  const {t,label,fmtDate,fmtDateTime}=useI18n()
  const [users,setUsers]=useState([])
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [loading,setLoading]=useState(false)
  const [busyId,setBusyId]=useState(null)
  const [hours,setHours]=useState({})
  const [reasons,setReasons]=useState({})
  const [roles,setRoles]=useState({})
  const [search,setSearch]=useState('')
  const isAdmin=!!(user?.is_admin || user?.role==='admin')
  const isAuthority=!!(user?.is_authority || ['officer','admin'].includes(user?.role) || isAdmin)

  async function load(){
    setLoading(true)
    try {
      const rows=asArray(await api('/admin/users/'), 'Account dashboard endpoint')
      setUsers(rows)
      setError('')
    } catch(e) {
      setError(e.message || t('acc.errLoad'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(()=>{if(isAuthority) load()},[isAuthority])

  async function moderate(u,action,role){
    setBusyId(u.id)
    setError('')
    setNotice('')
    try {
      const payload=action==='role'
        ? {action,role,reason:reasons[u.id]||''}
        : {action,hours:Number(hours[u.id]||24),reason:reasons[u.id]||''}
      await api(`/admin/users/${u.id}/`, {method:'PATCH',body:JSON.stringify(payload)})
      setNotice(action==='suspend' ? t('acc.okSuspend',{name:u.username}) : action==='ban' ? t('acc.okBan',{name:u.username}) : action==='unsuspend' ? t('acc.okRestore',{name:u.username}) : t('acc.okRole',{name:u.username}))
      await load()
    } catch(e) {
      setError(e.message || t('acc.errAction'))
    } finally {
      setBusyId(null)
    }
  }

  const roleName=u=>u.role==='officer'?t('role.officer'):(u.is_admin||u.role==='admin')?t('role.admin'):t('role.user')
  const normalizedSearch=search.trim().toLowerCase()
  const filteredUsers=users.filter(u=>{
    if(!normalizedSearch) return true
    // Match on the raw role, the English label and the label in the current language.
    const englishRole=u.role==='officer'?'authority officer':(u.is_admin||u.role==='admin')?'administrator':'user'
    const searchable=[u.username,u.email,u.role,englishRole,roleName(u),u.id].filter(Boolean).join(' ').toLowerCase()
    return searchable.includes(normalizedSearch)
  })

  if(!isAuthority)
    return <div className="empty-state"><h2>{t('acc.required')}</h2></div>

  return <div className="page-wrap">
    <div className="page-title">
      <div className="eyebrow">{t('acc.eyebrow')}</div>
      <h1>{t('acc.title')}</h1>
      <p>{isAdmin ? t('acc.leadAdmin') : t('acc.leadOfficer')}</p>
    </div>
    {error&&<div className="notice error" role="alert">{error}</div>}
    {notice&&<div className="notice success" role="status">{notice}</div>}
    <div className="account-search-bar">
      <label className="account-search-field">
        <span>{t('acc.search')}</span>
        <input
          className="account-search-input"
          type="search"
          dir="auto"
          value={search}
          onChange={e=>setSearch(e.target.value)}
          placeholder={t('acc.searchPh')}
          aria-label={t('acc.searchAria')}
        />
      </label>
      <div className="account-search-summary" aria-live="polite">
        {loading ? t('acc.loading') : t('acc.showing',{n:filteredUsers.length,total:users.length})}
      </div>
      {search&&<button className="button button-outline button-small" type="button" onClick={()=>setSearch('')}>{t('acc.clearSearch')}</button>}
    </div>
    {loading&&<p className="muted">{t('acc.loading')}</p>}
    {!loading&&users.length===0&&!error&&<div className="empty-state">{t('acc.none')}</div>}
    {!loading&&users.length>0&&filteredUsers.length===0&&<div className="empty-state">{t('acc.noMatch',{q:search})}</div>}
    <div className="admin-user-list">
      {filteredUsers.map(u=>{
        const targetIsAdmin=!!(u.is_admin || u.role==='admin')
        const canModerateTarget=isAdmin || !targetIsAdmin
        const isSelf=Number(u.id)===Number(user.id)
        const isBusy=busyId===u.id
        const isSuspended=!!(u.suspended_until && new Date(u.suspended_until)>new Date())
        const isBanned=u.is_active===false
        return <article className="panel admin-user" key={u.id}>
          <div className="admin-user-heading">
            <div>
              <h2>{u.username} {targetIsAdmin&&<span className="verified-badge" title={t('acc.adminBadge')}>✓</span>}</h2>
              <p>{u.email||t('acc.noEmail')} · {roleName(u)}</p>
              <small>{t('acc.posts',{n:u.post_count||0})} · {t('acc.joined',{date:u.date_joined?fmtDate(u.date_joined):'—'})}</small>
              {u.post_history?.length>0&&<details className="post-history"><summary>{t('acc.history')}</summary><ul>{u.post_history.map(post=><li key={post.id}><Link to={`/reports/${post.id}`}>{post.title}</Link> · {label('status',post.status||'reported')} · {fmtDate(post.created_at)}</li>)}</ul></details>}
              {isSuspended&&<p className="moderation-status">{t('acc.suspendedUntil',{date:fmtDateTime(u.suspended_until)})}</p>}
              {isBanned&&<p className="moderation-status">{t('acc.banned')}</p>}
              {u.suspension_reason&&<p className="moderation-note-display"><strong>{t('acc.modNote')}</strong> {u.suspension_reason}</p>}
            </div>
          </div>

          {isAdmin&&<div className="moderation-role-controls">
            <label>{t('acc.role')}
              <select value={roles[u.id]||u.role||'user'} onChange={e=>setRoles({...roles,[u.id]:e.target.value})}>
                <option value="user">{t('role.user')}</option><option value="officer">{t('role.officer')}</option><option value="admin">{t('role.admin')}</option>
              </select>
            </label>
            <button className="button button-outline button-small" disabled={isBusy||isSelf||(roles[u.id]||u.role)===u.role} onClick={()=>moderate(u,'role',roles[u.id]||u.role)}>{t('acc.saveRole')}</button>
          </div>}

          {canModerateTarget ? <div className="moderation-controls">
            <label>{t('acc.hours')}
              <input type="number" dir="ltr" min="1" max="8760" value={hours[u.id]||24} onChange={e=>setHours({...hours,[u.id]:e.target.value})}/>
            </label>
            <label className="moderation-note-field">{t('acc.noteLabel')}
              <textarea rows="3" dir="auto" maxLength="2000" value={reasons[u.id]||''} onChange={e=>setReasons({...reasons,[u.id]:e.target.value})} placeholder={t('acc.notePh')}/>
              <small>{t('acc.noteHelp')}</small>
            </label>
            <div className="moderation-actions">
              <button className="button button-outline button-small" disabled={isBusy||isSelf||!(reasons[u.id]||'').trim()} onClick={()=>moderate(u,'suspend')}>{isBusy?t('acc.working'):t('acc.suspend')}</button>
              <button className="button button-danger button-small" disabled={isBusy||isSelf||!(reasons[u.id]||'').trim()||isBanned} onClick={()=>{if(window.confirm(t('acc.confirmBan',{name:u.username})))moderate(u,'ban')}}>{t('acc.ban')}</button>
              {(isSuspended||isBanned)&&<button className="button button-small" disabled={isBusy||isSelf} onClick={()=>moderate(u,'unsuspend')}>{t('acc.restore')}</button>}
              {isSelf&&<small className="muted">{t('acc.self')}</small>}
            </div>
          </div> : <p className="muted small">{t('acc.adminOnly')}</p>}
        </article>
      })}
    </div>
  </div>
}

// Fallback page for routes that do not exist.
function NotFound() { const { t } = useI18n(); return <div className="empty-state"><h2>{t('nf.title')}</h2><Link className="button" to="/welcome">{t('nf.back')}</Link></div> }

export default function App() {
  const [user, setUser] = useState(getUser)
  async function login(username, password) {
    const data = await api('/auth/login/', {method:'POST', body:JSON.stringify({username,password})})
    setSession(data.token, data.user); setUser(data.user)
  }
  async function register(form) {
    const data = await api('/auth/register/', {method:'POST', body:JSON.stringify(form)})
    setSession(data.token, data.user); setUser(data.user)
  }
  function logout() { clearSession(); setUser(null) }
  return <AuthContext.Provider value={{user,login,register,logout}}><Layout><Routes>
    <Route path="/" element={<WelcomePage/>}/><Route path="/welcome" element={<WelcomePage/>}/><Route path="/home" element={<HomePage/>}/><Route path="/auth" element={<AuthPage/>}/><Route path="/map" element={<MapPage/>}/>
    <Route path="/report/submit" element={<SubmitReportPage/>}/><Route path="/reports/:id" element={<ReportDetailPage/>}/><Route path="/reports/:id/edit" element={<EditReportPage/>}/><Route path="/reports/history" element={<HistoryPage/>}/><Route path="/history" element={<Navigate to="/reports/history" replace/>}/><Route path="/nearby" element={<NearbyPage/>}/>
    <Route path="/notifications" element={<NotificationsPage/>}/><Route path="/authority/accounts" element={<AdminDashboardPage/>}/><Route path="/admin/dashboard" element={<Navigate to="/authority/accounts" replace/>}/><Route path="/profile/settings" element={<ProfilePage/>}/><Route path="/help" element={<HelpPage/>}/>
    <Route path="/authority" element={<Navigate to="/authority/reports" replace/>}/><Route path="/authority/dashboard" element={<Navigate to="/authority/reports" replace/>}/><Route path="/authority/reports" element={<AuthorityPage/>}/><Route path="/authority/reports/:id" element={<AuthorityPage/>}/>
    <Route path="*" element={<NotFound/>}/>
  </Routes></Layout></AuthContext.Provider>
}
