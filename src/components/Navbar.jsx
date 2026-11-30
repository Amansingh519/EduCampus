import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { BookOpen, Menu, X } from 'lucide-react'

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="site-header">
      <div className="container nav-wrap">
        <Link to="/" className="brand" onClick={closeMenu} aria-label="EduCampus home">
          <span className="brand-mark"><BookOpen size={21} /></span>
          <span>Edu<span className="brand-accent">Campus</span></span>
        </Link>

        <button
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>

        <nav id="primary-navigation" className={`nav-links ${menuOpen ? 'nav-open' : ''}`}>
          <a href="/#about" onClick={closeMenu}>About</a>
          <a href="/#features" onClick={closeMenu}>Features</a>
          <a href="/#how-it-works" onClick={closeMenu}>How it works</a>
          <a href="/#live-classes" onClick={closeMenu}>Live classes</a>
          <div className="nav-actions">
            <NavLink to="/login" className="button button-ghost" onClick={closeMenu}>Log in</NavLink>
            <NavLink to="/register" className="button button-primary button-small" onClick={closeMenu}>Get started</NavLink>
          </div>
        </nav>
      </div>
    </header>
  )
}
