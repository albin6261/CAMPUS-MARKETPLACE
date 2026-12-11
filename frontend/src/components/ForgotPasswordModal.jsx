import { useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Lock, Mail, X } from 'lucide-react';
import api from '../api/axios';

export default function ForgotPasswordModal({ selectedRole, onClose }) {
  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devCode, setDevCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRequestCode(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!identifier.trim()) {
      setError('Please enter your registered email, username, or register number.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', {
        identifier: identifier.trim(),
        selectedRole,
      });
      setMessage(res.data.message);
      if (res.data.devResetCode) {
        setDevCode(res.data.devResetCode);
      }
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process reset request.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', {
        identifier: identifier.trim(),
        resetCode: resetCode.trim(),
        newPassword,
        confirmPassword,
      });
      setMessage(res.data.message);
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="reset-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="reset-modal-title">Reset {selectedRole} Password</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="alert-box error" style={{ marginBottom: '14px' }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="alert-box success" style={{ marginBottom: '14px' }}>
            <CheckCircle2 size={16} />
            <span>{message}</span>
          </div>
        )}

        {step === 1 && (
          <form className="auth-form" onSubmit={handleRequestCode}>
            <div className="form-group">
              <label className="form-label" htmlFor="fp-identifier">
                {selectedRole === 'ADMIN' ? 'Admin Email / Username' : 'Student Email / Register Number'}
              </label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <Mail size={17} />
                </span>
                <input
                  id="fp-identifier"
                  type="text"
                  className="form-input"
                  placeholder="Enter your account identifier"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
            </div>
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? <span className="spinner" /> : 'Send Verification Code'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form className="auth-form" onSubmit={handleResetPassword}>
            {devCode && (
              <div className="dev-code-box">
                Local verification code: <strong>{devCode}</strong>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="fp-code">6-Digit Verification Code</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <KeyRound size={17} />
                </span>
                <input
                  id="fp-code"
                  type="text"
                  className="form-input"
                  placeholder="Enter 6-digit code"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="fp-pass">New Password</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <Lock size={17} />
                </span>
                <input
                  id="fp-pass"
                  type="password"
                  className="form-input"
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="fp-confirm">Confirm New Password</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <Lock size={17} />
                </span>
                <input
                  id="fp-confirm"
                  type="password"
                  className="form-input"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? <span className="spinner" /> : 'Update Password'}
            </button>
          </form>
        )}

        {step === 3 && (
          <button type="button" className="submit-btn" style={{ width: '100%' }} onClick={onClose}>
            Back to Sign In
          </button>
        )}
      </div>
    </div>
  );
}
