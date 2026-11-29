import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, ClipboardCheck, GraduationCap, Laptop, LibraryBig, MessageCircle, ShieldCheck, Sparkles, Users, Video, WalletCards, BellRing, ChartNoAxesColumnIncreasing } from 'lucide-react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'

const features = [
  { icon: ClipboardCheck, title: 'Attendance made simple', text: 'Keep track of attendance records and help students understand their progress.' },
  { icon: LibraryBig, title: 'Notes & study material', text: 'Organise learning resources by subject so students can find what they need.' },
  { icon: CalendarDays, title: 'Assignments & timetable', text: 'View upcoming work, due dates, class schedules, and academic activities.' },
  { icon: ChartNoAxesColumnIncreasing, title: 'Results & progress', text: 'Bring marks and academic progress into one convenient student space.' },
  { icon: Video, title: 'Live online classes', text: 'Join scheduled online classes from the student dashboard.' },
  { icon: BellRing, title: 'Useful notifications', text: 'Keep important announcements, class updates, and reminders together.' },
]

const steps = [
  { number: '01', title: 'Create your account', text: 'Register with your details and select your student or faculty role.' },
  { number: '02', title: 'Open your dashboard', text: 'Sign in to access a workspace designed for your role.' },
  { number: '03', title: 'Learn or teach', text: 'Access classes, resources, attendance, assignments, and updates in one place.' },
]

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="eyebrow"><Sparkles size={15} /> A smarter campus experience</div>
              <h1>One campus.<br /><span>More possibilities.</span></h1>
              <p className="hero-description">EduCampus brings students and faculty together with the tools they need to learn, teach, and stay organised — all in one place.</p>
              <div className="hero-actions">
                <Link to="/register" className="button button-primary button-large">Get started <ArrowRight size={18} /></Link>
                <a href="#how-it-works" className="button button-outline button-large">See how it works</a>
              </div>
              <div className="hero-trust"><span><CheckCircle2 size={16} /> Student-focused</span><span><CheckCircle2 size={16} /> Faculty-friendly</span><span><CheckCircle2 size={16} /> Easy to use</span></div>
            </div>
            <div className="hero-visual">
              <div className="visual-glow" />
              <div className="dashboard-preview">
                <div className="preview-top"><div><span className="preview-dot" /><span className="preview-dot" /><span className="preview-dot" /></div><span className="preview-label">EDUCAMPUS PORTAL</span></div>
                <div className="preview-welcome"><div><span className="preview-kicker">YOUR CAMPUS, CONNECTED</span><h3>Welcome back!</h3><p>Everything you need for today.</p></div><div className="preview-avatar"><GraduationCap size={24} /></div></div>
                <div className="preview-stats">
                  <div className="preview-stat"><span className="stat-icon purple"><BookOpen size={18} /></span><strong>My classes</strong><small>Learning hub</small></div>
                  <div className="preview-stat"><span className="stat-icon blue"><ClipboardCheck size={18} /></span><strong>Attendance</strong><small>Track progress</small></div>
                </div>
                <div className="preview-class"><div className="preview-class-icon"><Video size={19} /></div><div className="preview-class-text"><strong>Live learning</strong><span>Join classes from your dashboard</span></div><span className="preview-arrow"><ArrowRight size={17} /></span></div>
                <div className="preview-progress"><span>Stay on top of your learning</span><div><i /></div></div>
              </div>
              <div className="floating-note floating-note-top"><span className="floating-icon"><CalendarDays size={18} /></span><span><strong>Stay organised</strong><small>Classes & deadlines</small></span></div>
              <div className="floating-note floating-note-bottom"><span className="floating-icon green"><Users size={18} /></span><span><strong>One connected campus</strong><small>Students + faculty</small></span></div>
            </div>
          </div>
          <div className="hero-blob hero-blob-one" /><div className="hero-blob hero-blob-two" />
        </section>

        <section className="audience-strip">
          <div className="container audience-inner">
            <span>Built for the people who make a campus thrive</span>
            <div><span><GraduationCap size={19} /> Students</span><span><Users size={19} /> Faculty</span><span><Laptop size={19} /> Campus teams</span></div>
          </div>
        </section>

        <section className="section-padding" id="about">
          <div className="container about-grid">
            <div className="section-heading left-heading">
              <span className="section-label">ABOUT EDUCAMPUS</span>
              <h2>Campus life, organised in one place.</h2>
              <p>College life involves classes, assignments, attendance, resources, and important updates. EduCampus is designed to bring these everyday academic activities into one clear, easy-to-use platform.</p>
              <p>Students get a dedicated learning space, while faculty get tools to support their classes and manage academic work.</p>
              <Link to="/register" className="text-link">Explore EduCampus <ArrowRight size={17} /></Link>
            </div>
            <div className="about-card-grid">
              <article className="about-card about-card-purple"><span><BookOpen size={22} /></span><h3>Learn with clarity</h3><p>Find study resources, assignments, and academic updates.</p></article>
              <article className="about-card about-card-blue"><span><Users size={22} /></span><h3>Teach with ease</h3><p>Organise class activities and keep students informed.</p></article>
              <article className="about-card about-card-green"><span><ShieldCheck size={22} /></span><h3>Role-based spaces</h3><p>Give students and faculty their own relevant dashboard.</p></article>
              <article className="about-card about-card-orange"><span><MessageCircle size={22} /></span><h3>Stay connected</h3><p>Keep important announcements and class information together.</p></article>
            </div>
          </div>
        </section>

        <section className="section-padding features-section" id="features">
          <div className="container">
            <div className="section-heading centered-heading"><span className="section-label">WHAT YOU CAN DO</span><h2>Everything important, within reach.</h2><p>A simple academic workspace designed around everyday campus needs.</p></div>
            <div className="feature-grid">
              {features.map(({ icon: Icon, title, text }) => <article className="feature-card" key={title}><span className="feature-icon"><Icon size={23} /></span><h3>{title}</h3><p>{text}</p><span className="feature-line" /></article>)}
            </div>
          </div>
        </section>

        <section className="section-padding how-section" id="how-it-works">
          <div className="container">
            <div className="section-heading centered-heading"><span className="section-label">HOW IT WORKS</span><h2>Three steps to get connected.</h2><p>Start with your account and use the tools that match your role.</p></div>
            <div className="steps-grid">
              {steps.map(step => <article className="step-card" key={step.number}><span className="step-number">{step.number}</span><h3>{step.title}</h3><p>{step.text}</p></article>)}
            </div>
          </div>
        </section>

        <section className="section-padding live-section" id="live-classes">
          <div className="container live-card">
            <div className="live-copy"><span className="section-label section-label-light">LEARNING WITHOUT BOUNDARIES</span><h2>Bring your classroom online.</h2><p>Faculty can schedule online sessions and students can find upcoming classes from their dashboard. Live video will be connected through a meeting provider in a later implementation phase.</p><Link to="/register" className="button button-white button-large">Join EduCampus <ArrowRight size={18} /></Link></div>
            <div className="live-art"><div className="live-screen"><div className="live-screen-top"><span /><span /><span /></div><div className="live-screen-content"><div className="teacher-avatar"><GraduationCap size={35} /></div><div className="live-lines"><i /><i /><i /></div></div><div className="live-screen-footer"><span><Video size={15} /> Online class</span><span className="live-status">Planned feature</span></div></div><div className="live-mini-card"><Video size={20} /><span><strong>Live sessions</strong><small>Learn together</small></span></div></div>
          </div>
        </section>

        <section className="section-padding role-section">
          <div className="container"><div className="section-heading centered-heading"><span className="section-label">MADE FOR YOUR ROLE</span><h2>A dedicated space for everyone.</h2></div><div className="role-grid"><article className="role-card"><span className="role-icon student-role-icon"><GraduationCap size={25} /></span><h3>For students</h3><p>Access attendance, study materials, assignments, timetable, results, fee information, and upcoming live classes.</p><Link to="/register?role=student" className="text-link">Get started as a student <ArrowRight size={16} /></Link></article><article className="role-card"><span className="role-icon faculty-role-icon"><Users size={25} /></span><h3>For faculty</h3><p>Manage class resources, attendance, assignments, marks, announcements, and scheduled live sessions.</p><Link to="/register?role=faculty" className="text-link">Get started as faculty <ArrowRight size={16} /></Link></article></div></div>
        </section>

        <section className="bottom-cta"><div className="container bottom-cta-inner"><div><span className="section-label">YOUR CAMPUS JOURNEY STARTS HERE</span><h2>Ready to make learning simpler?</h2><p>Join a more organised learning and teaching experience.</p></div><Link to="/register" className="button button-primary button-large">Create an account <ArrowRight size={18} /></Link></div></section>
      </main>
      <Footer />
    </>
  )
}
