import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import CampusBusGraphic from '../components/CampusBusGraphic';
import {
  MapPin, Navigation, Users, UserCheck, Bell,
  ArrowRight, LogIn, Menu, X, GraduationCap, ClipboardList
} from 'lucide-react';

const FEATURES = [
  {
    icon: MapPin,
    title: 'Live Bus Tracking',
    description:
      'Track active campus buses in real time on interactive maps with live GPS updates and public tracking links.'
  },
  {
    icon: Users,
    title: 'Passenger Management',
    description:
      'Provide students with live ETA views, assigned stop details, and missed-bus redirect support.'
  },
  {
    icon: UserCheck,
    title: 'Staff & Driver Management',
    description:
      'Manage driver accounts, vehicle assignments, and live trip start, GPS broadcast, and SOS controls.'
  },
  {
    icon: Navigation,
    title: 'Route Management',
    description:
      'Build and update campus bus routes with sequential stops, geospatial paths, and segment travel times.'
  },
  {
    icon: GraduationCap,
    title: 'Student Management',
    description:
      'Onboard and manage student accounts individually or via bulk CSV import with clear assignment status.'
  },
  {
    icon: ClipboardList,
    title: 'Trip Assignment',
    description:
      'Assign students to specific buses and stops while keeping fleet capacity and route coverage organized.'
  },
  {
    icon: Bell,
    title: 'Real-time Notifications',
    description:
      'Deliver instant proximity and stop-arrival alerts alongside live trip status updates.'
  }
];

const LandingPage = () => {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dashboardRoute = user
    ? user.role === 'admin'
      ? '/admin'
      : user.role === 'driver'
        ? '/driver'
        : '/student'
    : '/login';

  const ctaLabel = user ? 'Go to Dashboard' : 'Get Started';

  return (
    <div className="lp-root" id="home">
      {/* ===== Public Navigation Bar ===== */}
      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <a href="#home" className="lp-brand" aria-label="Acropolis Institute Home">
            <img src="/acropolis.png" alt="Acropolis Institute" className="lp-brand-logo" />
          </a>

          <nav className="lp-nav-links" aria-label="Landing Navigation">
            <a href="#home" className="lp-nav-link">Home</a>
            <a href="#features" className="lp-nav-link">Features</a>
            <Link to="/track" className="lp-nav-link">Track Bus</Link>
          </nav>

          <div className="lp-nav-actions">
            <Link to={dashboardRoute} className="lp-nav-cta">
              <LogIn className="w-4 h-4" />
              <span>{user ? 'Dashboard' : 'Login'}</span>
            </Link>

            <button
              type="button"
              className="lp-mobile-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lp-mobile-menu">
            <a href="#home" className="lp-mobile-link" onClick={() => setMobileMenuOpen(false)}>
              Home
            </a>
            <a href="#features" className="lp-mobile-link" onClick={() => setMobileMenuOpen(false)}>
              Features
            </a>
            <Link to="/track" className="lp-mobile-link" onClick={() => setMobileMenuOpen(false)}>
              Track Bus
            </Link>
            <Link
              to={dashboardRoute}
              className="lp-mobile-cta"
              onClick={() => setMobileMenuOpen(false)}
            >
              <LogIn className="w-4 h-4" />
              <span>{user ? 'Go to Dashboard' : 'Get Started / Login'}</span>
            </Link>
          </div>
        )}
      </header>

      {/* ===== Hero Section ===== */}
      <section className="lp-hero">
        <img
          src="/acropolis-campus.jpg"
          alt="Acropolis Institute of Technology and Research, Indore Campus"
          className="lp-hero-img"
        />
        <div className="lp-hero-overlay" aria-hidden="true" />

        <div className="lp-container lp-hero-inner flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="lp-hero-content">
            <div className="lp-hero-badge">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>ACROPOLIS INSTITUTE OF TECHNOLOGY AND RESEARCH, INDORE</span>
            </div>

            <h1 className="lp-hero-title">
              Smart Campus <span className="lp-hero-title-accent">Transportation</span>
            </h1>

            <p className="lp-hero-lead">Connecting Every Journey Across Campus.</p>

            <p className="lp-hero-subtitle">
              &ldquo;Experience smarter, safer and more convenient campus transportation with Tech Transit.&rdquo;
            </p>

            <div className="lp-hero-actions">
              <Link to={dashboardRoute} className="lp-btn-primary">
                <span>{ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/track" className="lp-btn-secondary">
                <MapPin className="w-4 h-4" />
                <span>Track Live Bus</span>
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-center lg:justify-end shrink-0">
            <CampusBusGraphic />
          </div>
        </div>
      </section>

      {/* ===== Platform Features ===== */}
      <section className="lp-section lp-section-surface" id="features">
        <div className="lp-container">
          <div className="lp-section-head">
            <span className="lp-section-eyebrow">Platform Features</span>
            <h2 className="lp-section-title">Campus Transportation Management</h2>
            <p className="lp-section-desc">
              Unified tools for live tracking, route coordination, student onboarding, and fleet
              operations.
            </p>
          </div>

          <div className="lp-features-flex">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <article key={title} className="lp-feature-card">
                <div className="lp-feature-icon">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="lp-feature-title">{title}</h3>
                <p className="lp-feature-desc">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Footer ===== */}
      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <div className="lp-footer-brand">
            <div className="lp-footer-logos">
              <img src="/acropolis.png" alt="Acropolis Institute" className="lp-footer-logo-img" />
              <div>
                <p className="lp-footer-title">Tech Transit</p>
                <p className="lp-footer-inst">
                  Acropolis Institute of Technology and Research, Indore
                </p>
              </div>
            </div>
          </div>

          <div className="lp-footer-nav">
            <ul className="lp-footer-links">
              <li><a href="#home">Home</a></li>
              <li><a href="#features">Features</a></li>
              <li><Link to="/track">Track Bus</Link></li>
              <li><Link to={dashboardRoute}>{user ? 'Dashboard' : 'Login'}</Link></li>
            </ul>
          </div>
        </div>

        <div className="lp-container lp-footer-bottom">
          <p>
            &copy; {new Date().getFullYear()} Acropolis Institute of Technology and Research, Indore.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
