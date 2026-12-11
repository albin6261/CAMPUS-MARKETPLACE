import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  IdCard,
  Info,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Store,
} from 'lucide-react';

const ROLE_CONFIG = {
  ADMIN: {
    title: 'Admin Login',
    banner: 'Restricted portal for authorized campus administrators only.',
    identifierLabel: 'Admin Email / Username',
    identifierPlaceholder: 'admin@campusmarket.edu or admin',
    demoId: 'admin',
    demoPass: 'Admin@123',
    hasRememberMe: false,
    hasRegisterLink: false,
    buttonText: 'Sign In to Admin Portal',
    icon: ShieldCheck,
  },
  BUYER: {
    title: 'Buyer Login',
    banner: 'Browse campus listings, manage wishlists, and contact sellers.',
    identifierLabel: 'Student Email / Register Number',
    identifierPlaceholder: 'student@campus.edu or REG2026001',
    demoId: 'REG2026001',
    demoPass: 'Buyer@123',
    hasRememberMe: true,
    hasRegisterLink: true,
    buttonText: 'Sign In as Buyer',
    icon: ShoppingBag,
  },
  SELLER: {
    title: 'Seller Login',
    banner: 'Upload products, update availability, and respond to buyer requests.',
    identifierLabel: 'Student Email / Register Number',
    identifierPlaceholder: 'seller@campus.edu or REG2026002',
    demoId: 'REG2026002',
    demoPass: 'Seller@123',
    hasRememberMe: true,
    hasRegisterLink: true,
    buttonText: 'Sign In as Seller',
    icon: Store,
  },
};

export default function LoginForm({
  selectedRole,
  onSubmit,
  onOpenForgotPassword,
  error,
  loading,
}) {
  const config = ROLE_CONFIG[selectedRole];
  const isAdmin = selectedRole === 'ADMIN';
  const storageKey = `cm_remember_${selectedRole}`;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    setLocalError('');
    setPassword('');
    setShowPassword(false);

    if (config.hasRememberMe) {
      const savedId = localStorage.getItem(storageKey) || '';
      setIdentifier(savedId);
      setRememberMe(true);
    } else {
      setIdentifier('');
      setRememberMe(false);
    }
  }, [selectedRole, config.hasRememberMe, storageKey]);

  function handleFillDemo() {
    setIdentifier(config.demoId);
    setPassword(config.demoPass);
    setLocalError('');
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    setLocalError('');

    if (!identifier.trim()) {
      setLocalError(`Please enter your ${config.identifierLabel}.`);
      return;
    }

    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }

    if (config.hasRememberMe) {
      if (rememberMe) {
        localStorage.setItem(storageKey, identifier.trim());
      } else {
        localStorage.removeItem(storageKey);
      }
    }

    onSubmit({
      identifier: identifier.trim(),
      password,
      selectedRole,
      rememberMe: config.hasRememberMe ? rememberMe : false,
    });
  }

  const displayError = localError || error;
  const IdentifierIcon = isAdmin ? Mail : IdCard;

  return (
    <div key={selectedRole}>
      <div className={`role-context-banner ${isAdmin ? 'admin' : ''}`}>
        <Info size={16} />
        <span>{config.banner}</span>
      </div>

      <form className="auth-form" onSubmit={handleFormSubmit} noValidate>
        {displayError && (
          <div className="alert-box error" role="alert">
            <AlertCircle size={17} />
            <span>{displayError}</span>
          </div>
        )}

        <div className="form-group">
          <label className="form-label" htmlFor={`identifier-${selectedRole}`}>
            {config.identifierLabel}
          </label>
          <div className="input-wrapper">
            <span className="input-icon">
              <IdentifierIcon size={17} />
            </span>
            <input
              id={`identifier-${selectedRole}`}
              type="text"
              className="form-input"
              placeholder={config.identifierPlaceholder}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete={isAdmin ? 'username' : 'email'}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor={`password-${selectedRole}`}>
            Password
          </label>
          <div className="input-wrapper">
            <span className="input-icon">
              <Lock size={17} />
            </span>
            <input
              id={`password-${selectedRole}`}
              type={showPassword ? 'text' : 'password'}
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <div className={`form-options-row ${!config.hasRememberMe ? 'end-only' : ''}`}>
          {config.hasRememberMe && (
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember Me</span>
            </label>
          )}

          <button
            type="button"
            className="text-link-btn"
            onClick={() => onOpenForgotPassword(selectedRole)}
          >
            Forgot Password?
          </button>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`submit-btn ${isAdmin ? 'admin-btn' : ''}`}
        >
          {loading ? (
            <>
              <span className="spinner" aria-hidden="true" />
              <span>Verifying Credentials...</span>
            </>
          ) : (
            <>
              <span>{config.buttonText}</span>
              <ArrowRight size={17} />
            </>
          )}
        </button>

        <div className="demo-fill-bar">
          <span>
            Seeded {selectedRole.toLowerCase()} ID: <strong>{config.demoId}</strong>
          </span>
          <button type="button" className="demo-fill-btn" onClick={handleFillDemo}>
            Fill Demo Login
          </button>
        </div>
      </form>

      <div className="auth-footer">
        {config.hasRegisterLink ? (
          <p className="register-prompt">
            New student on Campus Marketplace?
            <Link to={`/register?role=${selectedRole}`} className="register-link">
              Register Now
            </Link>
          </p>
        ) : (
          <div className="admin-notice-pill">
            <ShieldAlert size={15} />
            <span>Admin accounts are provisioned separately by an authorized administrator.</span>
          </div>
        )}
      </div>
    </div>
  );
}
