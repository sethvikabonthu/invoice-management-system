import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';

export default function Login() {
  const { login, register } = useAuth();
  const { showNotification } = useNotification();

  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Staff'); // Staff | Accountant | Admin

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'login') {
        await login(email, password);
        showNotification('Successfully logged in!', 'success');
      } else if (mode === 'signup') {
        await register(name, email, password, role);
        showNotification('Account registered successfully!', 'success');
      } else if (mode === 'forgot') {
        const res = await fetch('http://localhost:5000/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, newPassword: password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Password reset failed');
        showNotification(data.message, 'success');
        setMode('login');
      }
    } catch (err) {
      setError(err.message || 'An error occurred. Please try again.');
      showNotification(err.message || 'Error occurred.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-backdrop"></div>
      
      <div className="login-card animate-scale-in">
        <div className="login-header">
          <div className="login-logo">
            <span className="logo-icon">📊</span>
            <h1>NovaInvoice</h1>
          </div>
          <p className="login-subtitle">
            {mode === 'login' && 'Sign in to access your dashboard'}
            {mode === 'signup' && 'Create your business staff account'}
            {mode === 'forgot' && 'Reset your password account'}
          </p>
        </div>

        {error && <div className="login-error-alert">{error}</div>}

        <form onSubmit={handleSubmit} className="login-form">
          {mode === 'signup' && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="John Doe"
                required
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="name@company.com"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>

          {(mode === 'login' || mode === 'signup' || mode === 'forgot') && (
            <div className="form-group">
              <label className="form-label">
                {mode === 'forgot' ? 'New Password' : 'Password'}
              </label>
              <input
                type="password"
                className="form-input"
                placeholder="••••••••"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
          )}

          {mode === 'signup' && (
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-input" value={role} onChange={e => setRole(e.target.value)}>
                <option value="Staff">Staff / Operations</option>
                <option value="Accountant">Accountant</option>
                <option value="Admin">Administrator</option>
              </select>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-login-submit" disabled={loading}>
            {loading ? (
              <span className="loading-spinner"></span>
            ) : (
              <span>
                {mode === 'login' && 'Sign In'}
                {mode === 'signup' && 'Create Account'}
                {mode === 'forgot' && 'Reset Password'}
              </span>
            )}
          </button>
        </form>

        <div className="login-footer">
          {mode === 'login' && (
            <>
              <button className="login-link-btn" onClick={() => setMode('forgot')}>
                Forgot password?
              </button>
              <div className="login-footer-separator"></div>
              <p>
                Don't have an account?{' '}
                <button className="login-link-btn highlight" onClick={() => setMode('signup')}>
                  Sign up
                </button>
              </p>
            </>
          )}

          {mode === 'signup' && (
            <p>
              Already have an account?{' '}
              <button className="login-link-btn highlight" onClick={() => setMode('login')}>
                Sign in
              </button>
            </p>
          )}

          {mode === 'forgot' && (
            <p>
              Back to{' '}
              <button className="login-link-btn highlight" onClick={() => setMode('login')}>
                Sign in
              </button>
            </p>
          )}
        </div>
      </div>

      <style>{`
        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          position: relative;
          background-color: var(--background);
        }
        
        .login-backdrop {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: radial-gradient(circle at 10% 20%, hsla(var(--primary-hue), 85%, 57%, 0.08) 0%, transparent 40%),
                      radial-gradient(circle at 90% 80%, hsla(142, 70%, 45%, 0.05) 0%, transparent 45%);
          z-index: 1;
        }

        .login-card {
          width: 100%;
          max-width: 440px;
          background-color: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-xl);
          box-shadow: var(--shadow-lg);
          padding: 40px;
          position: relative;
          z-index: 2;
        }

        @media (max-width: 479px) {
          .login-card {
            padding: 24px;
          }
        }

        .login-header {
          text-align: center;
          margin-bottom: 30px;
        }
        
        .login-logo {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 8px;
        }
        .login-logo h1 {
          font-size: 1.8rem;
          font-weight: 800;
          color: var(--text-primary);
          letter-spacing: -0.03em;
        }
        .login-subtitle {
          font-size: 0.9rem;
          color: var(--text-secondary);
        }

        .login-error-alert {
          background-color: var(--danger-light);
          color: var(--danger);
          padding: 12px 16px;
          border-radius: var(--radius-md);
          font-size: 0.85rem;
          font-weight: 600;
          margin-bottom: 20px;
          border-left: 4px solid var(--danger);
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .btn-login-submit {
          width: 100%;
          padding: 12px;
          margin-top: 10px;
        }

        .loading-spinner {
          display: inline-block;
          width: 20px;
          height: 20px;
          border: 3px solid rgba(255, 255, 255, 0.3);
          border-radius: 50%;
          border-top-color: white;
          animation: spin 0.8s linear infinite;
        }

        .login-footer {
          margin-top: 24px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .login-link-btn {
          background: none;
          border: none;
          color: var(--text-muted);
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          transition: color var(--transition-fast);
        }
        .login-link-btn:hover {
          color: var(--text-primary);
        }
        .login-link-btn.highlight {
          color: var(--primary);
        }
        .login-link-btn.highlight:hover {
          color: var(--primary-hover);
        }

        .login-footer-separator {
          width: 40px;
          height: 1px;
          background-color: var(--border);
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
