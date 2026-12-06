// Code map: React application entry point and route/page composition.
import React, { createContext, useContext, useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useNavigate, useLocation, Navigate, useParams } from 'react-router-dom'
import { Flame, MapPin, Bell, UserRound, LogOut, Menu, X, ShieldCheck, PlusCircle, ClipboardList, Info, Settings } from 'lucide-react'
import { api, asArray, clearSession, getUser, setSession } from './api'
import MapPage from './MapPage'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

// Shared navigation, responsive menu, account controls, and footer.
function Layout({ children }) {
  const { user, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setMobileOpen(false), [location.pathname])
  const links = [
    ['Home', '/home', Flame], ['Welcome', '/welcome', Info], ['Map', '/map', MapPin], ['Submit report', '/report/submit', PlusCircle],
    ['Notifications', '/notifications', Bell], ['My history', '/reports/history', ClipboardList], ['Settings', '/profile/settings', Settings],
    ['Help', '/help', Info], ...(user?.is_authority || ['officer','admin'].includes(user?.role) || user?.is_admin ? [['Report dashboard', '/authority/reports', ClipboardList]] : []), ...(['officer','admin'].includes(user?.role) || user?.is_admin ? [['Account dashboard', '/authority/accounts', ShieldCheck]] : []),
  ]
  return <div className="app-shell">
    <header className="topbar">
      <Link className="brand" to="/welcome"><span className="brand-mark"><Flame size={22}/></span><span>Fire<span className="brand-light">Watch</span><small>Community fire reporting</small></span></Link>
      <button className="mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">{mobileOpen ? <X/> : <Menu/>}</button>
      <nav className={mobileOpen ? 'nav open' : 'nav'}>
        {links.map(([label, href, Icon]) => <NavLink key={href} to={href} end={href === '/'} className={({isActive}) => isActive ? 'nav-link active' : 'nav-link'}><Icon size={16}/>{label}</NavLink>)}
      </nav>
      <div className="account-area">
        {user ? <><span className="user-pill"><UserRound size={16}/>{user.username}</span><button className="icon-button" title="Log out" onClick={logout}><LogOut size={17}/></button></> : <><Link className="login-link" to="/auth">Log in</Link><Link className="button button-small" to="/auth?mode=register">Create account</Link></>}
      </div>
    </header>
    <main className="main-content">{children}</main>
    <footer><span><Flame size={15}/> FireWatch</span><span>Report responsibly. Stay safe.</span><Link to="/help">Help & safety</Link></footer>
  </div>
}

// Public report feed with loading/error states and report cards.
function HomePage() {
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
      <div className="hero-copy"><div className="eyebrow"><span className="pulse-dot"/> COMMUNITY FIRE AWARENESS</div><h1>See smoke.<br/><em>Share a signal.</em></h1><p>Help your community respond faster. Report a possible fire, check the map, and follow incident updates in one place.</p><div className="hero-actions"><Link className="button" to="/report/submit"><PlusCircle size={17}/> Report an incident</Link><Link className="button button-outline" to="/map"><MapPin size={17}/> Open live map</Link></div><div className="hero-note"><ShieldCheck size={16}/> Reports appear immediately. Authorities can verify and update them later.</div></div>
      <div className="hero-visual"><div className="visual-orbit orbit-one"/><div className="visual-orbit orbit-two"/><div className="visual-icon"><Flame size={76}/></div><div className="floating-tag tag-top"><span className="tag-dot red"/> New report <b>Just now</b></div><div className="floating-tag tag-bottom"><MapPin size={16}/><span>Incident map</span><b>Live</b></div><div className="visual-caption">COMMUNITY · AWARENESS · ACTION</div></div>
    </section>
    <section className="section-heading"><div><div className="eyebrow">PUBLIC FEED</div><h2>Recent reports</h2><p>Community-submitted reports and official updates.</p></div><Link to="/map" className="text-link">Explore map <span>↗</span></Link></section>
    {error && <div className="notice error">{error} — check that the FireWatch API Gateway is running.</div>}
    {loading ? <div className="empty-state">Loading reports…</div> : reports.length ? <div className="report-grid">{reports.map(r => <ReportCard key={r.id} report={r}/>)}</div> : <div className="empty-state"><Flame size={28}/><h3>No reports yet</h3><p>When a report is submitted, it will appear here immediately.</p><Link className="button" to="/report/submit">Submit first report</Link></div>}
  </div>
}

// Single incident card with author identity, media, status, and voting controls.
function ReportCard({ report }) {
  const { user } = useAuth()
  const [votes, setVotes] = useState({up:report.upvotes||0,down:report.downvotes||0})
  const [myVote, setMyVote] = useState(0)
  async function castVote(e,value) { e.preventDefault(); e.stopPropagation(); if(!user){window.location.href='/auth';return} try { const result=await api(`/reports/${report.id}/vote/`,{method:'POST',body:JSON.stringify({value})}); setVotes({up:result.upvotes,down:result.downvotes});setMyVote(result.user_vote) } catch(err) { window.alert(err.message) } }
  const statusLabel = (report.status || 'reported').replaceAll('_', ' ')
  return <Link to={`/reports/${report.id}`} className="report-card">
    {report.media?.[0]?.url && report.media[0].media_type !== 'video' ? <img className="report-image" src={report.media[0].url} alt="Report attachment"/> : report.media?.[0]?.media_type === 'video' ? <video className="report-image report-video-preview" src={report.media[0].url} muted playsInline preload="metadata"/> : <div className="report-image image-placeholder"><Flame size={32}/><span>FIREWATCH REPORT</span></div>}
    <div className="report-card-body"><div className="post-author">{report.author_photo ? <img src={report.author_photo} alt=""/> : <span className="avatar">{(report.author_name || report.author_username || '?').slice(0,1).toUpperCase()}</span>}<span><b>{report.author_name || report.author_username || 'Community member'} {report.author_is_admin&&<span className="verified-badge" title="Verified administrator">✓</span>}{report.author_is_authority&&<span className="verified-badge authority-badge" title="Verified authority">✓</span>}</b><small>@{report.author_username || 'unknown'}</small></span></div><div className="card-meta"><span className={`status status-${report.status}`}>{statusLabel}</span>{report.is_official && <span className="official"><ShieldCheck size={13}/> Official</span>}</div><h3>{report.title}</h3><p>{report.description}</p><div className="card-footer"><span><MapPin size={14}/>{report.location_text || (report.latitude != null ? `${Number(report.latitude).toFixed(3)}, ${Number(report.longitude).toFixed(3)}` : 'Location not provided')}</span><span>{new Date(report.created_at).toLocaleDateString()}</span><span>{report.comment_count || 0} comments</span><span className="vote-actions"><button type="button" aria-label="Thumbs up" onClick={e=>castVote(e,1)}>👍 {votes.up}</button><button type="button" aria-label="Thumbs down" onClick={e=>castVote(e,-1)}>👎 {votes.down}</button></span></div></div>
  </Link>
}

// First-visit landing page describing FireWatch and its main actions.
function WelcomePage() {
  const { user } = useAuth()
  return <div className="welcome-page"><section className="welcome-hero"><div className="eyebrow"><span className="pulse-dot"/> FOREST FIRE REPORTING & COMMUNITY AWARENESS</div><h1>Know sooner.<br/><em>Stay safer.</em></h1><p>FireWatch helps communities share fire reports, explore incidents on a map, and receive location-based updates while authorities provide verification and response information.</p><div className="hero-actions">{user ? <><Link className="button" to="/home">Open report feed</Link><Link className="button button-outline" to="/report/submit">Report an incident</Link></> : <><Link className="button" to="/auth?mode=register">Create an account</Link><Link className="button button-outline" to="/auth">Log in</Link><Link className="text-link" to="/home">Explore public reports ↗</Link></>}</div></section><section className="welcome-features"><article><MapPin/><h3>Explore incidents</h3><p>Browse public reports and locate incidents on an interactive map.</p></article><article><Bell/><h3>Relevant alerts</h3><p>Choose one or more residential areas to receive nearby-fire notifications.</p></article><article><ShieldCheck/><h3>Clear verification</h3><p>Community reports appear immediately; official verification is displayed separately.</p></article></section><div className="welcome-safety"><b>Safety first</b><span>Never approach a fire to collect information. Contact emergency services when there is immediate danger.</span><Link to="/help">Read safety guidance</Link></div></div>
}

// Registration and login form that stores the returned authentication token.
function AuthPage() {
  const { user, login, register } = useAuth()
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
  return <div className="auth-layout"><div className="auth-art"><div className="eyebrow">YOUR COMMUNITY MATTERS</div><h1>Prepared communities are safer communities.</h1><p>Share what you see, follow reports, and help keep reliable information moving.</p><div className="auth-art-icon"><Flame size={80}/></div></div><form className="panel auth-panel" onSubmit={submit}><div className="eyebrow">FIREWATCH ACCOUNT</div><h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2><p className="muted">{mode === 'login' ? 'Sign in to manage reports and notifications.' : 'Join your community’s fire-awareness network.'}</p>{error && <div className="notice error">{error}</div>}<label>Username<input required autoComplete="username" value={form.username} onChange={e => setForm({...form, username:e.target.value})}/></label>{mode === 'register' && <label>Email<input required type="email" value={form.email} onChange={e => setForm({...form, email:e.target.value})}/></label>}<label>Password<input required minLength="8" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={e => setForm({...form, password:e.target.value})}/></label><button className="button full-width" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</button><p className="switch-auth">{mode === 'login' ? 'New to FireWatch?' : 'Already registered?'} <button type="button" onClick={() => {setMode(mode === 'login' ? 'register' : 'login'); setError('')}}>{mode === 'login' ? 'Create account' : 'Log in'}</button></p><p className="small muted">Authority access is assigned by an administrator; it cannot be selected here.</p></form></div>
}

// Report submission form for incident details, location, affected area, and media.
function SubmitReportPage() {
  const { user } = useAuth()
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
    if (!navigator.geolocation) { setError('Geolocation is not supported by this browser.'); return }
    navigator.geolocation.getCurrentPosition(pos => {
      update('latitude', String(pos.coords.latitude)); update('longitude', String(pos.coords.longitude))
    }, () => setError('Location permission was denied. You can enter coordinates manually.'))
  }
  async function submit(e) {
    e.preventDefault(); setError('')
    if (!user) { setError('Please log in or create an account before submitting a report.'); return }
    setBusy(true)
    try {
      const data = new FormData()
      Object.entries(form).forEach(([k,v]) => { if (v !== '') data.append(k, v) })
      if (reportArea) data.append('report_area', JSON.stringify(reportArea))
      if(mediaFiles.length>6) throw new Error('Choose no more than six files.');
      if(mediaFiles.some(file=>file.size>100*1024*1024)) throw new Error('Each image or video must be 100 MB or smaller.');
      mediaFiles.forEach(file => data.append('media_files', file))
      const report = await api('/reports/', { method:'POST', body:data })
      navigate(`/reports/${report.id}`)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <div className="page-wrap narrow"><div className="page-title"><div className="eyebrow">COMMUNITY REPORTING</div><h1>Report a possible fire</h1><p>Provide the clearest information you can. Do not approach a fire to take photos or collect details.</p></div><form className="panel form-panel" onSubmit={submit}>{error && <div className="notice error">{error}</div>}<label>Report title<input required maxLength="180" placeholder="e.g. Smoke visible near the forest road" value={form.title} onChange={e=>update('title',e.target.value)}/></label><label>Description<textarea required rows="5" placeholder="What did you see? Include nearby landmarks if known." value={form.description} onChange={e=>update('description',e.target.value)}/></label><div className="form-row"><label>Category<select value={form.category} onChange={e=>update('category',e.target.value)}><option value="forest_fire">Forest fire</option><option value="smoke">Smoke</option><option value="controlled_burn">Controlled burn</option><option value="other">Other</option></select></label><label>Location description<input placeholder="Village, road, landmark…" value={form.location_text} onChange={e=>update('location_text',e.target.value)}/></label></div><div className="location-box"><div><b><MapPin size={17}/> Geographic location</b><p className="muted">Optional, but useful for placing the report on the map.</p></div><button type="button" className="button button-outline button-small" onClick={locate}>Use my location</button><div className="form-row"><label>Latitude<input type="number" step="any" value={form.latitude} onChange={e=>update('latitude',e.target.value)} placeholder="36.7…"/></label><label>Longitude<input type="number" step="any" value={form.longitude} onChange={e=>update('longitude',e.target.value)} placeholder="3.9…"/></label></div></div><div className="location-box report-area-picker"><div><b><MapPin size={17}/> Report area (optional)</b><p className="muted">Select several map points around the affected area. This is separate from your saved residential alert locations.</p>{reportArea ? <p className="small">{reportArea.name || 'Selected report area'} · {(reportArea.coordinates || []).length} selected points</p> : <p className="small muted">No area boundary selected.</p>}</div><div className="form-row"><Link className="button button-outline button-small" to="/map?pickReportArea=1" state={{ returnTo: '/report/submit', reportDraft: form, mediaFiles, reportArea }}>Select report area points</Link>{reportArea && <button type="button" className="button button-outline button-small" onClick={()=>setReportArea(null)}>Clear area</button>}</div></div><label>Photos and videos <span className="muted">(optional, up to 6 files)</span><input type="file" multiple accept="image/*,video/mp4,video/webm,video/quicktime,video/ogg" onChange={e=>setMediaFiles(Array.from(e.target.files || []))}/><small className="muted">Images and MP4, WebM, MOV, M4V or OGV videos; max 100 MB each. Never approach a fire to record it.</small></label><div className="notice info"><Info size={16}/> Your report is published immediately and may be reviewed by an authority officer later.</div><button className="button full-width" disabled={busy}>{busy ? 'Submitting…' : 'Publish report'}</button>{!user && <p className="small muted">You need to sign in to submit a report.</p>}</form></div>
}

// Detailed incident view with report information and discussion comments.
function ReportDetailPage() {
  const { user } = useAuth()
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
    if (!window.confirm('Delete this report permanently?')) return
    try { await api(`/reports/${id}/`, {method:'DELETE'}); navigate('/history') } catch(e) { setError(e.message) }
  }
  async function addComment(e) {
    e.preventDefault()
    try { await api(`/reports/${id}/comments/`, {method:'POST', body:JSON.stringify({body:comment})}); setComment(''); setComments(asArray(await api(`/reports/${id}/comments/`), 'Comments endpoint')) } catch(e) { setError(e.message) }
  }
  async function voteReport(value) { if(!user){navigate('/auth');return} try { const result=await api(`/reports/${id}/vote/`,{method:'POST',body:JSON.stringify({value})}); setVoteCounts({up:result.upvotes,down:result.downvotes}); setMyVote(result.user_vote) } catch(e) { setError(e.message) } }
  if (error && !report) return <div className="page-wrap"><div className="notice error">{error}</div></div>
  if (!report) return <div className="empty-state">Loading report…</div>
  return <div className="page-wrap detail-layout"><div className="detail-main"><Link to="/home" className="back-link">← Back to reports</Link><div className="detail-image">{report.media?.[0]?.url ? (report.media[0].media_type === 'video' ? <video src={report.media[0].url} controls playsInline preload="metadata" aria-label="Incident video"/> : <img src={report.media[0].url} alt="Incident attachment"/>) : <div className="image-placeholder"><Flame size={42}/><span>FIREWATCH REPORT</span></div>}</div>{report.media?.length > 1 && <div className="media-gallery">{report.media.slice(1).map(item => item.media_type === 'video' ? <video key={item.id} src={item.url} controls playsInline preload="metadata" aria-label="Incident video"/> : <img key={item.id} src={item.url} alt="Incident attachment"/>)}</div>}<div className="card-meta"><span className={`status status-${report.status}`}>{report.status.replaceAll('_',' ')}</span>{report.is_official && <span className="official"><ShieldCheck size={14}/> Official information</span>}</div><h1>{report.title}</h1><div className="detail-votes"><span>Was this report useful?</span><button type="button" className={myVote===1?'vote-selected':''} onClick={()=>voteReport(1)}>👍 Like <b>{voteCounts.up}</b></button><button type="button" className={myVote===-1?'vote-selected':''} onClick={()=>voteReport(-1)}>👎 Dislike <b>{voteCounts.down}</b></button></div>{user && (user.id === report.author || user.is_authority) && <div className="detail-facts"><Link className="button button-outline button-small" to={`/reports/${report.id}/edit`}>Edit report</Link><button className="button button-outline button-small" onClick={deleteReport}>Delete report</button></div>}<p className="detail-description">{report.description}</p><div className="post-author detail-author">{report.author_photo ? <img src={report.author_photo} alt=""/> : <span className="avatar">{(report.author_name || report.author_username || '?').slice(0,1).toUpperCase()}</span>}<span><b>{report.author_name || report.author_username || 'Community member'} {report.author_is_admin&&<span className="verified-badge" title="Verified administrator">✓</span>}{report.author_is_authority&&<span className="verified-badge authority-badge" title="Verified authority">✓</span>}</b><small>@{report.author_username || 'unknown'}</small></span></div><div className="detail-facts"><span><MapPin size={16}/>{report.location_text || 'Location not specified'}</span><span>{new Date(report.created_at).toLocaleString()}</span></div><section className="panel comments-panel"><h2>Discussion</h2>{!user && <p className="muted">Log in to join the discussion.</p>}{comments.map(c=><div className="comment" key={c.id}><div className="post-author">{c.author_photo ? <img src={c.author_photo} alt=""/> : <span className="avatar">{(c.author_name || c.author_username || '?').slice(0,1).toUpperCase()}</span>}<span><b>{c.author_name || c.author_username}</b><small>@{c.author_username || 'unknown'}</small></span></div>{c.is_authority_note && <span className="official"> · Authority note</span>}<small>{new Date(c.created_at).toLocaleString()}</small><p>{c.body}</p></div>)}{user && <form onSubmit={addComment}><label>Add a comment<textarea required rows="3" value={comment} onChange={e=>setComment(e.target.value)} placeholder="Share useful information…"/></label><button className="button button-small">Post comment</button></form>}</section></div><aside className="detail-sidebar panel"><div className="eyebrow">REPORT INFORMATION</div><h3>Incident details</h3><div className="side-fact"><span>Category</span><b>{report.category.replaceAll('_',' ')}</b></div>{report.report_area?.coordinates?.length >= 3 && <div className="side-fact"><span>Reported affected area</span><b>Boundary saved · {report.report_area.coordinates.length} points</b></div>}<div className="side-fact"><span>Current status</span><b>{report.status.replaceAll('_',' ')}</b></div><div className="side-fact"><span>Verification</span><b>{report.is_official ? 'Official' : 'Community report / not yet official'}</b></div><div className="side-fact"><span>Severity</span><b>{(report.severity || 'moderate').replaceAll('_',' ')}</b></div>{report.estimated_area_hectares != null && <div className="side-fact"><span>Estimated affected area</span><b>{report.estimated_area_hectares} hectares</b></div>}{report.spread_direction && <div className="side-fact"><span>Spread direction</span><b>{report.spread_direction}</b></div>}{report.containment_progress != null && <div className="side-fact"><span>Containment progress</span><b>{report.containment_progress}%</b></div>}{report.incident_reference && <div className="side-fact"><span>Incident reference</span><b>{report.incident_reference}</b></div>}{report.authority_update && <div className="side-fact"><span>Latest authority update</span><b>{report.authority_update}</b></div>}{report.tags?.length > 0 && <div className="side-fact"><span>Incident tags</span><b>{report.tags.join(' · ')}</b></div>}{report.latitude != null && <><div className="side-fact"><span>Latitude</span><b>{report.latitude}</b></div><div className="side-fact"><span>Longitude</span><b>{report.longitude}</b></div><Link className="button button-outline full-width" to="/map">View on map <MapPin size={15}/></Link></>}</aside></div>
}

// Lists reports submitted by the signed-in user.
function HistoryPage() {
  const { user } = useAuth()
  const [reports, setReports] = useState([])
  const [error, setError] = useState('')
  useEffect(() => { if (user) api('/reports/history/').then(data=>setReports(asArray(data, 'Report history endpoint'))).catch(e=>setError(e.message)) }, [user])
  if (!user) return <div className="empty-state"><UserRound size={30}/><h3>Log in to view your history</h3><Link className="button" to="/auth">Log in</Link></div>
  return <div className="page-wrap"><div className="page-title"><div className="eyebrow">YOUR ACTIVITY</div><h1>Report history</h1><p>Reports you have submitted to FireWatch.</p></div>{error && <div className="notice error">{error}</div>}{reports.length ? <div className="report-grid">{reports.map(r=><ReportCard key={r.id} report={r}/>)}</div> : <div className="empty-state">You have not submitted any reports yet.</div>}</div>
}

// Displays in-app notifications and lets users manage read state.
function NotificationsPage() {
  const { user } = useAuth()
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
  if (!user) return <div className="empty-state"><Bell size={30}/><h3>Sign in to view notifications</h3><Link className="button" to="/auth">Log in</Link></div>
  const visible = items.filter(n => filter === 'all' || (filter === 'nearby' ? n.notification_type === 'nearby_fire' : filter === 'official' ? ['official_update','incident_update','authority_update'].includes(n.notification_type) : n.notification_type !== 'nearby_fire' && !['official_update','incident_update','authority_update'].includes(n.notification_type)))
  const tabs = [['all','All'],['nearby','Nearby alerts'],['official','Official updates'],['reports','My reports']]
  return <div className="page-wrap narrow"><div className="page-title"><div className="eyebrow">UPDATES</div><h1>Notifications</h1><p>Nearby fire alerts, authority edits, and comments on your reports. This list refreshes automatically.</p><Link className="text-link" to="/profile/settings?tab=notifications">Manage notification preferences ↗</Link></div>{error && <div className="notice error">{error}</div>}<div className="settings-tabs notification-tabs">{tabs.map(([key,label])=><button type="button" key={key} className={filter===key?'settings-tab active':'settings-tab'} onClick={()=>setFilter(key)}>{label}{key==='nearby' && <span className="tab-count">{items.filter(n=>n.notification_type==='nearby_fire'&&!n.is_read).length}</span>}</button>)}</div><div className="notification-list">{visible.map(n=><div className={n.is_read ? 'notification read' : 'notification'} key={n.id}><span className="notification-icon">{n.notification_type==='nearby_fire' ? <MapPin size={18}/> : <Bell size={18}/>}</span><div><p>{n.message}</p><small>{new Date(n.created_at).toLocaleString()}</small>{n.report && <div><Link to={`/reports/${n.report}`}>View report ↗</Link></div>}</div>{!n.is_read && <button className="text-button" onClick={()=>markRead(n)}>Mark read</button>}</div>)}{!visible.length && <div className="empty-state">{filter==='nearby'?'No nearby fire alerts yet. Check your alert location and radius in settings.':'No notifications in this category yet.'}</div>}</div></div>
}

// Authority workspace for monitoring incidents and publishing official updates.
function AuthorityPage() {
  const { user } = useAuth()
  const { id: selectedReportId } = useParams()
  const [stats, setStats] = useState(null)
  const [reports, setReports] = useState([])
  const [drafts, setDrafts] = useState({})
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
  async function removeReport(report) {
    if (!window.confirm(`Delete report “${report.title}”? This cannot be undone.`)) return
    try { await api(`/reports/${report.id}/`, {method:'DELETE'}); setMessage('Report deleted.'); await load() } catch(e) { setError(e.message) }
  }
  async function save(report) {
    const d = drafts[report.id]
    try {
      setError(''); setMessage('')
      const payload = {status:d.status, is_official:!!d.is_official}
      await api(`/authority/reports/${report.id}/`, {method:'PATCH', body:JSON.stringify(payload)})
      setMessage(`Incident details saved for “${report.title}”.`); await load()
    } catch(e) { setError(e.message) }
  }
  const filteredReports = reports.filter(r => { const q=searchTerm.trim().toLowerCase(); return (!q || `${r.title} ${r.description} ${r.location_text||''}`.toLowerCase().includes(q)) && (statusFilter==='all'||r.status===statusFilter) && (verificationFilter==='all'||(verificationFilter==='official'?!!r.is_official:!r.is_official)) && (categoryFilter==='all'||r.category===categoryFilter) && (!dateFilter||String(r.created_at||'').slice(0,10)===dateFilter) })
  if (!user) return <div className="empty-state"><ShieldCheck size={30}/><h3>Authority access required</h3><Link className="button" to="/auth">Log in</Link></div>
  if (!(user.is_authority || user.is_admin || ['officer','admin'].includes(user.role))) return <div className="empty-state"><ShieldCheck size={30}/><h3>Administrator access required</h3><p>This dashboard is available to administrator accounts.</p></div>
  return <div className="page-wrap"><div className="page-title"><div className="eyebrow">ADMINISTRATOR / AUTHORITY WORKSPACE</div><h1>{selectedReportId ? `Manage report #${selectedReportId}` : 'Report dashboard'}</h1><p>Monitor incoming reports, edit their details, update their status, and remove reports when necessary.</p></div>{error && <div className="notice error">{error}</div>}{message && <div className="notice info">{message}</div>}<div className="stats-grid">
  <div className="stat-card"><span>Total reports</span><b>{stats?.total_reports ?? reports.length}</b></div>
  <div className="stat-card"><span>Official reports</span><b>{stats?.official_reports ?? 0}</b></div>
  <div className="stat-card"><span>Under review</span><b>{stats?.under_review ?? 0}</b></div>
  <div className="stat-card"><span>Resolved</span><b>{stats?.resolved ?? 0}</b></div>
</div><div className="section-heading"><div><h2>Reports</h2><p>Review reports and make necessary corrections or status updates.</p></div></div>{!selectedReportId && <div className="authority-filters panel"><label>Search title or location<input value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} placeholder="Search reports…"/></label><label>Date<input type="date" value={dateFilter} onChange={e=>setDateFilter(e.target.value)}/></label><label>Category<select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">All categories</option><option value="forest_fire">Forest fire</option><option value="smoke">Smoke</option><option value="controlled_burn">Controlled burn</option><option value="other">Other</option></select></label><label>Verification<select value={verificationFilter} onChange={e=>setVerificationFilter(e.target.value)}><option value="all">All reports</option><option value="official">Official</option><option value="unverified">Not official</option></select></label><label>Incident status<select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="reported">Reported</option><option value="under_review">Under review</option><option value="being_handled">In progress</option><option value="contained">Contained</option><option value="resolved">Resolved</option><option value="false_report">False report</option><option value="rejected">Rejected</option></select></label><button className="button button-outline button-small" onClick={()=>{setSearchTerm('');setDateFilter('');setCategoryFilter('all');setVerificationFilter('all');setStatusFilter('all')}}>Clear filters</button></div>}<div className="authority-list">{filteredReports.map(r=>{const d=drafts[r.id] || {}; return <div className="authority-row authority-row-expanded" key={r.id}><div className="authority-report"><b>{r.title}</b><span>{r.location_text || 'Location not specified'} · {r.status.replaceAll('_',' ')}</span><small>Submitted {new Date(r.created_at).toLocaleString()} · {r.author_username || 'Anonymous'}</small><Link to={`/reports/${r.id}/edit`} className="text-link">Edit report ↗</Link> · <Link to={`/reports/${r.id}`} className="text-link">Public view ↗</Link></div><div className="authority-edit-grid"><label className="compact-label">Incident status<select value={d.status || r.status} onChange={e=>change(r.id,'status',e.target.value)}><option value="reported">Reported</option><option value="under_review">Under review</option><option value="being_handled">Being handled</option><option value="contained">Contained</option><option value="resolved">Resolved</option><option value="false_report">False report</option><option value="rejected">Rejected</option></select></label><label className="official-toggle"><input type="checkbox" checked={!!d.is_official} onChange={e=>change(r.id,'is_official',e.target.checked)}/> Official verification</label><button className="button button-small authority-wide" onClick={()=>save(r)}>Save report update</button><button className="button button-outline button-small authority-wide" onClick={()=>removeReport(r)}>Delete report</button></div></div>})}{!filteredReports.length && <div className="empty-state">{reports.length ? 'No reports match these filters.' : 'No reports have been submitted yet.'}</div>}</div></div>
}

// Allows the report owner or an authorized officer to edit report details.
function EditReportPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const id = window.location.pathname.split('/').filter(Boolean)[1]
  const [form, setForm] = useState({title:'', description:'', category:'forest_fire', location_text:'', latitude:'', longitude:''})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [mediaFiles, setMediaFiles] = useState([])
  useEffect(() => { if (user) api(`/reports/${id}/`).then(r => setForm({title:r.title,description:r.description,category:r.category,location_text:r.location_text || '',latitude:r.latitude ?? '',longitude:r.longitude ?? ''})).catch(e=>setError(e.message)) }, [id,user])
  function update(k,v){ setForm(old=>({...old,[k]:v})) }
  async function submit(e){ e.preventDefault(); setBusy(true); setError(''); try { const data=new FormData(); Object.entries({...form,latitude:form.latitude===''?'':Number(form.latitude),longitude:form.longitude===''?'':Number(form.longitude)}).forEach(([k,v])=>{if(v!== '') data.append(k,v)}); if(mediaFiles.length>6) throw new Error('Choose no more than six files.'); if(mediaFiles.some(file=>file.size>100*1024*1024)) throw new Error('Each image or video must be 100 MB or smaller.'); mediaFiles.forEach(file=>data.append('media_files',file)); await api(`/reports/${id}/`,{method:'PATCH',body:data}); navigate(`/reports/${id}`) } catch(e){setError(e.message)} finally{setBusy(false)} }
  if (!user) return <div className="empty-state"><h3>Log in to edit a report</h3><Link className="button" to="/auth">Log in</Link></div>
  return <div className="page-wrap narrow"><div className="page-title"><div className="eyebrow">YOUR REPORT</div><h1>Edit report</h1><p>Only the report owner or an authority officer can make changes.</p></div><form className="panel form-panel" onSubmit={submit}>{error&&<div className="notice error">{error}</div>}<label>Title<input required value={form.title} onChange={e=>update('title',e.target.value)}/></label><label>Description<textarea required rows="5" value={form.description} onChange={e=>update('description',e.target.value)}/></label><div className="form-row"><label>Category<select value={form.category} onChange={e=>update('category',e.target.value)}><option value="forest_fire">Forest fire</option><option value="smoke">Smoke</option><option value="controlled_burn">Controlled burn</option><option value="other">Other</option></select></label><label>Location description<input value={form.location_text} onChange={e=>update('location_text',e.target.value)}/></label></div><div className="form-row"><label>Latitude<input type="number" step="any" value={form.latitude} onChange={e=>update('latitude',e.target.value)}/></label><label>Longitude<input type="number" step="any" value={form.longitude} onChange={e=>update('longitude',e.target.value)}/></label></div><label>Add photos or videos <span className="muted">(optional, up to 6 new files)</span><input type="file" multiple accept="image/*,video/mp4,video/webm,video/quicktime,video/ogg" onChange={e=>setMediaFiles(Array.from(e.target.files || []))}/><small className="muted">Images and MP4, WebM, MOV, M4V or OGV videos; max 100 MB each.</small></label><button className="button" disabled={busy}>{busy?'Saving…':'Save changes'}</button></form></div>
}

// Shows reports matching the user configured nearby-alert areas.
function NearbyPage() {
  const { user } = useAuth()
  const [reports,setReports] = useState([])
  const [error,setError] = useState('')
  useEffect(()=>{if(user) api('/reports/nearby/').then(data=>setReports(asArray(data, 'Nearby reports endpoint'))).catch(e=>setError(e.message))},[user])
  if(!user) return <div className="empty-state"><MapPin size={30}/><h3>Sign in to see nearby fires</h3><p>Choose your alert location and radius in Profile & settings.</p><Link className="button" to="/auth">Log in</Link></div>
  return <div className="page-wrap"><div className="page-title"><div className="eyebrow">LOCAL AWARENESS</div><h1>Nearby fires</h1><p>Incidents inside your saved residential alert areas or within your selected point-based alert radius.</p><Link to="/profile/settings" className="button button-outline">Configure alert area</Link></div>{error&&<div className="notice error">{error}</div>}{reports.length?<div className="report-grid">{reports.map(r=><ReportCard key={r.id} report={r}/>)}</div>:<div className="empty-state"><MapPin size={30}/><h3>No nearby reports found</h3><p>Make sure you have saved an alert location in settings. Nearby reports need coordinates.</p><Link className="button" to="/map">Choose on map</Link></div>}</div>
}

// Explains safe reporting practices and how to use FireWatch.
function HelpPage() {
  return <div className="page-wrap narrow"><div className="page-title"><div className="eyebrow">HELP & SAFETY</div><h1>Report responsibly</h1><p>FireWatch helps share information; it does not replace emergency services.</p></div><div className="panel help-panel"><h2>If you see a possible fire</h2><ul><li>Move to a safe location and do not approach the fire.</li><li>Contact local emergency services when there is immediate danger.</li><li>Give a clear description and location if you can do so safely.</li><li>Do not post unverified claims as confirmed facts; authority verification is shown separately.</li><li>Never risk your safety to take a photo or video.</li></ul><h2>How reports work</h2><p>Community reports are published immediately. An authority officer may later review the report, change its incident status, and mark information as official.</p></div></div>
}

// Account profile, security, location, and notification preference settings.
function ProfilePage() {
  const { user } = useAuth()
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
  async function uploadProfilePhoto(file){if(!file)return; if(!file.type.startsWith('image/')){setError('Choose an image file.');return} if(file.size>10*1024*1024){setError('Profile images must be 10 MB or smaller.');return} setPhotoBusy(true);setError('');try{const data=new FormData();data.append('file',file);const result=await api('/auth/profile-photo/',{method:'POST',body:data});setForm(old=>({...old,profile_photo_url:result.profile_photo_url}));setMessage('Profile picture uploaded.')}catch(e){setError(e.message)}finally{setPhotoBusy(false)}}
  function locate(){if(!navigator.geolocation){setError('Geolocation is not supported by this browser.');return}navigator.geolocation.getCurrentPosition(pos=>setForm(old=>({...old,preferred_latitude:pos.coords.latitude,preferred_longitude:pos.coords.longitude})),()=>setError('Location permission was denied.'))}
  async function submit(e){e.preventDefault();setBusy(true);setError('');setMessage('');try{if(currentPassword||newPassword||confirmPassword){if(!currentPassword||!newPassword||!confirmPassword)throw new Error('Fill in all three password fields to change your password.');if(newPassword!==confirmPassword)throw new Error('New password and confirmation do not match.');if(newPassword.length<8)throw new Error('Use at least 8 characters for the new password.')}const result=await api('/auth/settings/',{method:'PATCH',body:JSON.stringify({...form,preferred_latitude:form.preferred_latitude===''?null:Number(form.preferred_latitude),preferred_longitude:form.preferred_longitude===''?null:Number(form.preferred_longitude),alert_radius_km:Number(form.alert_radius_km),alert_areas:form.alert_areas||[]})});setSession(localStorage.getItem('firewatch_token'),result);if(currentPassword||newPassword||confirmPassword){await api('/auth/password/',{method:'POST',body:JSON.stringify({current_password:currentPassword,new_password:newPassword})});setCurrentPassword('');setNewPassword('');setConfirmPassword('')}setMessage('Your settings have been saved.')}catch(e){setError(e.message)}finally{setBusy(false)}}
  if(!user)return <div className="empty-state"><p>Log in to manage your settings.</p><Link className="button" to="/auth">Log in</Link></div>
  const tabs=[['profile','Profile & security'],['notifications','Notifications'],['alert','Alert area']]
  return <div className="page-wrap narrow"><div className="page-title"><div className="eyebrow">ACCOUNT</div><h1>Profile & settings</h1><p>Manage your account, choose notification types, and set the area where you want to receive nearby-fire alerts.</p></div><div className="settings-tabs">{tabs.map(([key,label])=><button type="button" key={key} className={tab===key?'settings-tab active':'settings-tab'} onClick={()=>{setTab(key);setMessage('');setError('')}}>{label}</button>)}</div><form className="panel form-panel" onSubmit={submit}>{error&&<div className="notice error">{error}</div>}{message&&<div className="notice info">{message}</div>}
  {tab==='profile'&&<><div className="profile-card">{form.profile_photo_url ? <img className="profile-avatar-image" src={form.profile_photo_url} alt="Profile"/> : <div className="avatar">{user.username.slice(0,1).toUpperCase()}</div>}<h2>{user.username}</h2><p>{user.is_admin || user.role==='admin' ? 'Administrator' : user.role === 'officer' ? 'Authority Officer' : user.role === 'officer' ? 'Authority Officer' : 'User'}</p></div><div className="form-row"><label>First name<input value={form.first_name||''} onChange={e=>update('first_name',e.target.value)}/></label><label>Last name<input value={form.last_name||''} onChange={e=>update('last_name',e.target.value)}/></label></div><label>Email address<input type="email" value={form.email||''} onChange={e=>update('email',e.target.value)}/></label><label>Upload profile picture<input type="file" accept="image/*" onChange={e=>uploadProfilePhoto(e.target.files?.[0])}/><small className="muted">Choose an image from your device (maximum 10 MB). {photoBusy?'Uploading…':''}</small></label><h2>Change password</h2><p className="muted small">Leave these fields empty if you do not want to change your password.</p><label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></label><div className="form-row"><label>New password<input type="password" minLength="8" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label><label>Confirm new password<input type="password" minLength="8" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></label></div></>}
  {tab==='notifications'&&<><h2>Email notification preferences</h2><p className="muted small">FireWatch sends email alerts to the email address saved in your profile. Choose which updates you want to receive.</p><label className="check-label"><input type="checkbox" checked={!!form.notify_nearby_fires} onChange={e=>update('notify_nearby_fires',e.target.checked)}/> Nearby fire alerts</label><label className="check-label"><input type="checkbox" checked={!!form.notify_authority_updates} onChange={e=>update('notify_authority_updates',e.target.checked)}/> Authority edits to my reports</label><label className="check-label"><input type="checkbox" checked={!!form.notify_report_updates} onChange={e=>update('notify_report_updates',e.target.checked)}/> User comments on my reports</label><p className="muted small">Make sure your profile contains a valid email address. These preferences control email alerts; your in-app notification history remains available.</p><Link className="button button-outline" to="/notifications">Open notifications</Link></>}
  {tab==='alert'&&<><h2>My residential alert areas</h2><p className="muted small">Select multiple locations where you want nearby-fire alerts. Each saved point has its own alert radius.</p><div className="form-row"><button type="button" className="button button-outline" onClick={locate}>Use my GPS location</button><Link to="/map?pickPoints=1" state={{defaultRadius:Number(form.alert_radius_km)||10}} className="button">Select multiple points on map</Link></div><div className="alert-area-list">{(form.alert_areas||[]).map((area,index)=><div className="alert-area-item" key={`${area.name}-${index}`}><div className="alert-area-name"><input aria-label={`Name residential area ${index+1}`} value={area.name||''} placeholder={`Residential area ${index+1}`} onChange={e=>update('alert_areas',(form.alert_areas||[]).map((item,i)=>i===index?{...item,name:e.target.value}:item))}/><small>{area.latitude != null && area.longitude != null ? `${Number(area.latitude).toFixed(4)}, ${Number(area.longitude).toFixed(4)}` : `${(area.coordinates||[]).length} saved points`}</small>{area.latitude != null && <label className="compact-label">Radius: {area.radius_km || form.alert_radius_km} km<input type="range" min="1" max="200" value={area.radius_km || form.alert_radius_km} onChange={e=>update('alert_areas',(form.alert_areas||[]).map((item,i)=>i===index?{...item,radius_km:Number(e.target.value)}:item))}/></label>}</div><button type="button" className="text-button" onClick={()=>update('alert_areas',(form.alert_areas||[]).filter((_,i)=>i!==index))}>Remove</button></div>)}{!(form.alert_areas||[]).length&&<p className="muted small">No alert points selected yet. Add one or more points on the map.</p>}</div><h3>Default alert radius</h3><p className="muted small">Used for each selected point unless you set a different radius on that point.</p><div className="form-row"><label>Latitude<input type="number" step="any" value={form.preferred_latitude ?? ''} onChange={e=>update('preferred_latitude',e.target.value)} placeholder="36.7…"/></label><label>Longitude<input type="number" step="any" value={form.preferred_longitude ?? ''} onChange={e=>update('preferred_longitude',e.target.value)} placeholder="3.9…"/></label></div><label>Alert radius: {form.alert_radius_km} km<input type="range" min="1" max="200" value={form.alert_radius_km} onChange={e=>update('alert_radius_km',e.target.value)}/></label></>}
  <button className="button" disabled={busy}>{busy?'Saving…':`Save ${tab==='profile'?'profile':tab==='notifications'?'notification preferences':'alert area'}`}</button></form></div>
}


// Account monitoring and moderation view for authority officers and administrators.
function AdminDashboardPage(){
  const {user}=useAuth()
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
      setError(e.message || 'Could not load accounts.')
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
      setNotice(action==='suspend' ? `${u.username} has been suspended.` : action==='ban' ? `${u.username} has been banned.` : action==='unsuspend' ? `${u.username}'s account has been restored.` : `${u.username}'s role has been updated.`)
      await load()
    } catch(e) {
      setError(e.message || 'The account action failed.')
    } finally {
      setBusyId(null)
    }
  }

  const normalizedSearch=search.trim().toLowerCase()
  const filteredUsers=users.filter(u=>{
    if(!normalizedSearch) return true
    const roleLabel=u.role==='officer'?'authority officer':(u.is_admin||u.role==='admin')?'administrator':'user'
    const searchable=[u.username,u.email,u.role,roleLabel,u.id].filter(Boolean).join(' ').toLowerCase()
    return searchable.includes(normalizedSearch)
  })

  if(!isAuthority)
    return <div className="empty-state"><h2>Authority officer access required</h2></div>

  return <div className="page-wrap">
    <div className="page-title">
      <div className="eyebrow">ACCOUNT DASHBOARD</div>
      <h1>Account overview</h1>
      <p>{isAdmin
        ? 'Monitor accounts, manage account access, and change account roles.'
        : 'Monitor registered accounts, review posting history, and suspend or ban accounts that violate the rules. Administrator accounts and role changes are restricted.'}</p>
    </div>
    {error&&<div className="notice error" role="alert">{error}</div>}
    {notice&&<div className="notice success" role="status">{notice}</div>}
    <div className="account-search-bar">
      <label className="account-search-field">
        <span>Search accounts</span>
        <input
          className="account-search-input"
          type="search"
          value={search}
          onChange={e=>setSearch(e.target.value)}
          placeholder="Search by username, email, role or account ID…"
          aria-label="Search accounts by username, email, role or account ID"
        />
      </label>
      <div className="account-search-summary" aria-live="polite">
        {loading ? 'Loading accounts…' : `Showing ${filteredUsers.length} of ${users.length} accounts`}
      </div>
      {search&&<button className="button button-outline button-small" type="button" onClick={()=>setSearch('')}>Clear search</button>}
    </div>
    {loading&&<p className="muted">Loading accounts…</p>}
    {!loading&&users.length===0&&!error&&<div className="empty-state">No accounts to display.</div>}
    {!loading&&users.length>0&&filteredUsers.length===0&&<div className="empty-state">No accounts match “{search}”. Try another username, email or role.</div>}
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
              <h2>{u.username} {targetIsAdmin&&<span className="verified-badge" title="Administrator">✓</span>}</h2>
              <p>{u.email||'No email'} · {u.role==='officer'?'Authority Officer':targetIsAdmin?'Administrator':'User'}</p>
              <small>{u.post_count||0} published reports · Joined {u.date_joined?new Date(u.date_joined).toLocaleDateString():'—'}</small>
              {u.post_history?.length>0&&<details className="post-history"><summary>View posting history</summary><ul>{u.post_history.map(post=><li key={post.id}><Link to={`/reports/${post.id}`}>{post.title}</Link> · {(post.status||'reported').replaceAll('_',' ')} · {new Date(post.created_at).toLocaleDateString()}</li>)}</ul></details>}
              {isSuspended&&<p className="moderation-status">Suspended until {new Date(u.suspended_until).toLocaleString()}</p>}
              {isBanned&&<p className="moderation-status">Banned / disabled</p>}
              {u.suspension_reason&&<p className="moderation-note-display"><strong>Moderation note:</strong> {u.suspension_reason}</p>}
            </div>
          </div>

          {isAdmin&&<div className="moderation-role-controls">
            <label>Account role
              <select value={roles[u.id]||u.role||'user'} onChange={e=>setRoles({...roles,[u.id]:e.target.value})}>
                <option value="user">User</option><option value="officer">Authority Officer</option><option value="admin">Administrator</option>
              </select>
            </label>
            <button className="button button-outline button-small" disabled={isBusy||isSelf||(roles[u.id]||u.role)===u.role} onClick={()=>moderate(u,'role',roles[u.id]||u.role)}>Save role</button>
          </div>}

          {canModerateTarget ? <div className="moderation-controls">
            <label>Suspension duration (hours)
              <input type="number" min="1" max="8760" value={hours[u.id]||24} onChange={e=>setHours({...hours,[u.id]:e.target.value})}/>
            </label>
            <label className="moderation-note-field">Moderation note
              <textarea rows="3" maxLength="2000" value={reasons[u.id]||''} onChange={e=>setReasons({...reasons,[u.id]:e.target.value})} placeholder="Explain why this account is being suspended or banned."/>
              <small>A note is required for suspension and ban.</small>
            </label>
            <div className="moderation-actions">
              <button className="button button-outline button-small" disabled={isBusy||isSelf||!(reasons[u.id]||'').trim()} onClick={()=>moderate(u,'suspend')}>{isBusy?'Working…':'Suspend account'}</button>
              <button className="button button-danger button-small" disabled={isBusy||isSelf||!(reasons[u.id]||'').trim()||isBanned} onClick={()=>{if(window.confirm(`Permanently ban ${u.username}? They will not be able to sign in until restored.`))moderate(u,'ban')}}>Ban account</button>
              {(isSuspended||isBanned)&&<button className="button button-small" disabled={isBusy||isSelf} onClick={()=>moderate(u,'unsuspend')}>Restore account</button>}
              {isSelf&&<small className="muted">You cannot suspend or ban your own account.</small>}
            </div>
          </div> : <p className="muted small">Only an administrator can moderate another administrator account.</p>}
        </article>
      })}
    </div>
  </div>
}

// Fallback page for routes that do not exist.
function NotFound() { return <div className="empty-state"><h2>Page not found</h2><Link className="button" to="/welcome">Return home</Link></div> }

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
