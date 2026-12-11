import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react'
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
  const youthDropdownRef = useRef<HTMLDetailsElement | null>(null)
  const exploreDropdownRef = useRef<HTMLDetailsElement | null>(null)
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

  // React does not support controlling <details open>. Hover only sets the
  // native element state so the summary click/keyboard toggle and the panel can
  // never desync and leave the dropdown stuck open.
  const closeAllDropdowns = useCallback(() => {
    if (youthDropdownRef.current) youthDropdownRef.current.open = false
    if (exploreDropdownRef.current) exploreDropdownRef.current.open = false
  }, [])

  const openYouthDropdown = (event: ReactPointerEvent<HTMLDetailsElement>) => {
    if (event.pointerType !== 'mouse' || !canHoverOpen()) return
    clearAllCloseTimers()
    if (exploreDropdownRef.current) exploreDropdownRef.current.open = false
    if (youthDropdownRef.current) youthDropdownRef.current.open = true
  }

  const closeYouthDropdown = (event: ReactPointerEvent<HTMLDetailsElement>) => {
    if (event.pointerType !== 'mouse' || !canHoverOpen()) return
    clearYouthClose()
    youthCloseTimer.current = window.setTimeout(() => {
      youthCloseTimer.current = null
      if (youthDropdownRef.current) youthDropdownRef.current.open = false
    }, HOVER_CLOSE_DELAY)
  }

  const openExploreDropdown = (event: ReactPointerEvent<HTMLDetailsElement>) => {
    if (event.pointerType !== 'mouse' || !canHoverOpen()) return
    clearAllCloseTimers()
    if (youthDropdownRef.current) youthDropdownRef.current.open = false
    if (exploreDropdownRef.current) exploreDropdownRef.current.open = true
  }

  const closeExploreDropdown = (event: ReactPointerEvent<HTMLDetailsElement>) => {
    if (event.pointerType !== 'mouse' || !canHoverOpen()) return
    clearExploreClose()
    exploreCloseTimer.current = window.setTimeout(() => {
      exploreCloseTimer.current = null
      if (exploreDropdownRef.current) exploreDropdownRef.current.open = false
    }, HOVER_CLOSE_DELAY)
  }

  const toggleMobileDropdown = (
    event: ReactMouseEvent<HTMLElement>,
    target: 'youth' | 'explore',
  ) => {
    if (!window.matchMedia('(max-width: 760px)').matches) return

    event.preventDefault()
    const targetRef = target === 'youth' ? youthDropdownRef : exploreDropdownRef
    const otherRef = target === 'youth' ? exploreDropdownRef : youthDropdownRef
    const nextOpen = !targetRef.current?.open

    if (otherRef.current) otherRef.current.open = false
    if (targetRef.current) targetRef.current.open = nextOpen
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

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen)
    return () => document.body.classList.remove('menu-open')
  }, [menuOpen])

  return (
    <header className="site-header" data-menu-open={String(menuOpen)}>
      <Link className="brand" to="/" aria-label="District Youth Office Swat home">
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
        <NavLink to="/" end><House className="ui-icon" aria-hidden="true" />Home</NavLink>
        <details
          ref={youthDropdownRef}
          className="nav-dropdown"
          data-current={String(youthPaths.some((path) => pathname.startsWith(path)))}
          onPointerEnter={openYouthDropdown}
          onPointerLeave={closeYouthDropdown}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              clearYouthClose()
              if (youthDropdownRef.current) youthDropdownRef.current.open = false
              event.currentTarget.querySelector('summary')?.focus()
            }
          }}
        >
          <summary onClick={(event) => toggleMobileDropdown(event, 'youth')}>
            Youth of Swat <ChevronDown className="ui-icon" aria-hidden="true" />
          </summary>
          <div className="nav-dropdown__menu">
            <NavLink to="/emerging-youth"><Sprout className="ui-icon" aria-hidden="true" />Emerging Youth</NavLink>
            <NavLink to="/talented-youth"><Award className="ui-icon" aria-hidden="true" />Talented Youth</NavLink>
          </div>
        </details>
        <details
          ref={exploreDropdownRef}
          className="nav-dropdown nav-dropdown--explore"
          data-current={String(explorePaths.some((path) => pathname.startsWith(path)))}
          onPointerEnter={openExploreDropdown}
          onPointerLeave={closeExploreDropdown}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              clearExploreClose()
              if (exploreDropdownRef.current) exploreDropdownRef.current.open = false
              event.currentTarget.querySelector('summary')?.focus()
            }
          }}
        >
          <summary onClick={(event) => toggleMobileDropdown(event, 'explore')}>
            Explore <ChevronDown className="ui-icon" aria-hidden="true" />
          </summary>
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
