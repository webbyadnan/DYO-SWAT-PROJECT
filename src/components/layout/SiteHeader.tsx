import { useEffect, useState } from 'react'
import {
  Award,
  BookOpenText,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronDown,
  Folder,
  HandHeart,
  House,
  Images,
  Info,
  Landmark,
  MessageSquareText,
  Newspaper,
  Sprout,
  UserPlus,
  UsersRound,
} from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import './SiteHeader.css'

const navItems = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/officials', label: 'Leaders', icon: Landmark },
  { to: '/projects', label: 'Projects', icon: Folder },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/about', label: 'About', icon: Info },
]

const youthPaths = ['/emerging-youth', '/talented-youth']
const explorePaths = [
  '/opportunities',
  '/services',
  '/jawan-markaz',
  '/mentors',
  '/news',
  '/gallery',
  '/active-youth',
  '/youth-profiles',
  '/contributions',
  '/archive',
  '/contact',
]

const canHoverOpen = () =>
  window.matchMedia('(min-width: 761px) and (hover: hover)').matches

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [youthOpen, setYouthOpen] = useState(false)
  const [exploreOpen, setExploreOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    setMenuOpen(false)
    setYouthOpen(false)
    setExploreOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) {
      setYouthOpen(false)
      setExploreOpen(false)
    }
  }, [menuOpen])

  useEffect(() => {
    const mobileNav = window.matchMedia('(max-width: 760px)')

    const closeDropdownOnMobile = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setYouthOpen(false)
        setExploreOpen(false)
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
        <img className="brand__logo" src="/assets/images/District Youth Affairs Swat Logo.png" alt="DYO-SWAT-LOGO" />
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
          data-current={String(youthPaths.some((path) => pathname.startsWith(path)))}
          open={youthOpen}
          onMouseEnter={() => {
            if (canHoverOpen()) {
              setExploreOpen(false)
              setYouthOpen(true)
            }
          }}
          onMouseLeave={() => {
            if (canHoverOpen()) setYouthOpen(false)
          }}
          onToggle={(event) => {
            setYouthOpen(event.currentTarget.open)
            if (event.currentTarget.open) setExploreOpen(false)
          }}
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
        <details
          className="nav-dropdown nav-dropdown--explore"
          data-current={String(explorePaths.some((path) => pathname.startsWith(path)))}
          open={exploreOpen}
          onMouseEnter={() => {
            if (canHoverOpen()) {
              setYouthOpen(false)
              setExploreOpen(true)
            }
          }}
          onMouseLeave={() => {
            if (canHoverOpen()) setExploreOpen(false)
          }}
          onToggle={(event) => {
            setExploreOpen(event.currentTarget.open)
            if (event.currentTarget.open) setYouthOpen(false)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setExploreOpen(false)
              event.currentTarget.querySelector('summary')?.focus()
            }
          }}
        >
          <summary>Explore <ChevronDown className="ui-icon" aria-hidden="true" /></summary>
          <div className="nav-dropdown__menu nav-dropdown__menu--explore">
            <NavLink to="/opportunities"><BriefcaseBusiness className="ui-icon" aria-hidden="true" />Opportunities &amp; Training</NavLink>
            <NavLink to="/services"><HandHeart className="ui-icon" aria-hidden="true" />Youth Services</NavLink>
            <NavLink to="/jawan-markaz"><Building2 className="ui-icon" aria-hidden="true" />Jawan Markaz</NavLink>
            <NavLink to="/mentors"><UsersRound className="ui-icon" aria-hidden="true" />Mentors</NavLink>
            <NavLink to="/news"><Newspaper className="ui-icon" aria-hidden="true" />News &amp; Notices</NavLink>
            <NavLink to="/gallery"><Images className="ui-icon" aria-hidden="true" />Photo Gallery</NavLink>
            <NavLink to="/active-youth"><Award className="ui-icon" aria-hidden="true" />Active Youth</NavLink>
            <NavLink to="/youth-profiles"><UsersRound className="ui-icon" aria-hidden="true" />Youth Profiles</NavLink>
            <NavLink to="/contributions"><HandHeart className="ui-icon" aria-hidden="true" />Contributions</NavLink>
            <NavLink to="/archive"><BookOpenText className="ui-icon" aria-hidden="true" />Reports &amp; Archive</NavLink>
            <NavLink to="/contact"><MessageSquareText className="ui-icon" aria-hidden="true" />Contact DYO</NavLink>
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
