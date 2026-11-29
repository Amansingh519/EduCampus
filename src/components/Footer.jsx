import { BookOpen, Mail, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand">
            <span className="brand-mark"><BookOpen size={20} /></span>
            <span>Edu<span className="brand-accent">Campus</span></span>
          </Link>
          <p>A connected campus experience that helps students learn and faculty teach with confidence.</p>
        </div>
        <div>
          <h3>Explore</h3>
          <a href="/#about">About us</a>
          <a href="/#features">Features</a>
          <a href="/#how-it-works">How it works</a>
        </div>
        <div>
          <h3>Get in touch</h3>
          <span className="footer-contact"><Mail size={16} /> hello@educampus.example</span>
          <span className="footer-contact"><MapPin size={16} /> Built for campus communities</span>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} EduCampus. All rights reserved.</span>
        <span>Learn. Teach. Grow.</span>
      </div>
    </footer>
  )
}
