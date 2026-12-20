import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'

const NAV_LINKS = [
  { label: 'About Us',    href: '/about',      page: null, newTab: true },
  { label: 'Services',    href: '/services',   page: null, newTab: true },
  { label: 'Testimonials', href: '/testimonials', page: null, newTab: true },
  { label: 'Course Fees', href: '/course-fees', page: null, newTab: true },
  { label: 'Courses',     href: '/courses',    page: null, newTab: true },
  { label: 'Blogs',       href: '/blogs',      page: null, newTab: true },
  { label: 'Contact Us',  href: '/contact',    page: null, newTab: true },
]

const DASHBOARD_LINKS = [
  { label: '🎓 Student Dashboard', href: '/student-dashboard' },
  { label: '📋 Tutor Dashboard',   href: '/tutor-dashboard'   },
  { label: '👨‍👩‍👧 Parent Portal',    href: '/parent-portal'     },
]

export default function Navigation() {
  const { isDark, toggle } = useTheme()
  const [isOpen,      setIsOpen]      = useState(false)
  const [isScrolled,  setIsScrolled]  = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const [showLearnDropdown, setShowLearnDropdown] = useState(false)
  const [showPortalDropdown, setShowPortalDropdown] = useState(false)
  const [showMobilePortalDropdown, setShowMobilePortalDropdown] = useState(false)
  const location  = useLocation()
  const navigate  = useNavigate()
  const isHome    = location.pathname === '/'
  const servicesRef = useRef(null)
  const learnRef = useRef(null)
  const portalRef = useRef(null)
  const desktopPortalRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => { setIsOpen(false); setShowPortalDropdown(false); setShowMobilePortalDropdown(false); setShowDropdown(false); setShowLearnDropdown(false) }, [location])

  useEffect(() => {
    function handleClickOutside(e) {
      if (servicesRef.current && servicesRef.current.contains(e.target)) return
      setShowDropdown(false)
    }

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('touchstart', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [showDropdown])

  useEffect(() => {
    function handleClickOutside(e) {
      if (learnRef.current && learnRef.current.contains(e.target)) return
      setShowLearnDropdown(false)
    }

    if (showLearnDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('touchstart', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [showLearnDropdown])

  useEffect(() => {
    function handleDesktopPortalClickOutside(e) {
      const insideDesktop = desktopPortalRef.current?.contains(e.target)
      if (!insideDesktop) {
        setShowPortalDropdown(false)
      }
    }

    if (showPortalDropdown) {
      document.addEventListener('mousedown', handleDesktopPortalClickOutside)
      document.addEventListener('touchstart', handleDesktopPortalClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleDesktopPortalClickOutside)
      document.removeEventListener('touchstart', handleDesktopPortalClickOutside)
    }
  }, [showPortalDropdown])

  useEffect(() => {
    function handleMobilePortalClickOutside(e) {
      const insideMobile = portalRef.current?.contains(e.target)
      if (!insideMobile) {
        setShowMobilePortalDropdown(false)
      }
    }

    if (showMobilePortalDropdown) {
      document.addEventListener('mousedown', handleMobilePortalClickOutside)
      document.addEventListener('touchstart', handleMobilePortalClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleMobilePortalClickOutside)
      document.removeEventListener('touchstart', handleMobilePortalClickOutside)
    }
  }, [showMobilePortalDropdown])

  function handleNavClick(link) {
    setIsOpen(false)
    setShowDropdown(false)
    if (link.page === null) {
      navigate(link.href)
      return
    }
    if (isHome) {
      const el = document.querySelector(link.href)
      el?.scrollIntoView({ behavior: 'smooth' })
    } else {
      navigate('/' + link.href)
    }
  }

  function handleBookDemo() {
    setIsOpen(false)
    if (isHome) {
      document.querySelector('#booking-team-section')?.scrollIntoView({ behavior: 'smooth' })
    } else {
      navigate('/#booking-team-section')
    }
  }

  const navBase = `fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
    isScrolled || !isHome
      ? 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-md'
      : 'bg-transparent'
  }`

  return (
    <header className={navBase} role="banner">
      <div className="section-wrap">
        <div className="flex items-center justify-between h-12">

          {/* ── Logo ── */}
          <Link to="/" className="flex items-center gap-1.5 shrink-0" aria-label="SkillBridge Tutors home">
            <img
              src="/Images/skillbridge_logo_only.png"
              alt="SkillBridge logo"
              className="h-7 w-auto"
              loading="eager"
            />
            <span className={`font-heading font-bold text-sm tracking-wide hidden sm:block ${
              isScrolled || !isHome ? 'text-brand-600 dark:text-white' : 'text-white'
            }`}>
              SkillBridge Tutors
            </span>
          </Link>

          {/* ── Desktop Nav ── */}
          <nav className="hidden lg:flex items-center gap-0" aria-label="Main navigation">
            {NAV_LINKS.map(link => {
              if (link.label === 'Services') {
                return (
                  <div
                    key="services"
                    className="relative"
                    ref={servicesRef}
                    onMouseEnter={() => setShowDropdown(true)}
                  >
                    <button
                      onClick={() => setShowDropdown(s => !s)}
                      className={`px-2 py-1 rounded text-xs font-medium transition-colors duration-150 ${
                        isScrolled || !isHome
                          ? 'text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800'
                          : 'text-white/90 hover:text-white hover:bg-white/10'
                      }`}
                      aria-haspopup="true"
                      aria-expanded={showDropdown}
                    >
                      Services
                    </button>

                    <div className={`absolute right-0 mt-2 w-48 rounded-lg shadow-lg ring-1 ring-slate-200 dark:ring-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-transform duration-150 ${showDropdown ? 'scale-100 opacity-100' : 'scale-95 opacity-0 pointer-events-none'}`}>
                      <a href="/gcse-maths-tutor" onClick={(e) => { e.preventDefault(); window.open(`${window.location.origin}/gcse-maths-tutor`, '_blank', 'noopener,noreferrer'); setShowDropdown(false); }} rel="noopener noreferrer" className="block px-4 py-3 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:underline">GCSE Maths Tutor</a>
                      <a href="/maths-a-level-tutor" onClick={(e) => { e.preventDefault(); window.open(`${window.location.origin}/maths-a-level-tutor`, '_blank', 'noopener,noreferrer'); setShowDropdown(false); }} rel="noopener noreferrer" className="block px-4 py-3 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:underline">Maths A Level Tutor</a>
                      <a href="/maths-tutor" onClick={(e) => { e.preventDefault(); window.open(`${window.location.origin}/maths-tutor`, '_blank', 'noopener,noreferrer'); setShowDropdown(false); }} rel="noopener noreferrer" className="block px-4 py-3 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:underline">Maths Tutor</a>
                    </div>
                  </div>
                )
              }

              if (link.newTab || link.href.startsWith('http') || link.href.startsWith('/#/')) {
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => {
                      if (link.newTab) {
                        e.preventDefault();
                        const url = link.href.startsWith('http') 
                          ? link.href 
                          : `${window.location.origin}${link.href}`;
                        window.open(url, '_blank', 'noopener,noreferrer');
                      }
                    }}
                    target={!link.newTab ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className={`px-2 py-1 rounded text-xs font-medium transition-colors duration-150 hover:underline ${
                      isScrolled || !isHome
                        ? 'text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800'
                        : 'text-white/90 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {link.label}
                  </a>
                )
              }

              return (
                <button
                  key={link.label}
                  onClick={() => handleNavClick(link)}
                  className={`px-2 py-1 rounded text-xs font-medium transition-colors duration-150 ${
                    isScrolled || !isHome
                      ? 'text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800'
                      : 'text-white/90 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {link.label}
                </button>
              )
            })}

          </nav>

          {/* ── Right Actions ── */}
          <div className="hidden lg:flex items-center gap-1.5">
            {/* Learn Dropdown */}
            <div className="relative" ref={learnRef}>
              <button
                onClick={() => setShowLearnDropdown(s => !s)}
                onMouseEnter={() => setShowLearnDropdown(true)}
                className={`px-2 py-1 rounded text-xs font-medium transition-colors duration-150 ${
                  isScrolled || !isHome
                    ? 'text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800'
                    : 'text-white/90 hover:text-white hover:bg-white/10'
                }`}
                title="Learning Tools"
              >
                🎓 Learn
              </button>

              <div className={`absolute right-0 mt-2 w-56 rounded-lg shadow-lg ring-1 ring-slate-200 dark:ring-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-transform duration-150 ${showLearnDropdown ? 'scale-100 opacity-100' : 'scale-95 opacity-0 pointer-events-none'}`}
                onMouseLeave={() => setShowLearnDropdown(false)}
              >
                <button
                  onClick={() => { navigate('/daily-math-facts'); setShowLearnDropdown(false) }}
                  className="w-full text-left px-4 py-3 text-sm text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-800 hover:underline"
                >
                  📚 Daily Math Facts
                </button>
                <div className="border-t border-slate-200 dark:border-slate-700"></div>
                <button
                  onClick={() => { navigate('/quiz'); setShowLearnDropdown(false) }}
                  className="w-full text-left px-4 py-3 text-sm text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-800 hover:underline"
                >
                  📝 Maths Quizzes
                </button>
              </div>
            </div>

            {/* Divider */}
            <div className={`h-5 w-px ${isScrolled || !isHome ? 'bg-slate-300 dark:bg-slate-700' : 'bg-white/20'}`}></div>

            {/* Social links */}
            <a
              href="https://www.instagram.com/skillbridge_tutors"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow SkillBridge Tutors on Instagram"
              className={`p-1.5 rounded transition-colors ${
                isScrolled || !isHome
                  ? 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-pink-500'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </a>
            <a
              href="https://www.youtube.com/channel/UCMdk0Qp-nYmfo7BUexyCDRg"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit SkillBridge Tutors on YouTube"
              className={`p-1.5 rounded transition-colors ${
                isScrolled || !isHome
                  ? 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-red-600'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
              </svg>
            </a>

            {/* Theme toggle */}
            <button
              onClick={toggle}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`p-1.5 rounded transition-colors ${
                isScrolled || !isHome
                  ? 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              {isDark ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd"/>
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"/>
                </svg>
              )}
            </button>

            <div className="relative" ref={desktopPortalRef}>
              <button
                onClick={() => setShowPortalDropdown(p => !p)}
                className="inline-flex items-center justify-center rounded-full border border-white/80 bg-white px-3.5 py-2 text-sm font-bold text-slate-900 shadow-[0_10px_24px_rgba(15,23,42,0.2)] transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-700 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
                aria-label="Open the portal menu"
                aria-haspopup="true"
                aria-expanded={showPortalDropdown}
              >
                Login
              </button>

              <div className={`absolute right-0 z-50 mt-2 w-36 overflow-hidden rounded-lg bg-white shadow-lg ring-1 ring-slate-200 transition-transform duration-150 dark:bg-slate-900 dark:ring-slate-800 ${showPortalDropdown ? 'scale-100 opacity-100' : 'pointer-events-none scale-95 opacity-0'}`}>
                <Link to="/student/login" onClick={() => setShowPortalDropdown(false)} className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Student</Link>
                <Link to="/teacher/login" onClick={() => setShowPortalDropdown(false)} className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Teacher</Link>
                <div className="h-px bg-slate-200 dark:bg-slate-700 my-1" />
                <Link to="/teacher/apply" onClick={() => setShowPortalDropdown(false)} className="block px-4 py-2.5 text-sm text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-700/50 font-medium">💼 Apply as Teacher</Link>
              </div>
            </div>
            <button
              onClick={handleBookDemo}
              className="btn-primary text-sm py-1.5 px-4 animate-blink"
            >
              Book Free Demo
            </button>
          </div>

          {/* ── Mobile Controls ── */}
          <div className="flex lg:hidden items-center gap-2">
            <div className="relative" ref={portalRef}>
              <button
                onClick={() => setShowMobilePortalDropdown(p => !p)}
                aria-label="Open the portal menu"
                aria-haspopup="true"
                aria-expanded={showMobilePortalDropdown}
                className={`rounded-full border px-3 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 ${isScrolled || !isHome ? 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white' : 'border-white/80 bg-white text-slate-900 shadow-[0_10px_20px_rgba(15,23,42,0.18)]'}`}
              >
                Portal
              </button>

              <div className={`absolute right-0 z-50 mt-2 w-36 overflow-hidden rounded-lg bg-white shadow-lg ring-1 ring-slate-200 transition-transform duration-150 dark:bg-slate-900 dark:ring-slate-800 ${showMobilePortalDropdown ? 'scale-100 opacity-100' : 'pointer-events-none scale-95 opacity-0'}`}>
                <Link to="/student/login" onClick={() => setShowMobilePortalDropdown(false)} className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Student</Link>
                <Link to="/teacher/login" onClick={() => setShowMobilePortalDropdown(false)} className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Teacher</Link>
                <div className="h-px bg-slate-200 dark:bg-slate-700 my-1" />
                <Link to="/teacher/apply" onClick={() => setShowMobilePortalDropdown(false)} className="block px-4 py-2.5 text-sm text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-700/50 font-medium">💼 Apply as Teacher</Link>
              </div>
            </div>
            <button
              onClick={toggle}
              aria-label="Toggle theme"
              className={`p-2 rounded-lg ${isScrolled || !isHome ? 'text-slate-600 dark:text-slate-400' : 'text-white/80'}`}
            >
              {isDark ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd"/>
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"/>
                </svg>
              )}
            </button>
            <button
              onClick={() => setIsOpen(p => !p)}
              aria-label={isOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isOpen}
              className={`p-2 rounded-lg ${isScrolled || !isHome ? 'text-slate-600 dark:text-slate-400' : 'text-white'}`}
            >
              {isOpen ? (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile Menu ── */}
      <div className={`lg:hidden transition-all duration-300 overflow-hidden ${isOpen ? 'max-h-screen opacity-100' : 'max-h-0 opacity-0'}`}>
        <div className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 px-4 py-3 space-y-1">
          {NAV_LINKS.map(link => {
            if (link.label === 'Services') {
              return (
                <div key="mobile-services" className="space-y-1">
                  <button className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300" onClick={() => { /* noop - expand in future */ }}>
                    Services
                  </button>
                  <div className="pl-4">
                    <a href="/gcse-maths-tutor" onClick={(e) => { e.preventDefault(); window.open(`${window.location.origin}/gcse-maths-tutor`, '_blank', 'noopener,noreferrer'); }} rel="noopener noreferrer" className="block px-4 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800 hover:underline">GCSE Maths Tutor</a>
                    <a href="/maths-a-level-tutor" onClick={(e) => { e.preventDefault(); window.open(`${window.location.origin}/maths-a-level-tutor`, '_blank', 'noopener,noreferrer'); }} rel="noopener noreferrer" className="block px-4 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800 hover:underline">Maths A Level Tutor</a>
                    <a href="/maths-tutor" onClick={(e) => { e.preventDefault(); window.open(`${window.location.origin}/maths-tutor`, '_blank', 'noopener,noreferrer'); }} rel="noopener noreferrer" className="block px-4 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800 hover:underline">Maths Tutor</a>
                  </div>
                </div>
              )
            }

            if (link.newTab || link.href.startsWith('http') || link.href.startsWith('/#/')) {
              return (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => {
                    if (link.newTab) {
                      e.preventDefault();
                      const url = link.href.startsWith('http') 
                        ? link.href 
                        : `${window.location.origin}${link.href}`;
                      window.open(url, '_blank', 'noopener,noreferrer');
                    }
                  }}
                  target={!link.newTab ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="w-full text-left block px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors"
                >
                  {link.label}
                </a>
              )
            }

            return (
              <button
                key={link.label}
                onClick={() => handleNavClick(link)}
                className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {link.label}
              </button>
            )
          })}

          {/* Mobile Learn Menu */}
          <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3 mt-3">
            <p className="px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Learning Tools</p>
            <button
              onClick={() => { navigate('/daily-math-facts'); setIsOpen(false) }}
              className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              📚 Daily Math Facts
            </button>
            <button
              onClick={() => { navigate('/quiz'); setIsOpen(false) }}
              className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              📝 Maths Quizzes
            </button>
          </div>

          <div className="flex items-center gap-3 border-t border-slate-100 dark:border-slate-800 pt-4 mt-3 px-4">
            <a
              href="https://www.instagram.com/skillbridge_tutors"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow SkillBridge Tutors on Instagram"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-pink-500 hover:text-pink-500 dark:border-slate-700 dark:text-slate-300"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </a>
            <a
              href="https://www.youtube.com/channel/UCMdk0Qp-nYmfo7BUexyCDRg"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit SkillBridge Tutors on YouTube"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-red-500 hover:text-red-500 dark:border-slate-700 dark:text-slate-300"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
              </svg>
            </a>
          </div>

          <button
            onClick={handleBookDemo}
            className="w-full mt-4 btn-primary justify-center"
          >
            Book Free Demo
          </button>
        </div>
      </div>
    </header>
  )
}
