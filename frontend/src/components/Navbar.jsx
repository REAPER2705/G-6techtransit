import { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  Bus, Home, Users, Navigation, MapPin, UserCheck, Gauge,
  Shield, User, LogOut, Menu, X, ChevronRight, ChevronDown
} from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileExpanded, setMobileExpanded] = useState({});
  const profileRef = useRef(null);
  const dropdownRef = useRef(null);

  const isActive = (path) => location.pathname === path;

  const getHomeRoute = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'driver') return '/driver';
    if (user.role === 'student') return '/student';
    return '/login';
  };

  const homeRoute = getHomeRoute();

  // Build navigation categories filtered strictly by existing user.role permissions
  const navSections = useMemo(() => {
    if (!user) return [];

    if (user.role === 'admin') {
      return [
        {
          key: 'passenger',
          label: 'Passenger',
          icon: Users,
          items: [
            { to: '/admin/students', icon: Users, label: 'Students' },
          ],
        },
        {
          key: 'staff',
          label: 'Staff',
          icon: UserCheck,
          items: [
            { to: '/admin/drivers', icon: UserCheck, label: 'Drivers' },
          ],
        },
        {
          key: 'admin',
          label: 'Admin',
          icon: Shield,
          extraActivePaths: ['/admin/stops'],
          items: [
            { to: '/admin/buses', icon: Bus, label: 'Buses' },
            { to: '/admin/routes', icon: Navigation, label: 'Routes' },
            { to: '/admin/assignments', icon: MapPin, label: 'Assign' },
          ],
        },
      ];
    }

    if (user.role === 'driver') {
      return [
        {
          key: 'staff',
          label: 'Staff',
          icon: UserCheck,
          items: [
            { to: '/driver', icon: Navigation, label: 'Driver Console' },
            { to: '/driver-sim', icon: Gauge, label: 'Drive Simulator' },
            { to: '/profile', icon: User, label: 'My Profile' },
          ],
        },
      ];
    }

    if (user.role === 'student') {
      return [
        {
          key: 'passenger',
          label: 'Passenger',
          icon: Users,
          items: [
            { to: '/student', icon: MapPin, label: 'Live Bus Tracking' },
            { to: '/profile', icon: User, label: 'My Profile & Stop' },
          ],
        },
      ];
    }

    return [];
  }, [user]);

  const isSectionActive = (section) =>
    section.items.some((item) => isActive(item.to)) ||
    (section.extraActivePaths?.some((path) => isActive(path)) ?? false);

  // Close drawer, dropdowns on route change, and expand active mobile section
  useEffect(() => {
    setDrawerOpen(false);
    setProfileOpen(false);
    setOpenDropdown(null);

    const activeSection = navSections.find((section) => isSectionActive(section));
    if (activeSection) {
      setMobileExpanded((prev) => ({ ...prev, [activeSection.key]: true }));
    }
  }, [location.pathname, navSections]);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    const handlePointerDown = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setProfileOpen(false);
        setDrawerOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Bottom nav for mobile (student/driver)
  const getMobileNav = () => {
    if (user?.role === 'student') {
      return [
        { to: '/student', icon: Home, label: 'Track' },
        { to: '/profile', icon: User, label: 'Profile' },
      ];
    }
    if (user?.role === 'driver') {
      return [
        { to: '/driver', icon: Navigation, label: 'Drive' },
        { to: '/profile', icon: User, label: 'Profile' },
      ];
    }
    return [];
  };

  const mobileNav = getMobileNav();

  const toggleMobileSubmenu = (menu) => {
    setMobileExpanded((prev) => ({
      ...prev,
      [menu]: !prev[menu],
    }));
  };

  const handleToggleDropdown = (key) => {
    setProfileOpen(false);
    setOpenDropdown((prev) => (prev === key ? null : key));
  };

  return (
    <>
      {/* ===== Top Header Bar ===== */}
      <header className="nav-header">
        <div className="nav-inner">
          {/* Left — Acropolis Logo */}
          <Link to={homeRoute} className="nav-logo" aria-label="Tech Transit Home">
            <img
              src="/acropolis.png"
              alt="Acropolis Institute"
              className="nav-logo-img"
            />
          </Link>

          {/* Center — Desktop Role-Based Navigation */}
          {user && (
            <nav className="nav-center" ref={dropdownRef} aria-label="Main Navigation">
              {/* HOME (Direct link to dashboard) */}
              <Link
                to={homeRoute}
                className={`nav-link ${isActive(homeRoute) ? 'nav-link-active' : ''}`}
                onClick={() => setOpenDropdown(null)}
              >
                <Home className="w-4 h-4" />
                <span className="nav-link-label">Home</span>
              </Link>

              {/* PASSENGER / STAFF / ADMIN Dropdowns */}
              {navSections.map((section) => {
                const SectionIcon = section.icon;
                const isOpen = openDropdown === section.key;
                const active = isSectionActive(section);

                return (
                  <div key={section.key} className="nav-dropdown-toggle">
                    <button
                      type="button"
                      onClick={() => handleToggleDropdown(section.key)}
                      className={`nav-dropdown-btn ${active ? 'nav-dropdown-btn-active' : ''} ${isOpen ? 'nav-dropdown-btn-open' : ''}`}
                      aria-expanded={isOpen}
                      aria-haspopup="menu"
                    >
                      <SectionIcon className="w-4 h-4" />
                      <span className="nav-link-label">{section.label}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {isOpen && (
                      <div className="nav-dropdown-menu" role="menu">
                        {section.items.map(({ to, icon: ItemIcon, label }) => (
                          <Link
                            key={to}
                            to={to}
                            role="menuitem"
                            onClick={() => setOpenDropdown(null)}
                            className={`nav-dropdown-item ${isActive(to) ? 'active' : ''}`}
                          >
                            <ItemIcon className="w-4 h-4 shrink-0" />
                            <span>{label}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          )}

          {/* Right — Profile & Logout Actions */}
          <div className="nav-right">
            {user && (
              <div className="nav-profile-wrap" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => {
                    setOpenDropdown(null);
                    setProfileOpen((prev) => !prev);
                  }}
                  className="nav-avatar-btn"
                  title="Profile"
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                >
                  <User className="w-[1.15rem] h-[1.15rem]" />
                </button>
                {profileOpen && (
                  <div className="nav-dropdown" role="menu">
                    <div className="nav-dropdown-header">
                      <p className="nav-dropdown-name">{user.name || user.username}</p>
                      <p className="nav-dropdown-role">{user.role}</p>
                    </div>
                    <div className="nav-dropdown-divider" />
                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className={`nav-dropdown-item ${isActive('/profile') ? 'active' : ''}`}
                    >
                      <User className="w-4 h-4" />
                      <span>My Profile</span>
                      <ChevronRight className="w-4 h-4 ml-auto opacity-40" />
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={logout}
                      className="nav-dropdown-item nav-dropdown-danger"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {user && (
              <button
                type="button"
                onClick={logout}
                className="nav-icon-btn nav-logout-btn"
                title="Logout"
              >
                <LogOut className="w-[1.15rem] h-[1.15rem]" />
              </button>
            )}

            {!user && (
              <Link to="/login" className="nav-login-btn">Login</Link>
            )}

            {user && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="nav-icon-btn nav-hamburger"
                title="Menu"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ===== Mobile Slide-in Drawer ===== */}
      {drawerOpen && (
        <div className="nav-drawer-overlay" onClick={() => setDrawerOpen(false)}>
          <aside className="nav-drawer" onClick={(e) => e.stopPropagation()} aria-label="Mobile Navigation">
            <div className="nav-drawer-head">
              <div className="nav-drawer-logo">
                <img
                  src="/acropolis.png"
                  alt="Acropolis Institute"
                  className="nav-logo-img"
                />
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="nav-drawer-close"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {user && (
              <div className="nav-drawer-user">
                <div className="nav-drawer-avatar">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <p className="nav-drawer-username">{user.name || user.username}</p>
                  <p className="nav-drawer-userrole">{user.role}</p>
                </div>
              </div>
            )}

            <nav className="nav-drawer-links">
              <Link
                to={homeRoute}
                onClick={() => setDrawerOpen(false)}
                className={`nav-drawer-link ${isActive(homeRoute) ? 'nav-drawer-link-active' : ''}`}
              >
                <Home className="w-5 h-5" />
                <span>Home</span>
                {isActive(homeRoute) && <span className="nav-drawer-active-dot" />}
              </Link>

              {navSections.map((section) => {
                const SectionIcon = section.icon;
                const expanded = Boolean(mobileExpanded[section.key]);
                const active = isSectionActive(section);

                return (
                  <div key={section.key} className="nav-drawer-group">
                    <button
                      type="button"
                      onClick={() => toggleMobileSubmenu(section.key)}
                      className={`nav-drawer-link has-submenu ${active ? 'nav-drawer-link-active' : ''}`}
                      aria-expanded={expanded}
                    >
                      <div className="flex items-center gap-3">
                        <SectionIcon className="w-5 h-5" />
                        <span>{section.label}</span>
                      </div>
                      <ChevronRight
                        className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-90' : ''}`}
                      />
                    </button>

                    {expanded && (
                      <div className="nav-drawer-submenu">
                        {section.items.map(({ to, icon: ItemIcon, label }) => (
                          <Link
                            key={to}
                            to={to}
                            onClick={() => setDrawerOpen(false)}
                            className={`nav-drawer-submenu-item ${isActive(to) ? 'active' : ''}`}
                          >
                            <ItemIcon className="w-4 h-4 shrink-0" />
                            <span>{label}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="nav-drawer-footer">
              <Link
                to="/profile"
                onClick={() => setDrawerOpen(false)}
                className={`nav-drawer-link ${isActive('/profile') ? 'nav-drawer-link-active' : ''}`}
              >
                <User className="w-5 h-5" />
                <span>My Profile</span>
                {isActive('/profile') && <span className="nav-drawer-active-dot" />}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="nav-drawer-link nav-drawer-link-danger"
              >
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ===== Mobile Bottom Navigation (Student/Driver only) ===== */}
      {user && (user.role === 'student' || user.role === 'driver') && mobileNav.length > 0 && (
        <nav className="nav-bottom">
          <div className="nav-bottom-inner">
            {mobileNav.map(({ to, icon: Icon, label }) => (
              <Link
                key={to}
                to={to}
                className={`nav-bottom-link ${isActive(to) ? 'nav-bottom-active' : ''}`}
              >
                <Icon className={`w-6 h-6 ${isActive(to) ? 'nav-bottom-icon-active' : ''}`} />
                <span className="nav-bottom-label">{label}</span>
              </Link>
            ))}
            <button
              type="button"
              onClick={logout}
              className="nav-bottom-link nav-bottom-danger"
            >
              <LogOut className="w-6 h-6" />
              <span className="nav-bottom-label">Logout</span>
            </button>
          </div>
        </nav>
      )}
    </>
  );
};

export default Navbar;
