import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BookHeart, BookOpen, Check,
  CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Cloud, Feather, Flower2,
  Heart, Home, ImagePlus, LayoutDashboard, LogOut, Menu, Moon, MoreHorizontal,
  Pencil, Plus, Settings2, Sparkles, Sun, Target, Trash2, TrendingUp, Wallet, X,
} from 'lucide-react'
import { deleteRow, isSupabaseConfigured, listRows, saveRow, supabase } from './supabase'

const today = new Date().toISOString().slice(0, 10)
const navItems = [
  { path: '/', label: 'Accueil', icon: Home },
  { path: '/vision', label: 'Vision board', icon: Sparkles },
  { path: '/actions', label: 'Action board', icon: Target },
  { path: '/pixels', label: 'Year in pixels', icon: Activity },
  { path: '/mois', label: 'Suivi mensuel', icon: LayoutDashboard },
  { path: '/tirelire', label: 'Tirelire & économies', icon: Wallet },
  { path: '/bilans', label: 'Bilans', icon: TrendingUp },
  { path: '/lecture', label: 'Lecture', icon: BookOpen },
  { path: '/booksta', label: 'Bookstagram', icon: BookHeart },
]
const defaultHabits = ['Sommeil respecté (7h30–8h)', 'Sortir prendre l’air (10 min)', 'CRPE / Révisions (min. 5 min)', 'Reset rangement (10 min)', 'Zéro fast-food', 'Lecture / Écriture']
const defaultHomeContent = {
  compassTitle: 'Ma boussole pour 2027',
  compassWords: ['Reposée.', 'Confiante.', 'Nouvelle.'],
  compassPhrase: 'Cette année, je me choisis. À mon rythme, avec douceur.',
  quarterTitle: 'Les écrits du CRPE',
  quarterDate: '30 — 31 mars 2027',
  quarterLink: 'Je garde le cap',
  affirmation: affirmations[new Date().getDate() % affirmations.length],
}
const pixelTypes = [
  { id: 'humeur', title: 'Humeur & larmes', icon: '☁️', labels: ['Difficile', 'Moyenne', 'Douce', 'Rayonnante'], colors: ['#B9C5C8', '#D9BDA7', '#D8C998', '#94A88F'] },
  { id: 'sommeil', title: 'Sommeil & fatigue', icon: '🌙', labels: ['Épuisée', 'Fatiguée', 'Reposée', 'En forme'], colors: ['#C8B8C8', '#DCC7B0', '#B5C1A5', '#829A88'] },
  { id: 'sorties', title: 'Pas & sorties', icon: '🌿', labels: ['À la maison', 'Petite sortie', 'Belle balade', 'Grande aventure'], colors: ['#E5E0D8', '#D6BBA7', '#A9B59C', '#768F7B'] },
  { id: 'lecture', title: 'Pages lues & écriture', icon: '📖', labels: ['0 page', '1–10 pages', '11–30 pages', '30+ pages'], colors: ['#E5E0D8', '#DECDB9', '#D2A98F', '#A77D67'] },
]
const pillars = ['Santé', 'Amour de soi', 'Famille & amis', 'Carrière', 'Finances', 'Créativité', 'Apprentissage', 'Joie & loisirs']
const affirmations = [
  'Je construis une vie qui me ressemble, un petit pas à la fois.',
  'J’ai le droit de recommencer aussi souvent que nécessaire.',
  'Le repos fait partie de mon chemin vers la réussite.',
  'Je suis capable, même quand j’avance doucement.',
  'Ma créativité mérite une place dans ma vie.',
  'Je choisis la douceur sans renoncer à mes rêves.',
  'Chaque jour, je deviens un peu plus moi-même.',
  'Je mérite de me sentir sereine et fière de moi.',
]
const mandalas = [
  { key: 'Santé/Sommeil', center: 'Prendre soin de moi', ring: ['Dormir 8 h', 'Sortir marcher', 'Manger coloré', 'Boire de l’eau', 'Respirer', 'Bouger doucement', 'Me coucher tôt', 'Écouter mon corps'] },
  { key: 'CRPE/M2E', center: 'Réussir le CRPE', ring: ['Réviser français', 'Réviser maths', 'Faire un sujet', 'Créer des fiches', 'Lire le programme', 'Préparer l’oral', 'Étudier 30 min', 'Célébrer mes progrès'] },
  { key: 'Finances/Dettes', center: 'Retrouver ma sérénité', ring: ['Suivre mes dépenses', 'Zéro fast-food', 'Épargner 22 €', 'Vendre un objet', 'Planifier le mois', 'Vérifier mon budget', 'Attendre 24 h', 'Cuisiner maison'] },
  { key: 'Livre/Créativité', center: 'Créer avec joie', ring: ['Écrire 10 min', 'Noter une idée', 'Lire un chapitre', 'Relire une page', 'Créer sans but', 'Prendre une photo', 'Partager une lecture', 'Faire une pause'] },
]
const colorsDefault = Object.fromEntries(pixelTypes.map(({ id, colors }) => [id, colors]))

function formatDate(date = new Date()) {
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(date)
}
function getPage(path) {
  return navItems.find((item) => item.path === path) || navItems[0]
}
function SectionTitle({ eyebrow, title, text, action }) {
  return <div className="section-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{text && <p>{text}</p>}</div>{action}</div>
}
function Panel({ children, className = '' }) {
  return <section className={`panel ${className}`}>{children}</section>
}
function EmptyState({ icon: Icon = Flower2, title, text }) {
  return <div className="empty-state"><Icon size={25} strokeWidth={1.5} /><strong>{title}</strong><span>{text}</span></div>
}
function App() {
  const [path, setPath] = useState(window.location.pathname)
  const [dark, setDark] = useState(() => localStorage.getItem('renaissance-theme') === 'dark')
  const [session, setSession] = useState(null)
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [settings, setSettings] = useState({})
  const [dailyLogs, setDailyLogs] = useState([])
  const [actions, setActions] = useState([])
  const [pixels, setPixels] = useState([])
  const [entries, setEntries] = useState([])
  const [reviews, setReviews] = useState([])
  const [books, setBooks] = useState([])
  const [posts, setPosts] = useState([])
  const [visionItems, setVisionItems] = useState([])

  const userId = session?.user?.id || 'demo-user'
  const notify = useCallback((message) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 3000)
  }, [])
  const refresh = useCallback(() => setRefreshKey((value) => value + 1), [])

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('renaissance-theme', dark ? 'dark' : 'light')
  }, [dark])
  useEffect(() => {
    if (!isSupabaseConfigured) return
    supabase.auth.getSession().then(({ data: { session: current } }) => {
      setSession(current)
      setAuthReady(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!authReady || (isSupabaseConfigured && !session)) return
    let alive = true
    Promise.all([
      listRows('user_settings', userId),
      listRows('daily_logs', userId),
      listRows('action_items', userId),
      listRows('pixel_entries', userId),
      listRows('piggy_bank_entries', userId),
      listRows('reviews', userId),
      listRows('books', userId),
      listRows('booksta_posts', userId),
      listRows('vision_items', userId),
    ]).then(async ([s, d, a, p, e, r, b, bp, v]) => {
      if (!alive) return
      const images = isSupabaseConfigured
        ? await Promise.all(v.map(async (item) => {
          const { data, error } = await supabase.storage.from('vision-board').createSignedUrl(item.storage_path, 3600)
          if (error) throw error
          return { ...item, image_url: data.signedUrl }
        }))
        : v
      if (!alive) return
      setSettings(s[0] || {})
      setDailyLogs(d)
      setActions(a)
      setPixels(p)
      setEntries(e)
      setReviews(r)
      setBooks(b)
      setPosts(bp)
      setVisionItems(images)
    }).catch((error) => notify(`Impossible de charger les données : ${error.message}`))
    return () => { alive = false }
  }, [authReady, session, userId, refreshKey, notify])

  const navigate = (next) => {
    if (next !== window.location.pathname) window.history.pushState({}, '', next)
    setPath(next)
    setMobileOpen(false)
  }
  const persist = async (table, row, conflict = 'id') => {
    try {
      await saveRow(table, { ...row, user_id: userId }, conflict)
      refresh()
      return true
    } catch (error) {
      notify(`Enregistrement impossible : ${error.message}`)
      return false
    }
  }
  const remove = async (table, id) => {
    try {
      if (table === 'vision_items' && isSupabaseConfigured) {
        const item = visionItems.find((entry) => entry.id === id)
        if (item?.storage_path) {
          const { error } = await supabase.storage.from('vision-board').remove([item.storage_path])
          if (error) throw error
        }
      }
      await deleteRow(table, id)
      refresh()
    }
    catch (error) { notify(`Suppression impossible : ${error.message}`) }
  }
  const uploadVision = async (file) => {
    if (!file) return
    if (!isSupabaseConfigured) {
      notify('Configure Supabase pour téléverser tes images.')
      return
    }
    if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) {
      notify('Choisis une image de 8 Mo maximum.')
      return
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
    const pathInBucket = `${userId}/${crypto.randomUUID()}-${safeName}`
    const { error: uploadError } = await supabase.storage.from('vision-board').upload(pathInBucket, file, { upsert: false })
    if (uploadError) { notify(`Téléversement impossible : ${uploadError.message}`); return }
    const saved = await persist('vision_items', { title: file.name.replace(/\.[^.]+$/, ''), image_url: '', storage_path: pathInBucket })
    if (!saved) {
      const { error } = await supabase.storage.from('vision-board').remove([pathInBucket])
      if (error) notify(`Image importée mais nettoyage impossible : ${error.message}`)
    }
  }

  if (!authReady) return <div className="loading-screen"><Flower2 />Un instant, on prépare ton espace…</div>
  if (isSupabaseConfigured && !session) return <AuthScreen />

  const activePage = getPage(path)
  const pageProps = { userId, settings, dailyLogs, actions, pixels, entries, reviews, books, posts, visionItems, persist, remove, refresh, notify, uploadVision, onNavigate: navigate }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <button className="brand" onClick={() => navigate('/')} aria-label="Retour à l’accueil">
        <span className="brand-mark"><Flower2 size={21} /></span><span><strong>la renaissance</strong><small>DOUCE · 2027</small></span>
      </button>
      <div className="sidebar-navigation"><div className="nav-caption">MON ESPACE</div>
      <nav className="side-nav">{navItems.map(({ path: destination, label, icon: Icon }) =>
        <button key={destination} className={`nav-link ${path === destination ? 'active' : ''}`} onClick={() => navigate(destination)}>
          <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{path === destination && <span className="nav-dot" />}
        </button>)}</nav></div>
      <div className="sidebar-bottom">
        <div className="sidebar-note"><span className="note-sparkle">✳</span><p>Tu n’as pas besoin d’aller vite. Tu as juste besoin de continuer.</p><small>Un jour à la fois ♡</small></div>
        {isSupabaseConfigured && <button className="nav-link logout-link" onClick={() => supabase.auth.signOut()}><LogOut size={17} />Se déconnecter</button>}
        <div className="profile"><div className="avatar">{session?.user?.email?.[0]?.toUpperCase() || 'E'}</div><div><strong>{session?.user?.email?.split('@')[0] || 'Mon espace doux'}</strong><small className="profile-email" title={session?.user?.email}>{session?.user?.email || (isSupabaseConfigured ? 'Espace synchronisé' : 'Espace personnel')}</small></div><button className="icon-button" title={dark ? 'Passer en mode clair' : 'Passer en mode sombre'} onClick={() => setDark((value) => !value)}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button></div>
      </div>
    </aside>
    {mobileOpen && <button aria-label="Fermer le menu" className="mobile-scrim" onClick={() => setMobileOpen(false)} />}
    <main className="main-content">
      <header className="topbar"><button className="mobile-menu icon-button" onClick={() => setMobileOpen(true)} aria-label="Ouvrir le menu"><Menu /></button><div className="breadcrumb">Mon espace <ChevronRight size={14} /> <span>{activePage.label}</span></div><div className="topbar-right"><span className="date-chip">{formatDate()}</span><button className="icon-button theme-top" onClick={() => setDark((value) => !value)} aria-label="Changer le thème">{dark ? <Sun size={18} /> : <Moon size={18} />}</button><div className="avatar avatar-small">{session?.user?.email?.[0]?.toUpperCase() || 'E'}</div></div></header>
      {!isSupabaseConfigured && <div className="demo-banner"><Cloud size={14} /> Aperçu local · Configure <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> pour synchroniser tes données.</div>}
      <div className="page-container"><PageRouter page={path} {...pageProps} /></div>
      <footer className="footer">Fait avec douceur, pour toi <Heart size={12} fill="currentColor" /> · 2027</footer>
    </main>
    <nav className="bottom-nav">{navItems.slice(0, 5).map(({ path: destination, label, icon: Icon }) => <button key={destination} className={path === destination ? 'active' : ''} onClick={() => navigate(destination)}><Icon size={19} /><span>{label === 'Accueil' ? 'Accueil' : label.split(' ')[0]}</span></button>)}<button onClick={() => setMobileOpen(true)}><MoreHorizontal size={19} /><span>Plus</span></button></nav>
    {toast && <div role="status" className="toast"><CheckCircle2 size={17} />{toast}</div>}
  </div>
}

function AuthScreen() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    const result = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password })
    setBusy(false)
    if (result.error) setMessage(result.error.message)
    else if (mode === 'signup' && !result.data.session) setMessage('Vérifie ta boîte mail pour confirmer ton inscription.')
  }
  return <div className="auth-screen"><div className="auth-card"><span className="brand-mark"><Flower2 size={23} /></span><div className="eyebrow">TON ESPACE PERSONNEL</div><h1>Vision board</h1><p>Un espace à toi, pour prendre soin de tes rêves et avancer à ton rythme.</p><form onSubmit={submit}><label>Adresse e-mail<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="toi@exemple.fr" /></label><label>Mot de passe<input required type="password" minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="6 caractères minimum" /></label><button className="button-primary auth-submit" disabled={busy}>{busy ? 'Un instant…' : mode === 'login' ? 'Me connecter' : 'Créer mon compte'}<ArrowRight size={16} /></button></form>{message && <p className="auth-message" role="status">{message}</p>}<button className="text-button auth-toggle" onClick={() => { setMessage(''); setMode(mode === 'login' ? 'signup' : 'login') }}>{mode === 'login' ? 'Pas encore de compte ? Créer un compte' : 'Déjà un compte ? Me connecter'}</button><small className="auth-caption">Tes données restent privées et accessibles uniquement par toi.</small></div></div>
}

function PageRouter({ page, ...props }) {
  switch (page) {
    case '/vision': return <VisionPage {...props} />
    case '/actions': return <ActionsPage {...props} />
    case '/pixels': return <PixelsPage {...props} />
    case '/mois': return <MonthPage {...props} />
    case '/tirelire': return <PiggyPage {...props} />
    case '/bilans': return <ReviewsPage {...props} />
    case '/lecture': return <BooksPage {...props} />
    case '/booksta': return <BookstaPage {...props} />
    default: return <HomePage {...props} />
  }
}

function HomePage({ dailyLogs, settings, persist, onNavigate }) {
  const [editing, setEditing] = useState(false)
  const [content, setContent] = useState({ ...defaultHomeContent, ...(settings.home_content || {}) })
  const [rituals, setRituals] = useState(settings.daily_habits?.length ? settings.daily_habits : defaultHabits)
  const [newRitual, setNewRitual] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    setContent({ ...defaultHomeContent, ...(settings.home_content || {}) })
    setRituals(settings.daily_habits?.length ? settings.daily_habits : defaultHabits)
  }, [settings.home_content, settings.daily_habits])
  const todaysLog = dailyLogs.find((row) => row.log_date === today) || {}
  const checked = todaysLog.habits || {}
  const doneCount = rituals.filter((habit, index) => checked[habit] || checked[index]).length
  const toggleHabit = async (habit, index) => {
    setSaving(true)
    await persist('daily_logs', { log_date: today, habits: { ...checked, [habit]: !(checked[habit] || checked[index]) } }, 'user_id,log_date')
    setSaving(false)
  }
  const saveHome = async () => {
    setSaving(true)
    const ok = await persist('user_settings', { ...settings, home_content: content, daily_habits: rituals }, 'user_id')
    setSaving(false)
    if (ok) setEditing(false)
  }
  const updateWord = (index, value) => setContent((current) => {
    const words = [...(current.compassWords || defaultHomeContent.compassWords)]
    words[index] = value
    return { ...current, compassWords: words }
  })
  const addRitual = (event) => {
    event.preventDefault()
    const value = newRitual.trim()
    if (!value || rituals.includes(value)) return
    setRituals((current) => [...current, value])
    setNewRitual('')
  }
  return <div className="page-stack">
    {editing && <div className="home-edit-toolbar"><span>Modifie tes contenus puis enregistre.</span><button className="button-primary" onClick={saveHome} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer les modifications'}</button></div>}
    <section className="welcome-banner"><div className="welcome-copy"><div className="eyebrow">{new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }).format(new Date()).toUpperCase()} · UN NOUVEAU DÉPART</div>{editing ? <input className="editable-input compass-title-input" aria-label="Titre de ma boussole" value={content.compassTitle} onChange={(event) => setContent({ ...content, compassTitle: event.target.value })} /> : <h1>{content.compassTitle.split(' ').slice(0, -2).join(' ')}<br /><em>{content.compassTitle.split(' ').slice(-2).join(' ')}</em></h1>}<div className="motto">{(content.compassWords || defaultHomeContent.compassWords).map((word, index) => <span className="motto-item" key={index}>{editing ? <input className="editable-input" aria-label={`Mot de ma boussole ${index + 1}`} value={word} onChange={(event) => updateWord(index, event.target.value)} /> : word}{index < 2 && <i />}</span>)}</div>{editing ? <textarea className="editable-input compass-phrase-input" aria-label="Phrase de ma boussole" value={content.compassPhrase} onChange={(event) => setContent({ ...content, compassPhrase: event.target.value })} /> : <p>{content.compassPhrase}</p>}</div><div className="welcome-art"><div className="sun-art"><span>✳</span></div><div className="art-leaf leaf-one">⌁</div><div className="art-leaf leaf-two">⌁</div><div className="art-caption">un jour à la fois</div></div><span className="banner-flower">✳</span><button className="icon-button home-edit-button" aria-label={editing ? 'Arrêter la modification' : 'Modifier le contenu de l’accueil'} title="Modifier le contenu de l’accueil" onClick={() => setEditing((value) => !value)}>{editing ? <X size={16} /> : <Pencil size={15} />}</button></section>
    <div className="home-grid">
      <Panel className="habits-panel"><div className="panel-heading"><div><div className="eyebrow">MES PETITS RITUELS</div><h2>Pour aujourd’hui</h2></div><span className="count-pill">{doneCount} / {rituals.length}</span></div><p className="muted">Chaque petit geste compte, même le plus simple.</p><div className="habit-list">{rituals.map((habit, index) => <div key={`${habit}-${index}`} className="habit-row-wrap"><button className={`habit-row ${checked[habit] || checked[index] ? 'checked' : ''}`} onClick={() => toggleHabit(habit, index)} disabled={saving}><span className="check-circle">{(checked[habit] || checked[index]) && <Check size={14} />}</span><span>{habit}</span></button>{editing && <><input className="editable-input ritual-edit-input" aria-label={`Modifier ${habit}`} value={habit} onChange={(event) => setRituals((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} /><button className="icon-button" onClick={() => setRituals((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Supprimer ${habit}`}><Trash2 size={14} /></button></>}</div>)}</div>{editing && <form className="inline-form ritual-add-form" onSubmit={addRitual}><input className="editable-input" value={newRitual} onChange={(event) => setNewRitual(event.target.value)} placeholder="Ajouter un rituel" /><button className="icon-button" aria-label="Ajouter un rituel"><Plus size={16} /></button></form>}<div className="habit-progress"><div><span>Mon rythme doux</span><strong>{rituals.length ? Math.round(doneCount / rituals.length * 100) : 0}%</strong></div><div className="progress-track"><i style={{ width: `${rituals.length ? doneCount / rituals.length * 100 : 0}%` }} /></div></div></Panel>
      <div className="home-side"><div className="quarter-card"><div className="quarter-main"><div className="quarter-top"><span className="quarter-tag">MON CAP · T1 2027</span><ArrowUpRight size={17} /></div><span className="quarter-emoji">✧</span>{editing ? <><input className="editable-input" aria-label="Titre de mon cap T1" value={content.quarterTitle} onChange={(event) => setContent({ ...content, quarterTitle: event.target.value })} /><input className="editable-input" aria-label="Date de mon cap T1" value={content.quarterDate} onChange={(event) => setContent({ ...content, quarterDate: event.target.value })} /><input className="editable-input" aria-label="Lien de mon cap" value={content.quarterLink} onChange={(event) => setContent({ ...content, quarterLink: event.target.value })} /></> : <><h3>{content.quarterTitle}</h3><p>{content.quarterDate}</p><button className="quarter-link" onClick={() => onNavigate('/actions')}>{content.quarterLink} <ArrowRight size={14} /></button></>}</div></div><Panel className="affirmation-card"><span className="quote-mark">“</span><div className="eyebrow">MON AFFIRMATION DU JOUR</div>{editing ? <textarea className="editable-input" aria-label="Mon affirmation du jour" value={content.affirmation} onChange={(event) => setContent({ ...content, affirmation: event.target.value })} /> : <p>{content.affirmation}</p>}<span className="affirmation-flower">✳</span></Panel></div>
    </div>
    <div className="home-bottom"><Panel className="pillars-mini"><div className="panel-heading"><div><div className="eyebrow">MA VIE, EN ÉQUILIBRE</div><h2>Mes 8 piliers</h2></div><button className="text-button" onClick={() => onNavigate('/bilans')}>Faire le point <ArrowRight size={14} /></button></div><div className="pillar-dots">{pillars.map((item, index) => <div key={item}><span style={{ background: ['#8A9A86', '#D4AF72', '#C87D65', '#9BAE9F', '#D1A888', '#94A9A4', '#D5C292', '#C68D78'][index] }}>{index + 1}</span><small>{item}</small></div>)}</div></Panel><Panel className="gentle-note"><span>☕</span><div><strong>Un rappel tout doux</strong><p>Tu peux ralentir sans renoncer.</p></div><ArrowDownRight size={18} /></Panel></div>
  </div>
}

function VisionPage({ visionItems, uploadVision, persist, remove }) {
  const [busy, setBusy] = useState(false)
  const handleFile = async (event) => {
    const files = Array.from(event.target.files || [])
    setBusy(true)
    for (const file of files) await uploadVision(file)
    setBusy(false)
    event.target.value = ''
  }
  return <div className="page-stack"><SectionTitle eyebrow="IMAGINER · RESSENTIR · CRÉER" title="Mon vision board" text="Une collection d’images pour me rappeler la vie que je veux cultiver." action={<label className="button-primary upload-button"><ImagePlus size={16} />{busy ? 'Import…' : 'Ajouter des photos'}<input type="file" accept="image/*" multiple onChange={handleFile} hidden /></label>} />
    <div className="vision-grid">{visionItems.map((item) => <VisionTile key={item.id} item={item} persist={persist} remove={remove} />)}<label className="vision-add"><input type="file" accept="image/*" multiple onChange={handleFile} hidden /><span><ImagePlus size={22} /></span><strong>{busy ? 'Import en cours…' : 'Une image qui m’inspire'}</strong><small>Ajouter depuis mon appareil</small></label></div>
    <div className="vision-lower"><Panel><div className="panel-heading"><div><div className="eyebrow">CE QUI COMPTE POUR MOI</div><h2>Mes 8 piliers de vie</h2></div></div><div className="pillar-grid">{pillars.map((item, index) => <div className="pillar-card" key={item}><span>{['☀', '♡', '⌂', '✧', '◈', '❀', '✎', '☕'][index]}</span><strong>{item}</strong><small>Pilier 0{index + 1}</small></div>)}</div></Panel><Panel className="affirmations-panel"><div className="eyebrow">À ME RAPPELER</div><h2>Mes mots doux</h2><div className="affirmation-list">{affirmations.map((text, index) => <div key={text}><span>0{index + 1}</span><p>{text}</p></div>)}</div></Panel></div>
  </div>
}

function VisionTile({ item, persist, remove }) {
  const [title, setTitle] = useState(item.title || '')
  useEffect(() => setTitle(item.title || ''), [item.title])
  return <div className="vision-tile">
    <img src={item.image_url} alt={title || 'Image de mon vision board'} />
    <div className="vision-overlay"><input aria-label="Modifier la légende de l’image" value={title} placeholder="Ajouter une légende" onChange={(event) => setTitle(event.target.value)} onBlur={() => title !== (item.title || '') && persist('vision_items', { ...item, title })} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} /><button className="icon-button" onClick={() => remove('vision_items', item.id)} aria-label="Supprimer l’image"><Trash2 size={15} /></button></div>
  </div>
}

function ActionsPage({ actions, persist, remove, notify }) {
  const [tab, setTab] = useState('mandala')
  const [newBingo, setNewBingo] = useState('')
  const [editingCell, setEditingCell] = useState(null)
  const [cellTitle, setCellTitle] = useState('')
  const saveAction = async (category, position, title, completed) => {
    const old = actions.find((item) => item.category === category && item.position === position && item.kind === 'mandala')
    await persist('action_items', { ...(old || {}), kind: 'mandala', category, position, title, completed }, 'user_id,kind,category,position')
  }
  const addBingo = async (event) => {
    event.preventDefault()
    if (!newBingo.trim()) return
    const ok = await persist('action_items', { kind: 'bingo', category: 'Bingo 2027', title: newBingo.trim(), completed: false })
    if (ok) { setNewBingo(''); notify('Un nouveau rêve ajouté à ta grille ✨') }
  }
  const bingoItems = actions.filter((item) => item.kind === 'bingo')
  return <div className="page-stack"><SectionTitle eyebrow="PETITS PAS · GRANDS RÊVES" title="Mon action board" text="Mes envies deviennent des actions, une case à la fois." />
    <div className="tab-switch"><button className={tab === 'mandala' ? 'selected' : ''} onClick={() => setTab('mandala')}><Target size={16} /> Mandala chart</button><button className={tab === 'bingo' ? 'selected' : ''} onClick={() => setTab('bingo')}><Sparkles size={16} /> Bingo 2027 <span>{bingoItems.length}</span></button></div>
    {tab === 'mandala' ? <div className="mandala-grid">{mandalas.map((chart, chartIndex) => {
      const chartItems = actions.filter((item) => item.kind === 'mandala' && item.category === chart.key)
      return <Panel className="mandala-panel" key={chart.key}><div className="mandala-title"><span className="mandala-number">0{chartIndex + 1}</span><div><div className="eyebrow">MON PILIER</div><h2>{chart.key}</h2></div><Settings2 size={16} /></div><div className="mandala-grid-nine">{Array.from({ length: 9 }, (_, cell) => {
        const position = cell < 4 ? cell : cell - 1
        const old = chartItems.find((item) => item.position === position)
        const center = cell === 4
        const title = center ? chart.center : old ? old.title : chart.ring[position]
        if (center) return <button key={cell} className="mandala-cell mandala-center" onClick={() => notify(`Mon cap : ${chart.center}`)}>{title}</button>
        const cellKey = `${chart.key}:${position}`
        return <div key={cell} className={`mandala-cell-wrap ${old?.completed ? 'cell-done' : ''}`}>{editingCell === cellKey ? <div className="mandala-edit"><input autoFocus value={cellTitle} onChange={(event) => setCellTitle(event.target.value)} aria-label="Modifier une action" /><button className="icon-button" aria-label="Enregistrer l’action" onClick={() => { saveAction(chart.key, position, cellTitle.trim(), Boolean(old?.completed)); setEditingCell(null) }}><Check size={14} /></button><button className="icon-button" aria-label="Supprimer l’action" onClick={() => { saveAction(chart.key, position, '', false); setEditingCell(null) }}><Trash2 size={14} /></button></div> : <><button className={`mandala-cell ${old?.completed ? 'cell-done' : ''}`} onClick={() => saveAction(chart.key, position, title, !old?.completed)} title="Cliquer pour cocher / décocher">{old?.completed ? <Check size={13} /> : <span className="cell-dot" />}{title || 'Ajouter une action'}</button><button className="mandala-edit-button" aria-label="Modifier cette action" onClick={() => { setEditingCell(cellKey); setCellTitle(title) }}><Pencil size={12} /></button></>}</div>
      })}</div><p className="mandala-hint">Clique sur une case quand tu l’as réalisée.</p></Panel>
    })}</div> : <Panel className="bingo-panel"><div className="bingo-intro"><span className="bingo-illustration">✳</span><div><div className="eyebrow">2027, JE T’ATTENDS</div><h2>Mon bingo de l’année</h2><p>Les projets qui rendront cette année mémorable.</p></div></div><form className="inline-form bingo-form" onSubmit={addBingo}><input value={newBingo} onChange={(event) => setNewBingo(event.target.value)} placeholder="Un rêve, une aventure, un petit défi…" /><button className="button-primary"><Plus size={16} />Ajouter une case</button></form>{bingoItems.length ? <div className="bingo-grid">{bingoItems.map((item) => <EditableBingo key={item.id} item={item} persist={persist} remove={remove} />)}</div> : <EmptyState icon={Sparkles} title="Ton bingo commence ici" text="Ajoute une première envie et regarde ta grille se remplir." />}</Panel>}
  </div>
}

function EditableBingo({ item, persist, remove }) {
  const [title, setTitle] = useState(item.title)
  useEffect(() => setTitle(item.title), [item.title])
  return <div className={`bingo-cell ${item.completed ? 'bingo-done' : ''}`}>
    <button className="bingo-check" onClick={() => persist('action_items', { ...item, completed: !item.completed })}>{item.completed && <Check size={15} />}</button>
    <input className="bingo-title-input" aria-label="Modifier cette case du bingo" value={title} onChange={(event) => setTitle(event.target.value)} onBlur={() => title !== item.title && persist('action_items', { ...item, title })} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} />
    <button className="icon-button delete-mini" onClick={() => remove('action_items', item.id)} aria-label="Supprimer"><X size={14} /></button>
  </div>
}

function PixelsPage({ pixels, settings, persist, notify, remove }) {
  const [active, setActive] = useState('humeur')
  const year = 2027
  const paletteMap = settings.pixel_palettes || colorsDefault
  const activeType = pixelTypes.find((type) => type.id === active) || pixelTypes[0]
  const updateCell = async (day) => {
    const date = `${year}-${String(Math.floor((day - 1) / 31) + 1).padStart(2, '0')}-${String(((day - 1) % 31) + 1).padStart(2, '0')}`
    const existing = pixels.find((item) => item.category === active && item.entry_date === date)
    if (existing?.value >= activeType.colors.length) {
      await remove('pixel_entries', existing.id)
      return
    }
    const next = ((existing?.value || 0) % activeType.colors.length) + 1
    await persist('pixel_entries', { ...(existing || {}), category: active, entry_date: date, value: next }, 'user_id,category,entry_date')
  }
  const updateColor = (colorIndex, color) => {
    const next = { ...paletteMap, [active]: [...(paletteMap[active] || activeType.colors)] }
    next[active][colorIndex] = color
    persist('user_settings', { ...settings, user_id: undefined, pixel_palettes: next }, 'user_id').then((ok) => {
      if (ok) notify('Palette mise à jour ✨')
    })
  }
  const monthNames = Array.from({ length: 12 }, (_, month) => new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(new Date(2027, month, 1)).replace('.', ''))
  const lookupValue = (month, day) => {
    if (day > new Date(year, month + 1, 0).getDate()) return null
    const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return pixels.find((item) => item.category === active && item.entry_date === date)?.value || 0
  }
  return <div className="page-stack"><SectionTitle eyebrow="UNE ANNÉE, UN PETIT CARRÉ À LA FOIS" title="Mon année en couleurs" text="Une trace toute simple de mon année 2027." />
    <div className="pixel-tabs">{pixelTypes.map((type) => <button key={type.id} className={active === type.id ? 'selected' : ''} onClick={() => setActive(type.id)}><span>{type.icon}</span>{type.title}</button>)}</div>
    <Panel className="pixel-panel"><div className="pixel-header"><div><div className="eyebrow">MON CALENDRIER 2027</div><h2>{activeType.icon} {activeType.title}</h2></div><div className="year-pill">2027 <ChevronDown size={14} /></div></div><div className="pixel-calendar"><div className="pixel-months">{monthNames.map((month) => <span key={month}>{month}</span>)}</div><div className="pixel-grid">{Array.from({ length: 31 }, (_, dayIndex) => <div className="pixel-row" key={dayIndex}><span className="pixel-day-number">{dayIndex + 1}</span>{Array.from({ length: 12 }, (_, month) => {
      const value = lookupValue(month, dayIndex + 1)
      const color = value ? (paletteMap[active] || activeType.colors)[value - 1] : undefined
      return <button key={month} className={`pixel-cell ${value ? 'filled' : ''}`} disabled={value === null} style={color ? { backgroundColor: color } : undefined} onClick={() => updateCell((month * 31) + dayIndex + 1)} title={`${dayIndex + 1} ${monthNames[month]} · cliquer pour changer la valeur ou effacer après le dernier niveau`} />
    })}</div>)}</div></div><div className="pixel-bottom"><div className="pixel-legend"><strong>Ma légende</strong>{activeType.labels.map((label, index) => <label key={label}><input aria-label={`Couleur : ${label}`} type="color" value={(paletteMap[active] || activeType.colors)[index]} onChange={(event) => updateColor(index, event.target.value)} /><span>{label}</span></label>)}</div><div className="pixel-tip"><Sparkles size={16} /><span>Choisis une couleur pour chaque journée — ta légende est personnalisable et sauvegardée automatiquement.</span></div></div></Panel>
  </div>
}

function MonthPage({ dailyLogs, settings, persist, notify }) {
  const monthlyHabits = settings.daily_habits?.length ? settings.daily_habits : defaultHabits
  const [month, setMonth] = useState(new Date().getMonth())
  const monthName = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(new Date(2027, month, 1))
  const daysInMonth = new Date(2027, month + 1, 0).getDate()
  const [selectedHabit, setSelectedHabit] = useState(monthlyHabits[0])
  useEffect(() => {
    if (!monthlyHabits.includes(selectedHabit)) setSelectedHabit(monthlyHabits[0])
  }, [monthlyHabits, selectedHabit])
  const trackerColors = settings.tracker_colors?.length === monthlyHabits.length
    ? settings.tracker_colors
    : monthlyHabits.map((_, index) => ['#8A9A86', '#C87D65', '#D4AF72', '#96AAA0', '#BA9C84', '#90A3B7'][index % 6])
  const changeColor = (index, color) => {
    const next = [...trackerColors]
    next[index] = color
    persist('user_settings', { ...settings, user_id: undefined, tracker_colors: next }, 'user_id').then((ok) => {
      if (ok) notify('Couleur enregistrée')
    })
  }
  const toggle = async (day) => {
    const date = `2027-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    const row = dailyLogs.find((item) => item.log_date === date) || {}
    const tracker = { ...(row.tracker || {}), [selectedHabit]: !(row.tracker || {})[selectedHabit] }
    await persist('daily_logs', { ...row, log_date: date, tracker }, 'user_id,log_date')
  }
  const monthPrefix = `2027-${String(month + 1).padStart(2, '0')}-`
  const completedDays = dailyLogs.filter((row) => row.log_date?.startsWith(monthPrefix) && row.tracker?.[selectedHabit]).length
  return   <div className="page-stack"><SectionTitle eyebrow="MES HABITUDES, SANS PRESSION" title="Mon suivi mensuel" text="La régularité n’a pas besoin d’être parfaite pour être précieuse." action={<div className="month-picker"><button disabled={month === 0} onClick={() => setMonth((value) => value - 1)} aria-label="Mois précédent"><ChevronLeft size={15} /></button><span>{monthName}</span><button disabled={month === 11} onClick={() => setMonth((value) => value + 1)} aria-label="Mois suivant"><ChevronRight size={15} /></button></div>} />
    <Panel className="tracker-panel"><div className="tracker-layout"><div className="tracker-habits"><div className="eyebrow">MES HABITUDES</div>{monthlyHabits.map((habit, index) => <button key={habit} className={`tracker-habit ${selectedHabit === habit ? 'selected' : ''}`} onClick={() => setSelectedHabit(habit)}><span className="tracker-color-dot" style={{ background: trackerColors[index] }} />{habit}<span className="habit-count">{dailyLogs.filter((row) => row.log_date?.startsWith(monthPrefix) && row.tracker?.[habit]).length}</span></button>)}</div><div className="tracker-calendar-wrap"><div className="tracker-calendar-title"><div><h2>{selectedHabit}</h2><p>{completedDays} petits pas ce mois-ci</p></div><span className="tracker-percent">{Math.round(completedDays / daysInMonth * 100)}%</span></div><div className="tracker-calendar">{Array.from({ length: daysInMonth }, (_, index) => {
      const day = index + 1
      const date = `2027-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const active = Boolean(dailyLogs.find((row) => row.log_date === date)?.tracker?.[selectedHabit])
      return <button key={day} className={`tracker-day ${active ? 'done' : ''}`} style={active ? { backgroundColor: trackerColors[monthlyHabits.indexOf(selectedHabit)] } : {}} onClick={() => toggle(day)}><small>{['D', 'L', 'M', 'M', 'J', 'V', 'S'][new Date(2027, month, day).getDay()]}</small><span>{day}</span>{active && <Check size={11} />}</button>
    })}</div><div className="tracker-customize"><Settings2 size={15} /><strong>Personnaliser mes couleurs</strong>{monthlyHabits.map((habit, index) => <label title={habit} key={habit}><input aria-label={`Couleur de ${habit}`} type="color" value={trackerColors[index]} onChange={(event) => changeColor(index, event.target.value)} /></label>)}</div></div></div></Panel><p className="soft-footnote"><Heart size={14} /> Une case vide n’est pas un échec. Demain est une autre occasion.</p>
  </div>
}

function PiggyPage({ entries, persist, remove }) {
  const [amount, setAmount] = useState('')
  const [label, setLabel] = useState('')
  const total = entries.reduce((sum, entry) => sum + Number(entry.amount || 0), 0)
  const goal = 1500
  const progress = Math.min(total / goal * 100, 100)
  const fastFood = () => persist('piggy_bank_entries', { amount: 22, label: 'Fast-Food évité', entry_date: today })
  const addEntry = async (event) => {
    event.preventDefault()
    const value = Number(amount)
    if (!value || value < 0) return
    if (await persist('piggy_bank_entries', { amount: value, label: label.trim() || 'Épargne', entry_date: today })) {
      setAmount('')
      setLabel('')
    }
  }
  return <div className="page-stack"><SectionTitle eyebrow="CHAQUE PETIT CHOIX COMPTE" title="Ma tirelire & mes économies" text="Un objectif à la fois, pour alléger mes finances avec douceur." />
    <div className="piggy-grid"><Panel className="savings-card"><div className="savings-top"><div><div className="eyebrow">MON OBJECTIF 2027</div><h2>Zéro Fast-Food</h2><p>Chaque repas maison nourrit aussi mes projets.</p></div><div className="piggy-icon">🐷</div></div><div className="savings-amount"><strong>{total.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}<span> €</span></strong><small>économisés sur <b>{goal.toLocaleString('fr-FR')} €</b></small></div><div className="savings-meter"><div className="progress-track"><i style={{ width: `${progress}%` }} /></div><div><span>0 €</span><strong>{progress.toFixed(0)} %</strong><span>1 500 €</span></div></div><button className="fastfood-button" onClick={fastFood}><Plus size={18} /> +22 € Fast-Food évité</button><p className="savings-caption"><Sparkles size={14} /> Un repas fait maison = 22 € de plus pour moi.</p></Panel><Panel className="entry-card"><div className="eyebrow">AJOUTER À MA TIRELIRE</div><h2>Un autre petit dépôt</h2><form className="entry-form" onSubmit={addEntry}><label>Montant (€)<input type="number" min="0.01" step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Ex. 15" /></label><label>Pour quoi ?<input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Ex. Vente d’un livre" /></label><button className="button-primary"><Plus size={16} />Ajouter l’épargne</button></form><div className="saving-sprig">✳</div></Panel></div><Panel className="transactions-panel"><div className="panel-heading"><div><div className="eyebrow">MES PETITES VICTOIRES</div><h2>Historique de ma tirelire</h2></div><span className="count-pill">{entries.length} dépôts</span></div>{entries.length ? <div className="transaction-list">{entries.map((entry) => <EditableTransaction key={entry.id} entry={entry} persist={persist} remove={remove} />)}</div> : <EmptyState icon={Wallet} title="Ta première économie t’attend" text="Même 1 € est un joli premier pas vers ton objectif." />}</Panel>
  </div>
}

function EditableTransaction({ entry, persist, remove }) {
  const [editing, setEditing] = useState(false)
  const [amount, setAmount] = useState(String(entry.amount))
  const [label, setLabel] = useState(entry.label || '')
  const save = async () => {
    const value = Number(amount)
    if (value > 0 && await persist('piggy_bank_entries', { ...entry, amount: value, label: label.trim() || 'Épargne' })) setEditing(false)
  }
  return <div className="transaction-row"><span className="transaction-icon"><Wallet size={16} /></span><div>{editing ? <><input className="transaction-edit-input" aria-label="Modifier le libellé" value={label} onChange={(event) => setLabel(event.target.value)} /><input className="transaction-edit-input" aria-label="Modifier le montant" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></> : <><strong>{entry.label || 'Épargne ajoutée'}</strong><small>{entry.entry_date || new Date(entry.created_at).toLocaleDateString('fr-FR')}</small></>}</div>{editing ? <button className="icon-button" onClick={save} aria-label="Enregistrer le dépôt"><Check size={15} /></button> : <><b>+{Number(entry.amount).toLocaleString('fr-FR')} €</b><button className="icon-button" onClick={() => setEditing(true)} aria-label="Modifier le dépôt"><Pencil size={14} /></button></>}<button className="icon-button" onClick={() => remove('piggy_bank_entries', entry.id)} aria-label="Supprimer le dépôt"><Trash2 size={15} /></button></div>
}

const reviewTypes = [{ id: 'weekly', label: 'Hebdomadaire', sub: 'Dimanche soir' }, { id: 'monthly', label: 'Mensuel', sub: 'À la fin du mois' }, { id: 'quarterly', label: 'Trimestriel', sub: 'À chaque nouveau cap' }]
function ReviewsPage({ reviews, persist, remove }) {
  const [reviewType, setReviewType] = useState('weekly')
  const [scores, setScores] = useState({})
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [editingReviewId, setEditingReviewId] = useState(null)
  const latest = reviews.find((review) => review.review_type === reviewType)
  const saveReview = async (event) => {
    event.preventDefault()
    setSaving(true)
    const completeScores = Object.fromEntries(pillars.map((pillar) => [pillar, Number(scores[pillar] ?? latest?.scores?.[pillar] ?? 5)]))
    const reviewToSave = reviews.find((review) => review.id === editingReviewId)
    const ok = await persist('reviews', { ...(reviewToSave || {}), review_type: reviewType, review_date: reviewToSave?.review_date || today, scores: completeScores, notes: note.trim() })
    setSaving(false)
    if (ok) { setNote(''); setScores({}); setEditingReviewId(null) }
  }
  return <div className="page-stack"><SectionTitle eyebrow="PRENDRE LE TEMPS DE REGARDER LE CHEMIN" title="Mes bilans tout doux" text="Je m’arrête un instant, j’écoute et je célèbre ce qui a déjà grandi." />
    <div className="tab-switch review-tabs">{reviewTypes.map(({ id, label, sub }) => <button key={id} className={reviewType === id ? 'selected' : ''} onClick={() => setReviewType(id)}><span><b>{label}</b><small>{sub}</small></span></button>)}</div>
    <form className="review-layout" onSubmit={saveReview}><Panel className="wheel-panel"><div className="panel-heading"><div><div className="eyebrow">MA ROUE DE VIE</div><h2>Comment je me sens ?</h2></div><span className="scale-note">1 = à nourrir · 10 = épanouie</span></div><div className="wheel-list">{pillars.map((pillar) => <label className="wheel-row" key={pillar}><span>{pillar}</span><div className="score-buttons">{Array.from({ length: 10 }, (_, index) => <button type="button" key={index} className={Number(scores[pillar] ?? latest?.scores?.[pillar] ?? 5) === index + 1 ? 'score-selected' : ''} onClick={() => setScores({ ...scores, [pillar]: index + 1 })} aria-label={`${pillar} : ${index + 1} sur 10`}>{index + 1}</button>)}</div></label>)}</div><div className="wheel-average"><span>Ma note moyenne</span><strong>{(pillars.reduce((sum, pillar) => sum + Number(scores[pillar] ?? latest?.scores?.[pillar] ?? 5), 0) / pillars.length).toFixed(1)}<small> / 10</small></strong></div></Panel><Panel className="review-reflection"><div className="eyebrow">MON ESPACE DE RÉFLEXION</div><h2>{editingReviewId ? 'Modifier mon bilan' : 'Quelques mots pour moi'}</h2><p>Qu’est-ce qui m’a fait du bien ? De quoi suis-je fière ? Qu’ai-je envie d’ajuster ?</p><textarea value={note} onChange={(event) => setNote(event.target.value)} rows={8} placeholder="Je peux écrire librement, sans jugement…" /><button className="button-primary review-save" disabled={saving}>{saving ? 'Enregistrement…' : editingReviewId ? 'Enregistrer les modifications' : 'Enregistrer mon bilan'}<ArrowRight size={16} /></button><div className="reflection-tip"><Feather size={16} /><span>Un bilan n’est pas une note. C’est une façon de prendre soin de soi.</span></div></Panel></form>
    <Panel className="past-reviews"><div className="panel-heading"><div><div className="eyebrow">MON CHEMIN</div><h2>Bilans précédents</h2></div></div>{reviews.length ? <div className="review-history">{reviews.map((review) => <div key={review.id}><span className="review-history-icon"><Feather size={16} /></span><div><strong>{reviewTypes.find((item) => item.id === review.review_type)?.label || review.review_type}</strong><small>{review.review_date}</small></div><p>{review.notes || 'Mon bilan de la période'}</p><button className="icon-button" onClick={() => { setEditingReviewId(review.id); setReviewType(review.review_type); setNote(review.notes || ''); setScores(review.scores || {}) }} aria-label="Modifier le bilan"><Pencil size={14} /></button><button className="icon-button" onClick={() => remove('reviews', review.id)} aria-label="Supprimer le bilan"><Trash2 size={15} /></button></div>)}</div> : <EmptyState icon={Feather} title="Ton histoire commence ici" text="Tes bilans enregistrés apparaîtront dans cet espace." />}</Panel>
  </div>
}

function BooksPage({ books, persist, remove }) {
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [filter, setFilter] = useState('Tous')
  const addBook = async (event) => {
    event.preventDefault()
    if (!title.trim()) return
    if (await persist('books', { title: title.trim(), author: author.trim(), status: 'À lire', priority_2027: false })) {
      setTitle('')
      setAuthor('')
    }
  }
  const statuses = ['Tous', 'À lire', 'En cours', 'Lu']
  const filtered = books.filter((book) => filter === 'Tous' || book.status === filter)
  const counts = Object.fromEntries(statuses.slice(1).map((status) => [status, books.filter((book) => book.status === status).length]))
  return <div className="page-stack"><SectionTitle eyebrow="MA PETITE BIBLIOTHÈQUE" title="Ma pile à lire" text="Des histoires à découvrir, sans ordre imposé ni course à finir." action={<span className="book-total"><BookOpen size={16} />{books.length} livre{books.length > 1 ? 's' : ''}</span>} />
    <Panel className="add-book-panel"><div className="add-book-copy"><span className="add-book-icon"><BookHeart size={19} /></span><div><strong>Un nouveau livre à accueillir ?</strong><small>Ajoute-le à ta pile à lire.</small></div></div><form className="inline-form book-form" onSubmit={addBook}><input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Titre du livre" /><input value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="Auteur·ice" /><button className="button-primary"><Plus size={16} />Ajouter</button></form></Panel>
    <div className="book-summary">{statuses.slice(1).map((status, index) => <button key={status} className={`book-stat ${filter === status ? 'selected' : ''}`} onClick={() => setFilter(filter === status ? 'Tous' : status)}><span className={`book-stat-dot dot-${index}`} /><span><strong>{counts[status]}</strong><small>{status}</small></span></button>)}</div>
    <div className="book-filters">{statuses.map((status) => <button key={status} className={filter === status ? 'selected' : ''} onClick={() => setFilter(status)}>{status}{status !== 'Tous' && <span>{counts[status]}</span>}</button>)}</div>
    {filtered.length ? <div className="book-grid">{filtered.map((book) => <BookCard key={book.id} book={book} persist={persist} remove={remove} />)}</div> : <Panel><EmptyState icon={BookOpen} title="Un peu de place pour de nouvelles histoires" text="Ajoute un livre ou choisis un autre statut pour retrouver ta pile." /></Panel>}
  </div>
}

function BookCard({ book, persist, remove }) {
  const next = { 'À lire': 'En cours', 'En cours': 'Lu', 'Lu': 'À lire' }
  const [expanded, setExpanded] = useState(false)
  const [rating, setRating] = useState(book.rating || '')
  const [review, setReview] = useState(book.review || '')
  const [title, setTitle] = useState(book.title)
  const [author, setAuthor] = useState(book.author || '')
  useEffect(() => { setTitle(book.title); setAuthor(book.author || '') }, [book.title, book.author])
  const saveDetails = () => persist('books', { ...book, title: title.trim() || book.title, author: author.trim() })
  return <article className="book-card"><div className="book-cover" style={{ background: ['#81917F', '#C87D65', '#D4AF72', '#8E9EAA', '#B99C85'][book.title.length % 5] }}><BookOpen size={30} strokeWidth={1.4} /><span>{book.title.slice(0, 1).toUpperCase()}</span></div><div className="book-card-content"><div className="book-card-top"><span className={`status-badge status-${book.status === 'Lu' ? 'done' : book.status === 'En cours' ? 'reading' : 'todo'}`}>{book.status}</span><button className="icon-button" onClick={() => setExpanded((value) => !value)} aria-label="Options du livre"><MoreHorizontal size={18} /></button></div>{expanded ? <div className="book-extra book-details"><label>Titre<input value={title} onChange={(event) => setTitle(event.target.value)} onBlur={saveDetails} /></label><label>Auteur·ice<input value={author} onChange={(event) => setAuthor(event.target.value)} onBlur={saveDetails} /></label></div> : <><h3>{book.title}</h3><p>{book.author || 'Auteur·ice à compléter'}</p></>}<div className="book-card-actions"><button className="book-status-button" onClick={() => persist('books', { ...book, status: next[book.status] || 'À lire' })}>{next[book.status] || 'À lire'} <ArrowRight size={12} /></button><button className={`priority-button ${book.priority_2027 ? 'priority-active' : ''}`} onClick={() => persist('books', { ...book, priority_2027: !book.priority_2027 })}><Sparkles size={13} /> Priorité 2027</button></div>{expanded && <div className="book-extra"><label>Ma note<input type="number" min="1" max="5" value={rating} onChange={(event) => setRating(event.target.value)} onBlur={() => persist('books', { ...book, rating: rating ? Number(rating) : null })} placeholder="1 – 5" /></label><label>Mon avis<textarea value={review} onChange={(event) => setReview(event.target.value)} onBlur={() => persist('books', { ...book, review })} placeholder="Quelques mots…" /></label><button className="delete-book" onClick={() => remove('books', book.id)}><Trash2 size={13} /> Supprimer ce livre</button></div>}</div></article>
}

function BookstaPage({ posts, persist, remove }) {
  const [title, setTitle] = useState('')
  const [format, setFormat] = useState('Post')
  const [filter, setFilter] = useState('Tous')
  const savedIdea = posts.find((post) => post.post_type === 'idea')
  const [idea, setIdea] = useState(savedIdea?.title || '')
  useEffect(() => {
    if (savedIdea) setIdea(savedIdea.title)
  }, [savedIdea?.id, savedIdea?.title])
  const statuses = ['Idée', 'Brouillon', 'Programmé', 'Publié']
  const filtered = posts.filter((post) => post.post_type !== 'idea' && (filter === 'Tous' || post.status === filter))
  const addPost = async (event) => {
    event.preventDefault()
    if (!title.trim()) return
    if (await persist('booksta_posts', { title: title.trim(), format, status: 'Idée', post_date: null, post_type: 'post' })) setTitle('')
  }
  const saveIdeas = () => {
    const old = posts.find((post) => post.post_type === 'idea')
    if (old) persist('booksta_posts', { ...old, title: idea })
    else if (idea.trim()) persist('booksta_posts', { title: idea, format: 'Note', status: 'Idée', post_type: 'idea' })
  }
  const saveStatus = async (post, status) => persist('booksta_posts', { ...post, status })
  const saveDate = async (post, post_date) => persist('booksta_posts', { ...post, post_date: post_date || null })
  return <div className="page-stack"><SectionTitle eyebrow="MON PETIT COIN LIVRES & CRÉATIVITÉ" title="Mon Bookstagram" text="Une banque d’idées à mon image, et un planning qui respire." action={<span className="book-total"><BookHeart size={16} />{posts.length} idées</span>} />
    <div className="booksta-top-grid"><Panel className="post-create"><div className="eyebrow">UNE IDÉE EN TÊTE ?</div><h2>Je la garde au chaud.</h2><form onSubmit={addPost}><input value={title} onChange={(event) => setTitle(event.target.value)} required placeholder="Titre ou idée de publication" /><div className="post-create-bottom"><select value={format} onChange={(event) => setFormat(event.target.value)}>{['Post', 'Story', 'Reel', 'Carrousel'].map((item) => <option key={item}>{item}</option>)}</select><button className="button-primary"><Plus size={16} />Ajouter</button></div></form></Panel><Panel className="idea-note"><div className="idea-note-heading"><span>✳</span><div><div className="eyebrow">BANQUE D’IDÉES</div><strong>Un carnet d’inspiration</strong></div></div><textarea value={idea} onChange={(event) => setIdea(event.target.value)} placeholder="Une citation, une ambiance, une photo à prendre… tes idées sont les bienvenues ici." /><div className="idea-save-row"><small>Sauvegardé dans mes publications</small><button className="text-button" onClick={saveIdeas}>Enregistrer <Check size={13} /></button></div></Panel></div>
    <Panel className="planning-panel"><div className="panel-heading"><div><div className="eyebrow">MES PUBLICATIONS</div><h2>Le planning, à mon rythme</h2></div><span className="count-pill">{posts.filter((post) => post.post_type !== 'idea' && post.status === 'Publié').length} publiées</span></div><div className="booksta-filters">{['Tous', ...statuses].map((status) => <button key={status} onClick={() => setFilter(status)} className={filter === status ? 'selected' : ''}>{status}</button>)}</div>{filtered.length ? <div className="post-list">{filtered.map((post) => <EditablePost key={post.id} post={post} statuses={statuses} saveStatus={saveStatus} saveDate={saveDate} persist={persist} remove={remove} />)}</div> : <EmptyState icon={BookHeart} title="Ton prochain post commence ici" text="Ajoute une première idée à partager avec ta communauté." />}</Panel>
  </div>
}

function EditablePost({ post, statuses, saveStatus, saveDate, persist, remove }) {
  const [title, setTitle] = useState(post.title)
  useEffect(() => setTitle(post.title), [post.title])
  return <div className="post-row"><span className={`post-format format-${post.format.toLowerCase()}`}>{post.format === 'Reel' ? '▶' : post.format === 'Story' ? '◉' : post.format === 'Carrousel' ? '▤' : '▧'}</span><div className="post-title"><input aria-label="Modifier le titre de la publication" value={title} onChange={(event) => setTitle(event.target.value)} onBlur={() => title.trim() && title !== post.title && persist('booksta_posts', { ...post, title: title.trim() })} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()} /><small>{post.post_date ? new Date(post.post_date).toLocaleDateString('fr-FR') : 'Date à choisir'} · {post.format}</small></div><select aria-label={`Statut de ${post.title}`} value={post.status || 'Idée'} onChange={(event) => saveStatus(post, event.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select><input aria-label={`Date de publication de ${post.title}`} className="post-date" type="date" value={post.post_date || ''} onChange={(event) => saveDate(post, event.target.value)} /><button className="icon-button" onClick={() => remove('booksta_posts', post.id)} aria-label="Supprimer la publication"><Trash2 size={15} /></button></div>
}

export default App
