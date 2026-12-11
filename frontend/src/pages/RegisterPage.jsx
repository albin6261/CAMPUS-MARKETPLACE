import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  IdCard,
  Lock,
  Mail,
  Phone,
  ShoppingBag,
  Store,
  User,
} from 'lucide-react';
import BrandPanel from '../components/BrandPanel';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const paramRole = (searchParams.get('role') || '').toUpperCase();
  const initialRole = paramRole === 'SELLER' ? 'SELLER' : 'BUYER';

  const [form, setForm] = useState({
    fullName: '',
    registerNumber: '',
    email: '',
    phone: '',
    role: initialRole,
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.fullName.trim().length < 2) {
      setError('Please enter your Full Name.');
      return;
    }
    if (!/^[A-Za-z0-9_-]{4,40}$/.test(form.registerNumber.trim())) {
      setError('Register Number must be 4-40 alphanumeric characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid College Email address.');
      return;
    }
    if (!/^[0-9+\-\s()]{7,20}$/.test(form.phone.trim())) {
      setError('Please enter a valid Phone Number.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await register(form);
      setSuccess(res.message || 'Student account created successfully!');
      setTimeout(() => {
        navigate(`/login?role=${form.role}`);
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-bg-grid" aria-hidden="true" />

      <div className="auth-container">
        <BrandPanel />

        <main className="auth-card">
          <Link to={`/login?role=${form.role}`} className="back-link-row">
            <ArrowLeft size={16} />
            <span>Back to Sign In</span>
          </Link>

          <div className="auth-card-header" style={{ marginBottom: '18px' }}>
            <div>
              <h1>Student Registration</h1>
              <p>Create your verified Buyer or Seller campus account.</p>
            </div>
            <span className="portal-badge">
              {form.role === 'SELLER' ? <Store size={14} /> : <ShoppingBag size={14} />}
              {form.role === 'SELLER' ? 'Seller Account' : 'Buyer Account'}
            </span>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {error && (
              <div className="alert-box error" role="alert">
                <AlertCircle size={17} />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="alert-box success" role="status">
                <CheckCircle2 size={17} />
                <span>{success} Redirecting to login...</span>
              </div>
            )}

            <div className="form-group">
              <span className="form-label">Select Student Role</span>
              <div className="reg-role-toggle">
                <button
                  type="button"
                  className={`reg-role-option ${form.role === 'BUYER' ? 'active' : ''}`}
                  onClick={() => updateField('role', 'BUYER')}
                >
                  <ShoppingBag size={18} color="#0d9488" />
                  <div>
                    <strong>Student Buyer</strong>
                    <span>Browse, wishlist &amp; buy</span>
                  </div>
                </button>

                <button
                  type="button"
                  className={`reg-role-option ${form.role === 'SELLER' ? 'active' : ''}`}
                  onClick={() => updateField('role', 'SELLER')}
                >
                  <Store size={18} color="#0d9488" />
                  <div>
                    <strong>Student Seller</strong>
                    <span>List items &amp; manage sales</span>
                  </div>
                </button>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-fullname">Full Name</label>
                <div className="input-wrapper">
                  <span className="input-icon"><User size={16} /></span>
                  <input
                    id="reg-fullname"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Ananya Sharma"
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-number">Register Number</label>
                <div className="input-wrapper">
                  <span className="input-icon"><IdCard size={16} /></span>
                  <input
                    id="reg-number"
                    type="text"
                    className="form-input"
                    placeholder="e.g. REG2026105"
                    value={form.registerNumber}
                    onChange={(e) => updateField('registerNumber', e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-email">College Email</label>
                <div className="input-wrapper">
                  <span className="input-icon"><Mail size={16} /></span>
                  <input
                    id="reg-email"
                    type="email"
                    className="form-input"
                    placeholder="name@campus.edu"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-phone">Phone Number</label>
                <div className="input-wrapper">
                  <span className="input-icon"><Phone size={16} /></span>
                  <input
                    id="reg-phone"
                    type="tel"
                    className="form-input"
                    placeholder="9876543210"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-password">Password</label>
                <div className="input-wrapper">
                  <span className="input-icon"><Lock size={16} /></span>
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    placeholder="Min. 6 characters"
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
                <div className="input-wrapper">
                  <span className="input-icon"><Lock size={16} /></span>
                  <input
                    id="reg-confirm"
                    type={showConfirm ? 'text' : 'password'}
                    className="form-input"
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={(e) => updateField('confirmPassword', e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <span>Creating Student Account...</span>
                </>
              ) : (
                <>
                  <span>Create {form.role === 'SELLER' ? 'Seller' : 'Buyer'} Account</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p className="register-prompt">
              Already registered?
              <Link to={`/login?role=${form.role}`} className="register-link">
                Sign In Now
              </Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
