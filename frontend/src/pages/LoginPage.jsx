import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, ShoppingBag, Store } from 'lucide-react';
import BrandPanel from '../components/BrandPanel';
import RoleSelector from '../components/RoleSelector';
import LoginForm from '../components/LoginForm';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import { ROLE_DASHBOARD_MAP, useAuth } from '../context/AuthContext';

const PORTAL_META = {
  ADMIN: { label: 'Admin Portal', icon: ShieldCheck },
  BUYER: { label: 'Buyer Portal', icon: ShoppingBag },
  SELLER: { label: 'Seller Portal', icon: Store },
};

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRoleParam = (searchParams.get('role') || '').toUpperCase();
  const initialRole = ['ADMIN', 'BUYER', 'SELLER'].includes(initialRoleParam)
    ? initialRoleParam
    : 'BUYER';

  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [forgotModalRole, setForgotModalRole] = useState(null);

  useEffect(() => {
    if (user && ROLE_DASHBOARD_MAP[user.role]) {
      navigate(ROLE_DASHBOARD_MAP[user.role], { replace: true });
    }
  }, [user, navigate]);

  function handleRoleChange(role) {
    setSelectedRole(role);
    setError('');
  }

  async function handleLoginSubmit(credentials) {
    setError('');
    setLoading(true);

    try {
      const data = await login(credentials);
      const target = data?.redirectTo || ROLE_DASHBOARD_MAP[data?.user?.role];
      if (target) {
        navigate(target, { replace: true });
      }
    } catch (err) {
      if (err.response) {
        setError(
          err.response.data?.message ||
            `Authentication request failed (HTTP ${err.response.status}).`
        );
      } else {
        setError(
          'Unable to connect to the authentication server at http://localhost:5000. Please ensure the backend is running.'
        );
      }
    } finally {
      setLoading(false);
    }
  }

  const PortalIcon = PORTAL_META[selectedRole].icon;

  return (
    <div className="auth-page">
      <div className="auth-bg-grid" aria-hidden="true" />

      <div className="auth-container">
        <BrandPanel />

        <main className="auth-card">
          <div className="auth-card-header">
            <div>
              <h1>Welcome Back</h1>
              <p>Select your role below to sign in to Campus Marketplace.</p>
            </div>
            <span className={`portal-badge ${selectedRole === 'ADMIN' ? 'admin' : ''}`}>
              <PortalIcon size={14} />
              {PORTAL_META[selectedRole].label}
            </span>
          </div>

          <RoleSelector selectedRole={selectedRole} onSelectRole={handleRoleChange} />

          <LoginForm
            selectedRole={selectedRole}
            onSubmit={handleLoginSubmit}
            onOpenForgotPassword={(role) => setForgotModalRole(role)}
            error={error}
            loading={loading}
          />
        </main>
      </div>

      {forgotModalRole && (
        <ForgotPasswordModal
          selectedRole={forgotModalRole}
          onClose={() => setForgotModalRole(null)}
        />
      )}
    </div>
  );
}
