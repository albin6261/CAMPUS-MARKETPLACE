import { GraduationCap, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="dash-shell">
      <header className="dash-topbar">
        <div className="dash-brand">
          <div className="dash-brand-icon">
            <GraduationCap size={22} />
          </div>
          <div>
            <div className="dash-brand-title">Campus Marketplace</div>
            <div className="dash-brand-sub">{subtitle}</div>
          </div>
        </div>

        <div className="dash-user-area">
          <div className="dash-user-chip">
            <span className="dash-role-pill">{user?.role}</span>
            <span className="user-name-text" style={{ fontSize: '0.86rem', fontWeight: 700 }}>
              {user?.fullName}
            </span>
          </div>

          <button type="button" className="dash-logout-btn" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="dash-main">
        {title && (
          <div className="dash-hero">
            <div>
              <h1>{title}</h1>
              <p>
                Signed in as <strong>{user?.fullName}</strong> ({user?.email}
                {user?.registerNumber ? ` • ${user.registerNumber}` : ''})
              </p>
            </div>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
