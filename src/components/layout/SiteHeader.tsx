import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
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

const HOVER_CLOSE_DELAY = 160

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [openDropdown, setOpenDropdown] = useState<'youth' | 'explore' | null>(null)
  const youthDropdownRef = useRef<HTMLDivElement | null>(null)
  const exploreDropdownRef = useRef<HTMLDivElement | null>(null)
  const youthCloseTimer = useRef<number | null>(null)
  const exploreCloseTimer = useRef<number | null>(null)
  const { pathname } = useLocation()

  const clearYouthClose = useCallback(() => {
    if (youthCloseTimer.current !== null) {
      window.clearTimeout(youthCloseTimer.current)
      youthCloseTimer.current = null
    }
  }, [])

  const clearExploreClose = useCallback(() => {
    if (exploreCloseTimer.current !== null) {
      window.clearTimeout(exploreCloseTimer.current)
      exploreCloseTimer.current = null
    }
  }, [])

  const clearAllCloseTimers = useCallback(() => {
    clearYouthClose()
    clearExploreClose()
  }, [clearYouthClose, clearExploreClose])

  // Keep one explicit menu state for touch, keyboard and desktop hover so the
  // trigger and panel cannot desync or require a second tap.
  const closeAllDropdowns = useCallback(() => {
    setOpenDropdown(null)
  }, [])

  const openYouthDropdown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || !canHoverOpen()) return
    clearAllCloseTimers()
    setOpenDropdown('youth')
  }

  const closeYouthDropdown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || !canHoverOpen()) return
    clearYouthClose()
    youthCloseTimer.current = window.setTimeout(() => {
      youthCloseTimer.current = null
      setOpenDropdown((current) => current === 'youth' ? null : current)
    }, HOVER_CLOSE_DELAY)
  }

  const openExploreDropdown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || !canHoverOpen()) return
    clearAllCloseTimers()
    setOpenDropdown('explore')
  }

  const closeExploreDropdown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || !canHoverOpen()) return
    clearExploreClose()
    exploreCloseTimer.current = window.setTimeout(() => {
      exploreCloseTimer.current = null
      setOpenDropdown((current) => current === 'explore' ? null : current)
    }, HOVER_CLOSE_DELAY)
  }

  const toggleDropdown = (target: 'youth' | 'explore') => {
    clearAllCloseTimers()
    setOpenDropdown(current => current === target ? null : target)
  }

  const handleNavigation = (targetPath: string) => {
    setMenuOpen(false)
    closeAllDropdowns()
    if (targetPath === pathname) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  useEffect(() => {
    clearAllCloseTimers()
    setMenuOpen(false)
    closeAllDropdowns()
  }, [pathname, clearAllCloseTimers, closeAllDropdowns])

  useEffect(() => () => clearAllCloseTimers(), [clearAllCloseTimers])

  useEffect(() => {
    if (!menuOpen) {
      clearAllCloseTimers()
      closeAllDropdowns()
    }
  }, [menuOpen, clearAllCloseTimers, closeAllDropdowns])

  useEffect(() => {
    const mobileNav = window.matchMedia('(max-width: 760px)')

    const closeDropdownOnMobile = (event: MediaQueryListEvent) => {
      if (event.matches) closeAllDropdowns()
    }

    if (mobileNav.matches) closeAllDropdowns()

    mobileNav.addEventListener('change', closeDropdownOnMobile)
    return () => mobileNav.removeEventListener('change', closeDropdownOnMobile)
  }, [closeAllDropdowns])

  return (
    <header className="site-header" data-menu-open={String(menuOpen)}>
      <Link className="brand" to="/" aria-label="District Youth Office Swat home" onClick={() => handleNavigation('/')}>
        <img className="brand__logo" src="/assets/images/dyo-swat-logo.png" alt="District Youth Affairs Swat logo" loading="eager" fetchPriority="high" />
        <span className="brand__copy">District Youth Affairs Swat<small>Khyber Pakhtunkhwa</small></span>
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
        <NavLink to="/" end onClick={() => handleNavigation('/')}><House className="ui-icon" aria-hidden="true" />Home</NavLink>
        <div
          ref={youthDropdownRef}
          className="nav-dropdown"
          data-open={String(openDropdown === 'youth')}
          data-current={String(youthPaths.some((path) => pathname.startsWith(path)))}
          onPointerEnter={openYouthDropdown}
          onPointerLeave={closeYouthDropdown}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              clearYouthClose()
              setOpenDropdown(null)
              event.currentTarget.querySelector<HTMLButtonElement>('.nav-dropdown__trigger')?.focus()
            }
          }}
        >
          <button className="nav-dropdown__trigger" type="button" aria-expanded={openDropdown === 'youth'} aria-controls="youth-navigation-menu" onClick={() => toggleDropdown('youth')}>
            Youth of Swat <ChevronDown className="ui-icon" aria-hidden="true" />
          </button>
          <div className="nav-dropdown__menu" id="youth-navigation-menu">
            <NavLink to="/emerging-youth" onClick={() => handleNavigation('/emerging-youth')}><Sprout className="ui-icon" aria-hidden="true" />Emerging Youth</NavLink>
            <NavLink to="/talented-youth" onClick={() => handleNavigation('/talented-youth')}><Award className="ui-icon" aria-hidden="true" />Talented Youth</NavLink>
          </div>
        </div>
        <div
          ref={exploreDropdownRef}
          className="nav-dropdown nav-dropdown--explore"
          data-open={String(openDropdown === 'explore')}
          data-current={String(explorePaths.some((path) => pathname.startsWith(path)))}
          onPointerEnter={openExploreDropdown}
          onPointerLeave={closeExploreDropdown}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              clearExploreClose()
              setOpenDropdown(null)
              event.currentTarget.querySelector<HTMLButtonElement>('.nav-dropdown__trigger')?.focus()
            }
          }}
        >
          <button className="nav-dropdown__trigger" type="button" aria-expanded={openDropdown === 'explore'} aria-controls="explore-navigation-menu" onClick={() => toggleDropdown('explore')}>
            Explore <ChevronDown className="ui-icon" aria-hidden="true" />
          </button>
          <div className="nav-dropdown__menu nav-dropdown__menu--explore" id="explore-navigation-menu">
            <NavLink to="/opportunities" onClick={() => handleNavigation('/opportunities')}><BriefcaseBusiness className="ui-icon" aria-hidden="true" />Opportunities &amp; Training</NavLink>
            <NavLink to="/services" onClick={() => handleNavigation('/services')}><HandHeart className="ui-icon" aria-hidden="true" />Youth Services</NavLink>
            <NavLink to="/jawan-markaz" onClick={() => handleNavigation('/jawan-markaz')}><Building2 className="ui-icon" aria-hidden="true" />Jawan Markaz</NavLink>
            <NavLink to="/mentors" onClick={() => handleNavigation('/mentors')}><UsersRound className="ui-icon" aria-hidden="true" />Mentors</NavLink>
            <NavLink to="/news" onClick={() => handleNavigation('/news')}><Newspaper className="ui-icon" aria-hidden="true" />News &amp; Notices</NavLink>
            <NavLink to="/gallery" onClick={() => handleNavigation('/gallery')}><Images className="ui-icon" aria-hidden="true" />Photo Gallery</NavLink>
            <NavLink to="/active-youth" onClick={() => handleNavigation('/active-youth')}><Award className="ui-icon" aria-hidden="true" />Active Youth</NavLink>
            <NavLink to="/youth-profiles" onClick={() => handleNavigation('/youth-profiles')}><UsersRound className="ui-icon" aria-hidden="true" />Youth Profiles</NavLink>
            <NavLink to="/contributions" onClick={() => handleNavigation('/contributions')}><HandHeart className="ui-icon" aria-hidden="true" />Contributions</NavLink>
            <NavLink to="/archive" onClick={() => handleNavigation('/archive')}><BookOpenText className="ui-icon" aria-hidden="true" />Reports &amp; Archive</NavLink>
            <NavLink to="/contact" onClick={() => handleNavigation('/contact')}><MessageSquareText className="ui-icon" aria-hidden="true" />Contact DYO</NavLink>
          </div>
        </div>
        {navItems.slice(1).map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={() => handleNavigation(to)} className={({ isActive }) => (isActive ? 'active' : undefined)}>
            <Icon className="ui-icon" aria-hidden="true" />{label}
          </NavLink>
        ))}
      </nav>

      <Link className="header-action" to="/register" onClick={() => handleNavigation('/register')}>
        <UserPlus className="ui-icon" aria-hidden="true" />Youth Register
      </Link>
    </header>
  )
}
