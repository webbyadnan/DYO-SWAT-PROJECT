import { useEffect, useState } from 'react'
import { Award, CalendarDays, ChevronDown, Folder, House, Info, Landmark, MessageSquareText, Sprout, UserPlus } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import './SiteHeader.css'

const navItems = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/officials', label: 'Leaders', icon: Landmark },
  { to: '/projects', label: 'Projects', icon: Folder },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/about', label: 'About', icon: Info },
  { to: '/contact', label: 'Contact', icon: MessageSquareText },
]

const canHoverOpen = () =>
  window.matchMedia('(min-width: 761px) and (hover: hover)').matches

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [youthOpen, setYouthOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    setMenuOpen(false)
    setYouthOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) {
      setYouthOpen(false)
    }
  }, [menuOpen])

  useEffect(() => {
    const mobileNav = window.matchMedia('(max-width: 760px)')

    const closeDropdownOnMobile = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setYouthOpen(false)
      }
    }

    if (mobileNav.matches) {
      setYouthOpen(false)
    }

    mobileNav.addEventListener('change', closeDropdownOnMobile)
    return () => mobileNav.removeEventListener('change', closeDropdownOnMobile)
  }, [])

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen)
    return () => document.body.classList.remove('menu-open')
  }, [menuOpen])

  return (
    <header className="site-header" data-menu-open={String(menuOpen)}>
      <Link className="brand" to="/" aria-label="District Youth Office Swat home">
        <img className="brand__logo" src="/assets/images/dyo-swat-logo.png" alt="" />
        <span className="brand__copy">District Youth Office<small>Swat · Khyber Pakhtunkhwa</small></span>
      </Link>

      <button
        className="menu-button"
        type="button"
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
        onClick={() => setMenuOpen((current) => !current)}
      >
        <span className="menu-button__label">{menuOpen ? 'Close' : 'Menu'}</span>
        <span className="menu-button__icon" aria-hidden="true" />
      </button>

      <nav className="primary-nav" id="primary-navigation" aria-label="Primary navigation">
        <NavLink to="/" end><House className="ui-icon" aria-hidden="true" />Home</NavLink>
        <details
          className="nav-dropdown"
          open={youthOpen}
          onMouseEnter={() => {
            if (canHoverOpen()) setYouthOpen(true)
          }}
          onMouseLeave={() => {
            if (canHoverOpen()) setYouthOpen(false)
          }}
          onToggle={(event) => setYouthOpen(event.currentTarget.open)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setYouthOpen(false)
              event.currentTarget.querySelector('summary')?.focus()
            }
          }}
        >
          <summary>Youth of Swat <ChevronDown className="ui-icon" aria-hidden="true" /></summary>
          <div className="nav-dropdown__menu">
            <NavLink to="/emerging-youth"><Sprout className="ui-icon" aria-hidden="true" />Emerging Youth</NavLink>
            <NavLink to="/talented-youth"><Award className="ui-icon" aria-hidden="true" />Talented Youth</NavLink>
          </div>
        </details>
        {navItems.slice(1).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : undefined)}>
            <Icon className="ui-icon" aria-hidden="true" />{label}
          </NavLink>
        ))}
      </nav>

      <Link className="header-action" to="/register">
        <UserPlus className="ui-icon" aria-hidden="true" />Youth Register
      </Link>
    </header>
  )
}
