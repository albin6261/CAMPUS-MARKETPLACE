import { ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROLE_DASHBOARD_MAP, useAuth } from '../context/AuthContext';

export default function UnauthorizedPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleBackToMyPortal() {
    if (user && ROLE_DASHBOARD_MAP[user.role]) {
      navigate(ROLE_DASHBOARD_MAP[user.role]);
    } else {
      navigate('/login');
    }
  }

  return (
    <div className="unauth-page">
      <div className="unauth-card">
        <ShieldAlert size={48} color="#b91c1c" />
        <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Access Denied</h1>
        <p style={{ color: '#64748b', fontSize: '0.92rem', lineHeight: 1.55 }}>
          Your current role (<strong>{user?.role || 'GUEST'}</strong>) does not have permission to
          view this dashboard. Role permissions are enforced by the backend database.
        </p>
        <div style={{ display: 'flex', gap: '10px', width: '100%', marginTop: '8px' }}>
          <button
            type="button"
            className="submit-btn"
            style={{ flex: 1 }}
            onClick={handleBackToMyPortal}
          >
            Go to My Dashboard
          </button>
          <button
            type="button"
            className="btn-sm"
            style={{ height: '48px', padding: '0 16px' }}
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
