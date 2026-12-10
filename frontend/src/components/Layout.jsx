import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Building2, Compass, LayoutDashboard, LogIn, LogOut, Menu, Search, UserRound, X, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../auth';

function Brand() {
  return <NavLink to="/" className="brand" aria-label="SpaceMatch home"><span className="brand-mark"><Building2 size={19} strokeWidth={2.2} /></span><span>space<span className="brand-light">match</span><i>.</i></span></NavLink>;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const links = [
    { to: '/', label: 'Explore spaces', icon: Compass, show: true },
    { to: '/bookings', label: 'My requests', icon: ClipboardList, show: user?.role === 'RENTER' },
    { to: '/owner', label: 'Owner studio', icon: LayoutDashboard, show: user?.role === 'OWNER' },
    { to: '/admin', label: 'Administration', icon: LayoutDashboard, show: user?.role === 'ADMIN' },
  ].filter((item) => item.show);
  const title = location.pathname === '/owner' ? 'Owner studio' : location.pathname === '/admin' ? 'Administration' : location.pathname === '/bookings' ? 'My requests' : location.pathname === '/profile' ? 'Your profile' : location.pathname === '/login' || location.pathname === '/register' ? 'Welcome' : 'Discover spaces';

  function signOut() { logout(); navigate('/'); setMenuOpen(false); }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top"><Brand /><button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          {links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={18} /><span>{label}</span>{to === '/' && <ArrowUpRight className="nav-arrow" size={14} />}</NavLink>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note"><span className="note-dot" /><div><b>Thoughtful matching</b><p>Better spaces begin with better information.</p></div></div>
          {user ? (
            <button className="account-row" onClick={() => { navigate('/profile'); setMenuOpen(false); }}><span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span><span className="account-copy"><b>{user.name}</b><small>{user.role.toLowerCase()} account</small></span><UserRound size={16} className="account-arrow" /></button>
          ) : <div className="sidebar-guest"><span className="avatar guest-avatar"><UserRound size={17} /></span><span><b>Guest visitor</b><small>Explore the marketplace</small></span></div>}
        </div>
      </aside>
      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={19} /></button><span className="breadcrumb">Marketplace <span>/</span> <b>{title}</b></span></div>
          <div className="topbar-actions">
            <span className="topbar-caption"><span className="live-dot" /> A more considered way to find space</span>
            {user ? <><button className="top-profile" onClick={() => navigate('/profile')}><span className="avatar avatar-small">{user.name?.slice(0, 1).toUpperCase()}</span><span>{user.name.split(' ')[0]}</span></button><button className="icon-button signout-button" onClick={signOut} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button></> : <button className="button button-dark button-small" onClick={() => navigate('/login')}><LogIn size={15} /> Sign in</button>}
          </div>
        </header>
        <div className="page-content"><Outlet /></div>
        <footer className="site-footer"><span>© {new Date().getFullYear()} SpaceMatch</span><span>Find room for your idea.</span></footer>
      </main>
    </div>
  );
}
