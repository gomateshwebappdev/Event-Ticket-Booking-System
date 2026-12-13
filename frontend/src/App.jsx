import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowRight, Bell, CalendarDays, ChevronDown, Crown, Eye, EyeOff,
  Heart, LogIn, LogOut, Mail, MapPin, Music2, Phone, Search,
  Ticket, Trophy, Upload, Plus, LoaderCircle, CheckCircle2, UserRound,
} from 'lucide-react'
import { events } from './data/events'
import { API_BASE, authorizedRequest, login as loginRequest, register as registerRequest } from './authApi'
import './App.css'

const readSession = () => {
  try { return JSON.parse(localStorage.getItem('eventora_session')) }
  catch { return null }
}

const readStored = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key))
    return Array.isArray(value) ? value : fallback
  } catch {
    return fallback
  }
}

const eventHasStarted = (event) => new Date(event.datetime || `${event.date} ${event.time}`).getTime() <= Date.now()

const formatBookingDate = (value) => new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
}).format(new Date(value))

const eventImage = (title, category) => {
  const name = title.toLowerCase()
  const knownImages = {
    'neon music festival': 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea',
    'champions league': 'https://images.unsplash.com/photo-1522778119026-d647f0596c20',
    'live rock concert': 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a',
    'midnight jazz session': 'https://images.unsplash.com/photo-1516280440614-37939bbacd81',
    'future forward expo': 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30',
    'international football': 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55',
    'bollywood live night': 'https://images.unsplash.com/photo-1506157786151-b8491531f063',
    'sunset edm festival': 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3',
    'cricket masters cup': 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e',
    'classical symphony': 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6',
    'comedy spotlight': 'https://images.unsplash.com/photo-1527224538127-2104bb71c51b',
    'food & culture fair': 'https://images.unsplash.com/photo-1523905330026-b8bd1f5f320e',
    'marathon 2027': 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5',
    'indie artist showcase': 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f',
    'digital creator summit': 'https://images.unsplash.com/photo-1540575467063-178a50c2df87',
    'grand tennis open': 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6',
  }
  const base = knownImages[name] || (
    category === 'Sports'
      ? 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211'
      : 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a'
  )
  return `${base}?w=900&auto=format&fit=crop`
}

const resolveEventImage = (image) => {
  if (!image) return ''
  if (image.startsWith('/uploads/')) return `${API_BASE}${image}`
  return image
}

const isActiveAdminSession = (session) => {
  return Boolean(
    session?.user?.role === 'admin'
    && session.token
  )
}

function Navbar({ session, onLogout }) {
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const close = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false)
    }
    const escape = (event) => event.key === 'Escape' && setProfileOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  return (
    <header className="navbar">
      <Link className="brand" to="/"><span><Ticket size={19} /></span>EVENTORA</Link>
      <nav aria-label="Main navigation">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/events">Events</NavLink>
        {session && <NavLink to="/bookings">My Bookings</NavLink>}
        {isActiveAdminSession(session) && <NavLink to="/admin">Admin Console</NavLink>}
        <NavLink to="/about">About Us</NavLink>
        <NavLink to="/contact">Contact</NavLink>
      </nav>
      <div className="nav-actions">
        <button className="icon-button" type="button" aria-label="Search" onClick={() => navigate('/events')}><Search size={18} /></button>
        <button className="icon-button" type="button" aria-label="Notifications" onClick={() => window.dispatchEvent(new CustomEvent('eventora-toast', { detail: 'You have no new notifications' }))}><Bell size={18} /></button>
        <div className="profile-menu-wrapper" ref={profileRef}>
          <button className={`profile-button ${profileOpen ? 'open' : ''}`} type="button" aria-label="Open account menu" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)}>
            {session ? <span className="profile-avatar profile-initial">{(session.user?.name || session.user?.username || 'U').charAt(0).toUpperCase()}</span> : <span className="profile-avatar"><img src="/profile-avatar.png" alt="" /></span>}
            <ChevronDown size={14} />
          </button>
          {profileOpen && (
            <div className="profile-dropdown" role="menu">
              {session ? (
                <>
                  <Link role="menuitem" to="/profile" onClick={() => setProfileOpen(false)}><UserRound size={16} /><span><strong>Profile</strong><small>View account details</small></span></Link>
                  <Link role="menuitem" to="/bookings" onClick={() => setProfileOpen(false)}><Ticket size={16} /><span><strong>My Bookings</strong><small>View and cancel tickets</small></span></Link>
                  {isActiveAdminSession(session) && <Link role="menuitem" to="/admin" onClick={() => setProfileOpen(false)}><Crown size={16} /><span><strong>Admin Console</strong><small>Manage events and bookings</small></span></Link>}
                  <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); onLogout() }}><LogOut size={16} /><span><strong>Logout</strong><small>End your session</small></span></button>
                </>
              ) : (
                <>
                  <Link role="menuitem" to="/login" onClick={() => setProfileOpen(false)}><LogIn size={16} /><span><strong>Login</strong><small>Sign in to your account</small></span></Link>
                  <Link role="menuitem" to="/register" onClick={() => setProfileOpen(false)}><UserRound size={16} /><span><strong>Sign Up</strong><small>Create a new account</small></span></Link>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

function Layout({ session, onLogout, children }) {
  return (
    <div className="app-container">
      <Navbar session={session} onLogout={onLogout} />
      {children}
    </div>
  )
}

function EventCard({ event, favorites, onFavorite, session, onBook }) {
  const navigate = useNavigate()
  const unavailable = event.status === 'cancelled' || eventHasStarted(event) || event.seatsAvailable < 1
  return (
    <article className="event-card">
      <div className="event-image">
        <img src={event.image} alt={event.title} />
        <span className="event-tag">{event.category}</span>
        <button className={`favorite-button ${favorites.includes(event.id) ? 'active' : ''}`} type="button" aria-label="Toggle favourite" onClick={() => onFavorite(event.id)}>
          <Heart size={15} fill={favorites.includes(event.id) ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="event-info">
        <div className="event-date"><CalendarDays size={13} />{event.date} · {event.time}</div>
        <h3>{event.title}</h3>
        <p className="event-location"><MapPin size={13} />{event.location}</p>
        <div className="event-bottom">
          <div><small>Starting from</small><strong>₹{event.price.toLocaleString('en-IN')}</strong></div>
          <div className="event-card-actions">
            <button className="small-btn secondary" type="button" onClick={() => navigate(`/events/${event.id}`)}>Details</button>
            <button className="small-btn" type="button" disabled={unavailable} onClick={() => session ? onBook(event) : navigate('/login')}>
              {unavailable ? (event.status === 'cancelled' ? 'Cancelled' : eventHasStarted(event) ? 'Started' : 'Sold Out') : 'Book'}
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

function Home({ eventList, session, onBook }) {
  const navigate = useNavigate()
  const [favorites, setFavorites] = useState([])
  const [visibleCount, setVisibleCount] = useState(6)

  const toggleFavorite = (eventId) => setFavorites((current) => current.includes(eventId) ? current.filter((id) => id !== eventId) : [...current, eventId])
  const filterBenefits = (label) => {
    if (label === 'Concerts') navigate('/events?category=Concert')
    else if (label === 'Festivals') navigate('/events?category=Festival')
    else if (label === 'Verified Tickets') navigate('/events')
    else if (label === 'Best Price') navigate('/events?sort=price-low')
    else navigate('/events')
  }

  return (
    <main className="main-layout">
      <div className="main-content">
        <section className="hero">
          <div className="hero-grid" />
          <div className="hero-content">
            <span className="hero-label">THE ULTIMATE LIVE EXPERIENCE</span>
            <h1>Book Your Favourite <span>Concerts &amp; Sports</span> Tickets</h1>
            <p>Experience the thrill of live events. Discover unforgettable moments and secure your seats for upcoming experiences.</p>
            <div className="hero-buttons">
              <Link to="/events" className="primary-btn">Browse Events <ArrowRight size={16} /></Link>
            </div>
            <div className="stats"><div><strong>500+</strong><span>Events Listed</span></div><div><strong>50K+</strong><span>Tickets Sold</span></div><div><strong>98%</strong><span>Satisfaction</span></div></div>
          </div>
          <div className="hero-art" aria-hidden="true"><div className="hero-orbit" /><div className="hero-poster"><small>LIVE / 2027</small><strong>EVERY<br />MOMENT<br />COUNTS</strong></div></div>
        </section>

        <div className="benefits">
          {['Concerts', 'Festivals', 'Verified Tickets', 'Best Price', 'Limited Offers', 'Early Access'].map((label) => (
            <button key={label} type="button" onClick={() => filterBenefits(label)}>✦ {label}</button>
          ))}
        </div>

        <section className="categories" aria-label="Event categories">
          {[{ name: 'Concerts', icon: Music2, category: 'Concert', text: 'Live music experiences' }, { name: 'Sports', icon: Trophy, category: 'Sports', text: 'Epic sporting events' }].map(({ name, icon: Icon, category, text }, index) => (
            <button key={name} type="button" className={`category-card ${category === 'Concert' ? 'concert-category' : 'sports-category'}`} onClick={() => navigate(`/events?category=${category}`)}>
              <span className="category-index">0{index + 1}</span><Icon size={30} /><span><strong>{name}</strong><small>{text}</small></span>
            </button>
          ))}
        </section>

        <section className="events-section" id="events">
          <div className="section-heading"><div><span className="eyebrow">DISCOVER</span><h2>Top Events</h2><p>Don't miss out on these amazing experiences.</p></div><Link to="/events">View All <ArrowRight size={14} /></Link></div>
          <div className="events-grid">{eventList.slice(0, visibleCount).map((event) => <EventCard key={event.id} event={event} favorites={favorites} onFavorite={toggleFavorite} session={session} onBook={onBook} />)}</div>
          {visibleCount < eventList.length && <button className="load-more" type="button" onClick={() => setVisibleCount(eventList.length)}>Load More Events</button>}
        </section>

        <footer className="main-footer"><span>© 2027 Eventora. All rights reserved.</span><Link to="/contact">Privacy · Terms · Contact</Link></footer>
      </div>

      <aside className="right-panel">
        {[
          ['Top Events', eventList.slice(0, 3)],
          ['Featured Concerts', eventList.filter((event) => event.category === 'Concert').slice(0, 2)],
          ['Featured Sports', eventList.filter((event) => event.category === 'Sports').slice(0, 2)],
        ].map(([title, items]) => (
          <section className="side-section" key={title}><div className="section-heading"><h3>{title}</h3><Link to="/events">View all</Link></div>{items.map((event) => <button className="side-event" type="button" key={event.id} onClick={() => navigate(`/events/${event.id}`)}><img src={event.image} alt="" /><div><h4>{event.title}</h4><p>{event.date} · {event.time}</p><strong>₹{event.price.toLocaleString('en-IN')}</strong></div></button>)}</section>
        ))}
      </aside>
    </main>
  )
}

function EventsPage({ eventList, session, onBook }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [favorites, setFavorites] = useState([])
  const category = searchParams.get('category') || 'All'
  const sort = searchParams.get('sort') || 'soonest'

  const filteredEvents = useMemo(() => {
    let result = eventList.filter((event) => (category === 'All' || event.category === category) && `${event.title} ${event.location} ${event.category}`.toLowerCase().includes(query.toLowerCase()))
    if (sort === 'price-low') result = [...result].sort((a, b) => a.price - b.price)
    if (sort === 'price-high') result = [...result].sort((a, b) => b.price - a.price)
    return result
  }, [category, query, sort, eventList])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (!value || value === 'All') next.delete(key); else next.set(key, value)
    setSearchParams(next)
  }

  return (
    <main className="inner-page events-page">
      <header className="page-hero"><div><span>DISCOVER LIVE EVENTS</span><h1>Find Your Next Experience</h1></div></header>
      <section className="page-content">
        <div className="filters"><label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search events" /></label><select value={category} onChange={(event) => updateParam('category', event.target.value)}><option value="All">All categories</option>{[...new Set(eventList.map((event) => event.category))].map((item) => <option key={item}>{item}</option>)}</select><select value={sort} onChange={(event) => updateParam('sort', event.target.value)}><option value="soonest">Soonest</option><option value="price-low">Lowest price</option><option value="price-high">Highest price</option></select></div>
        {filteredEvents.length ? <div className="events-grid">{filteredEvents.map((event) => <EventCard key={event.id} event={event} favorites={favorites} onFavorite={(id) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])} session={session} onBook={onBook} />)}</div> : <div className="empty-state"><Ticket size={38} /><h3>No events found</h3><p>Try another search or category.</p></div>}
      </section>
    </main>
  )
}

function EventDetail({ session, eventList, onBook }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState(1)
  const [bookingError, setBookingError] = useState('')
  const event = eventList.find((item) => item.id === Number(id))
  if (!event) return <Navigate to="/events" replace />
  const unavailable = event.status === 'cancelled' || eventHasStarted(event) || event.seatsAvailable < 1

  const submitBooking = () => {
    setBookingError('')
    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
      setBookingError('Ticket count must be a whole number of at least 1.')
      return
    }
    if (Number(quantity) > event.seatsAvailable) {
      setBookingError(`Only ${event.seatsAvailable} seats are available.`)
      return
    }
    onBook(event, Number(quantity))
  }

  return (
    <main className="inner-page detail-page">
      <section className="detail-hero"><img src={event.image} alt={event.title} /><div className="detail-overlay"><span>{event.category}</span><h1>{event.title}</h1><p><CalendarDays size={16} />{event.date} · {event.time}</p><p><MapPin size={16} />{event.location}</p></div></section>
      <section className="detail-content"><div><span className="eyebrow">EVENT DETAILS</span><h2>About this experience</h2><p>{event.description}</p><div className="detail-meta"><div><CalendarDays /><span><small>Date & time</small><strong>{event.date} · {event.time}</strong></span></div><div><MapPin /><span><small>Location</small><strong>{event.location}</strong></span></div></div></div><aside className="booking-card"><small>Starting from</small><strong>₹{event.price.toLocaleString('en-IN')}</strong><small>{event.seatsAvailable} seats available</small>{bookingError && <div className="form-error">{bookingError}</div>}<label className="ticket-quantity">Tickets<input type="number" min="1" max={event.seatsAvailable} step="1" value={quantity} disabled={unavailable} onChange={(item) => setQuantity(item.target.value)} /></label><strong className="booking-total">₹{(event.price * (Number(quantity) || 0)).toLocaleString('en-IN')}</strong><button type="button" disabled={unavailable} onClick={() => session ? submitBooking() : navigate('/login')}>{unavailable ? (event.status === 'cancelled' ? 'Event Cancelled' : eventHasStarted(event) ? 'Event Started' : 'Sold Out') : session ? 'Confirm Booking' : 'Login to Continue'}</button></aside></section>
    </main>
  )
}

function AuthPage({ mode, onAuth }) {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ name: '', identifier: '', email: '', password: '', confirmPassword: '' })
  const isLogin = mode === 'login'

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (!isLogin && form.password !== form.confirmPassword) return setError('Passwords do not match.')
    if (form.password.length < 8) return setError('Password must be at least 8 characters.')
    setLoading(true)
    try {
      const data = isLogin
        ? await loginRequest({ email: form.identifier, password: form.password })
        : await registerRequest({ full_name: form.name, email: form.email, password: form.password })
      const session = {
        token: data.access_token,
        user: {
          id: data.user.user_id,
          name: data.user.full_name,
          email: data.user.email,
          role: data.user.role,
        },
      }
      onAuth(session)
      navigate('/')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page"><section className="auth-panel"><Link className="auth-brand" to="/"><Ticket size={20} />EVENTORA</Link><div className="auth-card"><span className="eyebrow">{isLogin ? 'WELCOME BACK' : 'JOIN EVENTORA'}</span><h1>{isLogin ? 'Login to your account' : 'Create your account'}</h1><p>{isLogin ? 'Access events and manage your bookings.' : 'Discover and save unforgettable experiences.'}</p>{error && <div className="form-error">{error}</div>}<form onSubmit={submit}>
      {!isLogin && <label>Full name<input name="name" value={form.name} onChange={update} required autoComplete="name" placeholder="Alex Morgan" /></label>}
      {isLogin ? <label>Username or email<input name="identifier" value={form.identifier} onChange={update} required autoComplete="username" placeholder="username or email" /></label> : <label>Email address<input type="email" name="email" value={form.email} onChange={update} required autoComplete="email" placeholder="you@example.com" /></label>}
      <label>Password<div className="password-field"><input type={showPassword ? 'text' : 'password'} name="password" value={form.password} onChange={update} required autoComplete={isLogin ? 'current-password' : 'new-password'} placeholder="Enter your password" /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
      {!isLogin && <label>Confirm password<input type={showPassword ? 'text' : 'password'} name="confirmPassword" value={form.confirmPassword} onChange={update} required autoComplete="new-password" placeholder="Repeat your password" /></label>}
      {isLogin && <div className="auth-options"><label><input type="checkbox" /> Remember me</label><button type="button">Forgot password?</button></div>}
      {isLogin && <><div className="auth-divider"><span>Choose account type</span></div><div className="auth-mode-actions" role="group" aria-label="Login type"><button type="button" className="auth-mode-user active" aria-current="page" onClick={() => navigate('/login')}><UserRound size={17} />User Login</button><button type="button" className="auth-mode-admin" onClick={() => navigate('/admin/login')}><Crown size={17} />Admin Login</button></div></>}
      <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Please wait...' : isLogin ? 'Login' : 'Create Account'}<ArrowRight size={16} /></button>
    </form><p className="auth-switch">{isLogin ? 'New to Eventora?' : 'Already have an account?'} <Link to={isLogin ? '/register' : '/login'}>{isLogin ? 'Sign Up' : 'Login'}</Link></p></div></section></main>
  )
}

function AdminLogin({ onAuth }) {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ identifier: '', password: '' })

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      const data = await loginRequest({ email: form.identifier, password: form.password })
      if (data.user.role !== 'admin') {
        setError('This account does not have administrator access.')
        return
      }
      onAuth({
        token: data.access_token,
        user: {
          id: data.user.user_id,
          name: data.user.full_name,
          email: data.user.email,
          role: data.user.role,
        },
      })
      navigate('/')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <Link className="auth-brand" to="/"><Ticket size={20} />EVENTORA</Link>
        <div className="auth-card">
          <span className="eyebrow">ADMIN ACCESS</span>
          <h1>Admin login</h1>
          <p>Sign in with an administrator account.</p>
          {error && <div className="form-error">{error}</div>}
          <form onSubmit={submit}>
            <label>Email address<input type="email" name="identifier" value={form.identifier} onChange={update} required autoComplete="username" placeholder="Enter admin email" /></label>
            <label>Password<div className="password-field"><input type={showPassword ? 'text' : 'password'} name="password" value={form.password} onChange={update} required autoComplete="current-password" placeholder="Enter admin password" /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            <button className="auth-submit" type="submit">Login as Admin<ArrowRight size={16} /></button>
          </form>
          <p className="auth-switch"><Link to="/login">Back to user login</Link></p>
        </div>
      </section>
    </main>
  )
}

function MyBookings({ session, bookings, eventList, onCancel }) {
  if (!session) return <Navigate to="/login" replace />
  const userBookings = bookings.filter((booking) => booking.userId === session.user.id)

  return (
    <main className="inner-page bookings-page">
      <header className="page-hero"><div><span>MY ACCOUNT</span><h1>My Bookings</h1></div></header>
      <section className="page-content">
        {userBookings.length ? (
          <div className="booking-list">
            {userBookings.map((booking) => {
              const event = eventList.find((item) => item.id === booking.eventId)
              const canCancel = booking.status === 'confirmed' && event && event.status !== 'cancelled' && !eventHasStarted(event)
              return (
                <article className="booking-record" key={booking.id}>
                  {event && <img src={event.image} alt="" />}
                  <div className="booking-record-info">
                    <span className={`status-pill ${booking.status}`}>{booking.status}</span>
                    <h2>{event?.title || 'Event unavailable'}</h2>
                    <p>{event?.date} · {event?.time} · {event?.location}</p>
                    <div className="booking-record-meta"><span><small>Tickets</small><strong>{booking.ticketCount}</strong></span><span><small>Total paid</small><strong>₹{booking.totalPrice.toLocaleString('en-IN')}</strong></span><span><small>Booked on</small><strong>{formatBookingDate(booking.bookingDate)}</strong></span></div>
                  </div>
                  <button type="button" className="cancel-btn" disabled={!canCancel} onClick={() => onCancel(booking.id)}>
                    {booking.status === 'cancelled' ? 'Already Cancelled' : canCancel ? 'Cancel Booking' : 'Cancellation Closed'}
                  </button>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="empty-state"><Ticket size={38} /><h3>No bookings yet</h3><p><Link to="/events">Discover upcoming events</Link></p></div>
        )}
      </section>
    </main>
  )
}

function AdminPage({ session, eventList, bookings, setEventList, setBookings }) {
  const blankEvent = {
    code: '', title: '', category: 'Concert', datetime: '', location: '', price: '',
    seatsAvailable: '', totalSeats: '', description: '', image: '', status: 'active',
  }
  const [form, setForm] = useState(blankEvent)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [isImageDragging, setIsImageDragging] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [seatInput, setSeatInput] = useState('')
  const [seatEventId, setSeatEventId] = useState(eventList[0]?.id || '')
  const [seatInventory, setSeatInventory] = useState([])

  const effectiveSeatEventId = useMemo(() => {
    if (!eventList.length) return ''
    return eventList.some((event) => String(event.id) === String(seatEventId))
      ? seatEventId
      : eventList[0].id
  }, [eventList, seatEventId])
  const selectedSeatEvent = eventList.find((event) => String(event.id) === String(effectiveSeatEventId))
  const pendingSeatAdd = Number.isInteger(Number(seatInput)) && Number(seatInput) > 0 ? Number(seatInput) : 0

  useEffect(() => {
    if (!session?.token) return
    authorizedRequest('/api/admin/seats/', {}, session.token)
      .then((items) => setSeatInventory(Array.isArray(items) ? items : []))
      .catch((requestError) => setError(requestError.message))
  }, [session])

  if (!session) return <Navigate to="/login" replace />
  if (!isActiveAdminSession(session)) return <Navigate to="/admin/login" replace />

  const updateForm = (item) => setForm((current) => ({ ...current, [item.target.name]: item.target.value }))

  const updateImage = (item) => {
    const file = item.target?.files?.[0] || item.dataTransfer?.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Please choose a JPEG, PNG, WebP, or GIF image.')
      item.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.')
      item.target.value = ''
      return
    }
    setError('')
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const submitEvent = async (item) => {
    item.preventDefault()
    setError('')
    setIsSubmitting(true)
    const code = form.code.trim().toUpperCase()
    const seats = Number(form.seatsAvailable)
    const total = Number(form.totalSeats)
    if (!code) { setIsSubmitting(false); return setError('Event code is required.') }
    if (eventList.some((event) => event.code?.toUpperCase() === code && event.id !== editingId)) { setIsSubmitting(false); return setError('An event with this code already exists.') }
    if (!Number.isInteger(seats) || seats < 1) { setIsSubmitting(false); return setError('Seats available must be a whole number of at least 1.') }
    if (!Number.isInteger(total) || total < seats) { setIsSubmitting(false); return setError('Total seats must be a whole number and at least the available seats.') }
    if (!form.datetime || new Date(form.datetime).getTime() <= Date.now()) { setIsSubmitting(false); return setError('Event date and time must be in the future.') }

    const date = new Date(form.datetime)
    let uploadedImageUrl = form.image
    if (imageFile) {
      try {
        const formData = new FormData()
        formData.append('file', imageFile)
        const upload = await authorizedRequest(
          '/api/events/admin/events/upload-image',
          { method: 'POST', body: formData },
          session.token,
        )
        uploadedImageUrl = upload.image_url
      } catch (requestError) {
        setError(requestError.message)
        setIsSubmitting(false)
        return
      }
    }
    const eventData = {
      code,
      title: form.title.trim(),
      category: form.category,
      datetime: form.datetime,
      date: new Intl.DateTimeFormat('en-IN', { month: 'short', day: '2-digit' }).format(date),
      time: new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(date),
      location: form.location.trim(),
      price: Number(form.price),
      seatsAvailable: seats,
      totalSeats: total,
      description: form.description.trim(),
      image: uploadedImageUrl?.trim() || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900&auto=format&fit=crop',
      status: form.status,
    }

    const apiPayload = {
      event_code: code,
      event_name: eventData.title,
      venue: eventData.location,
      category: eventData.category,
      event_date: form.datetime.length === 16 ? `${form.datetime}:00` : form.datetime,
      ticket_price: eventData.price,
      total_seats: total,
      seats_available: seats,
      description: eventData.description,
      image_url: eventData.image,
      status: eventData.status,
    }
    try {
      const result = editingId
        ? await authorizedRequest(
            `/api/admin/events/${editingId}`,
            { method: 'PUT', body: JSON.stringify(apiPayload) },
            session.token,
          )
        : await authorizedRequest(
            '/api/admin/events/',
            { method: 'POST', body: JSON.stringify(apiPayload) },
            session.token,
          )
      const savedEvent = {
        id: result.event_id,
        code: result.event_code,
        title: result.event_name,
        category: result.category,
        datetime: result.event_date,
        date: new Intl.DateTimeFormat('en-IN', { month: 'short', day: '2-digit' }).format(new Date(result.event_date)),
        time: new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(new Date(result.event_date)),
        location: result.venue,
        price: Number(result.ticket_price),
        seatsAvailable: result.seats_available,
        totalSeats: result.total_seats,
        status: result.status || eventData.status,
        image: resolveEventImage(result.image_url || eventData.image),
        description: result.description || eventData.description,
      }
      setEventList((current) => editingId
        ? current.map((event) => event.id === editingId ? savedEvent : event)
        : [savedEvent, ...current])
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: editingId ? 'Event updated successfully.' : 'Event created successfully.' }))
      setForm(blankEvent)
      setEditingId(null)
      setImageFile(null)
      setImagePreview('')
      setIsImageDragging(false)
      setIsSubmitting(false)
    } catch (requestError) {
      setError(requestError.message)
      setIsSubmitting(false)
    }
  }

  const editEvent = (event) => {
    setEditingId(event.id)
    setForm({
      code: event.code || '',
      title: event.title,
      category: event.category,
      datetime: event.datetime || '',
      location: event.location,
      price: event.price,
      seatsAvailable: event.seatsAvailable,
      totalSeats: event.totalSeats,
      description: event.description,
      image: event.image,
      status: event.status || 'active',
    })
    setImageFile(null)
    setImagePreview(resolveEventImage(event.image))
    setIsImageDragging(false)
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const deleteEvent = async (id) => {
    try {
      await authorizedRequest(`/api/admin/events/${id}`, { method: 'DELETE' }, session.token)
      setEventList((current) => current.filter((event) => event.id !== id))
      setBookings((current) => current.map((booking) => booking.eventId === id ? { ...booking, status: 'cancelled' } : booking))
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: 'Event deleted successfully.' }))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const cancelEvent = async (id) => {
    try {
      await authorizedRequest(`/api/events/${id}/cancel`, { method: 'POST' }, session.token)
      setEventList((current) => current.map((event) => event.id === id ? { ...event, status: 'cancelled', seatsAvailable: event.seatsAvailable } : event))
      setBookings((current) => current.map((booking) => booking.eventId === id && booking.status === 'confirmed' ? { ...booking, status: 'cancelled' } : booking))
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: 'Event cancelled and bookings cancelled.' }))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const addSeats = async (item) => {
    item.preventDefault()
    setError('')
    const amount = Number(seatInput)
    if (!effectiveSeatEventId) return setError('Please select an event.')
    if (!Number.isInteger(amount) || amount < 1) return setError('Seats to add must be a whole number of at least 1.')
    try {
      const result = await authorizedRequest(
        `/api/admin/seats/add`,
        { method: 'POST', body: JSON.stringify({ event_id: Number(effectiveSeatEventId), seats: amount }) },
        session.token,
      )
      setEventList((current) => current.map((event) => event.id === Number(effectiveSeatEventId) ? {
        ...event,
        seatsAvailable: result.seats_available,
        totalSeats: result.total_seats,
      } : event))
      setSeatInput('')
      const inventory = await authorizedRequest('/api/admin/seats/', {}, session.token)
      setSeatInventory(Array.isArray(inventory) ? inventory : [])
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: `${amount} seats added successfully.` }))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const confirmedRevenue = bookings.filter((booking) => booking.status === 'confirmed').reduce((sum, booking) => sum + booking.totalPrice, 0)

  return (
    <main className="inner-page admin-page">
      <header className="admin-header"><div><span>ADMIN CONTROL</span><h1>Event Operations</h1></div><NavLink to="/admin/bookings">Manage Bookings</NavLink></header>
      <section className="admin-content">
        <div className="admin-stats"><article><small>Total Events</small><strong>{eventList.length}</strong></article><article><small>Confirmed Bookings</small><strong>{bookings.filter((booking) => booking.status === 'confirmed').length}</strong></article><article><small>Confirmed Revenue</small><strong>₹{confirmedRevenue.toLocaleString('en-IN')}</strong></article></div>
        <div className="admin-grid">
          <form className="admin-form" onSubmit={submitEvent}>
            <div className="admin-form-heading"><div className="admin-heading-copy"><span className="admin-heading-icon"><Crown size={17} /></span><div><small>{editingId ? 'EDIT EVENT' : 'CREATE EVENT'}</small><h2>{editingId ? 'Update event details' : 'Add a new event'}</h2></div></div>{editingId && <button type="button" onClick={() => { setEditingId(null); setForm(blankEvent); setImageFile(null); setImagePreview(''); setIsImageDragging(false); setError('') }}>Cancel edit</button>}</div>
            {error && <div className="form-error">{error}</div>}
            <div className="form-grid">
              <label>Event code<input name="code" value={form.code} onChange={updateForm} required placeholder="EVT017" /></label>
              <label>Event title<input name="title" value={form.title} onChange={updateForm} required placeholder="International Concert" /></label>
              <label>Category<select name="category" value={form.category} onChange={updateForm}><option>Concert</option><option>Music</option><option>Sports</option><option>Festival</option><option>Comedy</option><option>Conference</option></select></label>
              <label>Status<div className="status-select"><span className={`status-dot ${form.status}`} /><select name="status" value={form.status} onChange={updateForm}><option value="active">Active</option><option value="inactive">Inactive</option><option value="cancelled">Cancelled</option></select></div></label>
              <label>Date and time<div className="input-with-icon"><CalendarDays size={16} /><input type="datetime-local" name="datetime" value={form.datetime} onChange={updateForm} required /></div></label>
              <label>Location<div className="input-with-icon"><MapPin size={16} /><input name="location" value={form.location} onChange={updateForm} required placeholder="Mumbai, India" /></div></label>
              <label>Ticket price<div className="currency-input"><span>₹</span><input type="number" name="price" min="1" value={form.price} onChange={updateForm} required /></div></label>
              <label>Seats available<input type="number" name="seatsAvailable" min="1" step="1" value={form.seatsAvailable} onChange={updateForm} required /></label>
              <label>Total seats<input type="number" name="totalSeats" min="1" step="1" value={form.totalSeats} onChange={updateForm} required /></label>
            </div>
            <div className="image-field">
              <label className="image-field-title">Event image</label>
              <div className="event-image-grid">
                <label
                  className={`event-image-dropzone${isImageDragging ? ' is-dragging' : ''}`}
                  onDragEnter={(item) => { item.preventDefault(); setIsImageDragging(true) }}
                  onDragOver={(item) => item.preventDefault()}
                  onDragLeave={(item) => { item.preventDefault(); if (!item.currentTarget.contains(item.relatedTarget)) setIsImageDragging(false) }}
                  onDrop={(item) => {
                    item.preventDefault()
                    setIsImageDragging(false)
                    if (item.dataTransfer.files?.[0]) updateImage(item)
                  }}
                >
                  <input type="file" name="imageFile" accept="image/jpeg,image/png,image/webp,image/gif" onChange={updateImage} />
                  <span className="upload-icon"><Upload size={23} /></span>
                  <strong>Choose an event image</strong>
                  <small>PNG, JPG or WEBP (Max 5MB)</small>
                  <span className="browse-button">Browse Files</span>
                </label>
                <div className="event-image-preview-box">
                  {imagePreview ? (
                    <>
                      <img src={resolveEventImage(imagePreview)} alt="Selected event preview" />
                      <span className="image-selected"><CheckCircle2 size={14} /> Image Selected</span>
                    </>
                  ) : (
                    <div className="image-placeholder"><Upload size={28} /><span>Preview</span></div>
                  )}
                </div>
              </div>
              <p className="image-tip">A clear, landscape image helps the event stand out.</p>
            </div>
            <label className="description-field">Description<textarea name="description" value={form.description} onChange={updateForm} required rows="3" placeholder="Describe the experience, venue, and highlights..." /></label>
            <button className="admin-primary" type="submit" disabled={isSubmitting}>{isSubmitting ? <><LoaderCircle className="spinner" size={17} /> {editingId ? 'Saving...' : 'Creating...'}</> : <><Plus size={18} /> {editingId ? 'Save Changes' : 'Create Event'}</>}</button>
          </form>
          <aside className="seat-panel">
            <span>SEAT MANAGEMENT</span>
            <h2>Add seats</h2>
            <form onSubmit={addSeats}>
              <label>
                Event
                <select value={effectiveSeatEventId} onChange={(item) => setSeatEventId(item.target.value)}>
                  {eventList.map((event) => <option value={event.id} key={event.id}>{event.title}</option>)}
                </select>
              </label>
              {selectedSeatEvent && (
                <div className="seat-summary-card">
                  <div className="seat-summary-grid">
                    <div>
                      <span>Previous / Total</span>
                      <strong>{selectedSeatEvent.totalSeats}</strong>
                    </div>
                    <div>
                      <span>Available Seats</span>
                      <strong>{selectedSeatEvent.seatsAvailable}</strong>
                    </div>
                  </div>
                  {pendingSeatAdd > 0 && (
                    <div className="seat-summary-preview">
                      <span>After adding +{pendingSeatAdd}</span>
                      <strong>{selectedSeatEvent.seatsAvailable + pendingSeatAdd} / {selectedSeatEvent.totalSeats + pendingSeatAdd}</strong>
                    </div>
                  )}
                </div>
              )}
              <label>
                Seats to add
                <input type="number" min="1" step="1" value={seatInput} onChange={(item) => setSeatInput(item.target.value)} required placeholder="e.g. 25" />
              </label>
              <button type="submit" disabled={!eventList.length}>Add Seats</button>
            </form>
          </aside>
        </div>
        <section className="admin-table-section"><div className="section-heading"><div><span className="eyebrow">SEAT AVAILABILITY</span><h2>Inventory Dashboard</h2></div></div><div className="admin-table-wrap"><table><thead><tr><th>Event</th><th>Total Seats</th><th>Available Seats</th><th>Booked Seats</th><th>Occupancy</th><th>Last Updated</th><th>Status</th></tr></thead><tbody>{seatInventory.map((item) => <tr key={item.event_id}><td><strong>{item.event_name}</strong></td><td>{item.total_seats}</td><td>{item.seats_available}</td><td>{item.booked_seats}</td><td>{Number(item.occupancy_percentage).toFixed(2)}%</td><td>{item.last_updated ? formatBookingDate(item.last_updated) : '-'}</td><td><span className={`status-pill ${item.status === 'cancelled' ? 'cancelled' : item.status === 'inactive' ? 'closed' : 'confirmed'}`}>{item.status}</span></td></tr>)}</tbody></table></div></section>
        <section className="admin-table-section"><div className="section-heading"><div><span className="eyebrow">EVENT DIRECTORY</span><h2>Manage Events</h2></div></div><div className="admin-table-wrap"><table><thead><tr><th>Event</th><th>Code</th><th>Date</th><th>Seats</th><th>Status</th><th>Actions</th></tr></thead><tbody>{eventList.map((event) => <tr key={event.id}><td><strong>{event.title}</strong><small>{event.location}</small></td><td>{event.code}</td><td>{event.date}<small>{event.time}</small></td><td>{event.seatsAvailable}/{event.totalSeats}</td><td><span className={`status-pill ${event.status === 'cancelled' ? 'cancelled' : eventHasStarted(event) ? 'closed' : 'confirmed'}`}>{event.status === 'cancelled' ? 'Cancelled' : eventHasStarted(event) ? 'Started' : 'Active'}</span></td><td><div className="table-actions"><button type="button" onClick={() => editEvent(event)}>Edit</button><button type="button" onClick={() => cancelEvent(event.id)} disabled={event.status === 'cancelled'}>Cancel</button><button type="button" className="danger" onClick={() => deleteEvent(event.id)}>Delete</button></div></td></tr>)}</tbody></table></div></section>
      </section>
    </main>
  )
}

function AdminBookings({ session, bookings, eventList, setBookings, setEventList }) {
  if (!session) return <Navigate to="/login" replace />
  if (!isActiveAdminSession(session)) return <Navigate to="/admin/login" replace />

  const cancelBooking = async (booking) => {
    if (booking.status !== 'confirmed') return
    const event = eventList.find((item) => item.id === booking.eventId)
    if (event && eventHasStarted(event)) {
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: 'Tickets cannot be cancelled after the event starts.' }))
      return
    }
    try {
      await authorizedRequest(
        `/api/bookings/${booking.id}/cancel`,
        { method: 'POST' },
        session.token,
      )
      setBookings((current) => current.map((item) => item.id === booking.id ? { ...item, status: 'cancelled' } : item))
      setEventList((current) => current.map((item) => item.id === booking.eventId ? { ...item, seatsAvailable: item.seatsAvailable + booking.ticketCount } : item))
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: 'Booking cancelled successfully.' }))
    } catch (requestError) {
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: requestError.message }))
    }
  }

  return (
    <main className="inner-page admin-page"><header className="admin-header"><div><span>ADMIN CONTROL</span><h1>Booking Management</h1></div><NavLink to="/admin">Back to Events</NavLink></header><section className="admin-content"><section className="admin-table-section"><div className="section-heading"><div><span className="eyebrow">ALL BOOKINGS</span><h2>Tickets & Reservations</h2></div></div><div className="admin-table-wrap"><table><thead><tr><th>User</th><th>Event</th><th>Tickets</th><th>Total</th><th>Booked</th><th>Status</th><th>Action</th></tr></thead><tbody>{bookings.map((booking) => { const event = eventList.find((item) => item.id === booking.eventId); return <tr key={booking.id}><td><strong>{booking.userName}</strong><small>{booking.userEmail}</small></td><td>{event?.title || 'Unavailable'}</td><td>{booking.ticketCount}</td><td>₹{booking.totalPrice.toLocaleString('en-IN')}</td><td>{formatBookingDate(booking.bookingDate)}</td><td><span className={`status-pill ${booking.status}`}>{booking.status}</span></td><td><button type="button" className="table-cancel" disabled={booking.status !== 'confirmed'} onClick={() => cancelBooking(booking)}>Cancel</button></td></tr> })}</tbody></table></div></section></section></main>
  )
}

function Profile({ session }) {
  if (!session) return <Navigate to="/login" replace />
  const user = session.user || {}
  return (
    <main className="inner-page profile-page">
      <section className="profile-card">
        <span className="profile-large">{(user.name || user.username || 'U').charAt(0).toUpperCase()}</span>
        <span className="eyebrow">ACCOUNT</span>
        <h1>{user.name || user.username || 'Eventora User'}</h1>
        <p>{user.email || 'Email unavailable'}</p>
      </section>
    </main>
  )
}

function About() {
  return <main className="inner-page simple-page"><section className="simple-hero"><span>ABOUT EVENTORA</span><h1>Live moments deserve remarkable experiences.</h1><p>Eventora brings concerts, sports, festivals and cultural gatherings together in one considered ticketing experience.</p></section></main>
}

function Contact() {
  const [sent, setSent] = useState(false)
  return <main className="inner-page contact-page"><section className="simple-hero"><span>CONTACT</span><h1>How can we help?</h1></section><section className="contact-grid"><div className="contact-details"><div><Mail /><span><small>Email</small><strong>support@eventora.com</strong></span></div><div><Phone /><span><small>Phone</small><strong>+91 1800 123 4567</strong></span></div></div><form className="contact-form" onSubmit={(event) => { event.preventDefault(); setSent(true); event.currentTarget.reset() }}>{sent && <div className="form-success">Your message is ready for support review.</div>}<label>Name<input required name="name" /></label><label>Email<input required type="email" name="email" /></label><label>Message<textarea required name="message" rows="5" /></label><button type="submit">Send Message</button></form></section></main>
}

function App() {
  const [session, setSession] = useState(readSession)
  const [eventList, setEventList] = useState(() => readStored('eventora_events', events))
  const [bookings, setBookings] = useState(() => readStored('eventora_bookings', []))
  const [toast, setToast] = useState('')

  useEffect(() => {
    const show = (event) => {
      setToast(event.detail)
      window.clearTimeout(show.timer)
      show.timer = window.setTimeout(() => setToast(''), 2600)
    }
    window.addEventListener('eventora-toast', show)
    return () => window.removeEventListener('eventora-toast', show)
  }, [])

  useEffect(() => {
    const expireSession = () => {
      setSession(null)
      window.location.assign('/admin/login')
    }
    window.addEventListener('eventora-session-expired', expireSession)
    return () => window.removeEventListener('eventora-session-expired', expireSession)
  }, [])

  useEffect(() => {
    localStorage.setItem('eventora_events', JSON.stringify(eventList))
  }, [eventList])

  useEffect(() => {
    localStorage.setItem('eventora_bookings', JSON.stringify(bookings))
  }, [bookings])

  useEffect(() => {
    let active = true
    authorizedRequest('/api/events/')
      .then((items) => {
        if (!active || !Array.isArray(items)) return
        const mapped = items.map((item) => {
          const date = new Date(item.event_date)
          return {
            id: item.event_id,
            code: item.event_code,
            title: item.event_name,
            category: item.category,
            datetime: item.event_date,
            date: new Intl.DateTimeFormat('en-IN', { month: 'short', day: '2-digit' }).format(date),
            time: new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(date),
            location: item.venue,
            price: Number(item.ticket_price),
            seatsAvailable: item.seats_available,
            totalSeats: item.total_seats,
            status: item.status || 'active',
            image: resolveEventImage(item.image_url) || eventImage(item.event_name, item.category),
            description: item.description || `${item.category} event at ${item.venue}.`,
          }
        })
        setEventList(mapped)
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!session?.token) return
    let active = true
    const path = session.user.role === 'admin' ? '/api/bookings/admin' : '/api/bookings/my'
    authorizedRequest(path, {}, session.token)
      .then((items) => {
        if (!active || !Array.isArray(items)) return
        setBookings(items.map((item) => ({
          id: item.booking_id,
          userId: item.user_id,
          userName: item.user_name || session.user.name,
          userEmail: item.user_email || session.user.email,
          eventId: item.event_id,
          ticketCount: item.tickets,
          totalPrice: Number(item.total_price),
          bookingDate: item.booking_date,
          status: item.status,
        })))
      })
      .catch(() => {})
    return () => { active = false }
  }, [session])


  const setAuth = (nextSession) => {
    localStorage.setItem('eventora_session', JSON.stringify(nextSession))
    setSession(nextSession)
  }
  const logout = () => {
    localStorage.removeItem('eventora_session')
    setSession(null)
  }

  const bookTickets = async (event, ticketCount) => {
    if (!session) {
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: 'Please login to book tickets.' }))
      return
    }
    if (event.status === 'cancelled') return window.dispatchEvent(new CustomEvent('eventora-toast', { detail: 'This event has been cancelled.' }))
    if (eventHasStarted(event)) return window.dispatchEvent(new CustomEvent('eventora-toast', { detail: 'This event has already started.' }))
    if (!Number.isInteger(ticketCount) || ticketCount < 1) return window.dispatchEvent(new CustomEvent('eventora-toast', { detail: 'Ticket count must be a whole number of at least 1.' }))
    if (ticketCount > event.seatsAvailable) return window.dispatchEvent(new CustomEvent('eventora-toast', { detail: `Only ${event.seatsAvailable} seats are available.` }))

    try {
      const booking = await authorizedRequest(
        '/api/bookings/',
        { method: 'POST', body: JSON.stringify({ event_id: event.id, tickets: ticketCount }) },
        session.token,
      )
      const localBooking = {
        id: booking.booking_id,
        userId: session.user.id,
        userName: session.user.name,
        userEmail: session.user.email,
        eventId: booking.event_id,
        ticketCount: booking.tickets,
        totalPrice: Number(booking.total_price),
        bookingDate: booking.booking_date,
        status: booking.status,
      }
      setBookings((current) => [localBooking, ...current])
      setEventList((current) => current.map((item) => item.id === event.id ? { ...item, seatsAvailable: item.seatsAvailable - ticketCount } : item))
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: `${ticketCount} ticket${ticketCount > 1 ? 's' : ''} booked successfully.` }))
    } catch (requestError) {
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: requestError.message }))
    }
  }

  const cancelUserBooking = async (bookingId) => {
    const target = bookings.find((booking) => booking.id === bookingId)
    if (!target || target.status !== 'confirmed') return
    if (target.userId !== session?.user?.id) return
    const event = eventList.find((item) => item.id === target.eventId)
    if (!event || event.status === 'cancelled' || eventHasStarted(event)) return
    try {
      await authorizedRequest(
        `/api/bookings/${bookingId}/cancel`,
        { method: 'POST' },
        session.token,
      )
      setBookings((current) => current.map((booking) => booking.id === bookingId ? { ...booking, status: 'cancelled' } : booking))
      setEventList((events) => events.map((item) => item.id === target.eventId ? { ...item, seatsAvailable: item.seatsAvailable + target.ticketCount } : item))
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: 'Booking cancelled and seats returned.' }))
    } catch (requestError) {
      window.dispatchEvent(new CustomEvent('eventora-toast', { detail: requestError.message }))
    }
  }

  return (
    <>
      <Routes>
        <Route path="/" element={<Layout session={session} onLogout={logout}><Home eventList={eventList} session={session} onBook={bookTickets} /></Layout>} />
        <Route path="/events" element={<Layout session={session} onLogout={logout}><EventsPage eventList={eventList} session={session} onBook={bookTickets} /></Layout>} />
        <Route path="/events/:id" element={<Layout session={session} onLogout={logout}><EventDetail session={session} eventList={eventList} onBook={bookTickets} /></Layout>} />
        <Route path="/about" element={<Layout session={session} onLogout={logout}><About /></Layout>} />
        <Route path="/contact" element={<Layout session={session} onLogout={logout}><Contact /></Layout>} />
        <Route path="/profile" element={<Layout session={session} onLogout={logout}><Profile session={session} /></Layout>} />
        <Route path="/bookings" element={<Layout session={session} onLogout={logout}><MyBookings session={session} bookings={bookings} eventList={eventList} onCancel={cancelUserBooking} /></Layout>} />
        <Route path="/admin" element={<Layout session={session} onLogout={logout}><AdminPage session={session} eventList={eventList} bookings={bookings} setEventList={setEventList} setBookings={setBookings} /></Layout>} />
        <Route path="/admin/bookings" element={<Layout session={session} onLogout={logout}><AdminBookings session={session} bookings={bookings} eventList={eventList} setBookings={setBookings} setEventList={setEventList} /></Layout>} />
        <Route path="/admin/login" element={<AdminLogin onAuth={setAuth} />} />
        <Route path="/login" element={<AuthPage mode="login" onAuth={setAuth} />} />
        <Route path="/register" element={<AuthPage mode="register" onAuth={setAuth} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  )
}

export default App
