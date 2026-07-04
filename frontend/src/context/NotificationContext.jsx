import React, { createContext, useContext, useState, useCallback } from 'react';

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showNotification = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);

    // Auto-remove toast after 4 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeNotification = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <NotificationContext.Provider value={{ showNotification }}>
      {children}
      {/* Toast Portal Container */}
      <div className="toast-portal">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast-card toast-${toast.type} animate-slide-in`}>
            <div className="toast-content">
              <span className="toast-icon">
                {toast.type === 'success' && '✓'}
                {toast.type === 'error' && '✗'}
                {toast.type === 'warning' && '⚠'}
                {toast.type === 'info' && 'ℹ'}
              </span>
              <p className="toast-message">{toast.message}</p>
            </div>
            <button className="toast-close" onClick={() => removeNotification(toast.id)}>
              ×
            </button>
          </div>
        ))}
      </div>

      <style>{`
        .toast-portal {
          position: fixed;
          bottom: 24px;
          right: 24px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          z-index: 9999;
          max-width: 400px;
          width: calc(100vw - 48px);
        }
        .toast-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          border-radius: var(--radius-md);
          background-color: var(--surface);
          border: 1px solid var(--border);
          box-shadow: var(--shadow-lg);
          animation: slideInRight 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          color: var(--text-primary);
          overflow: hidden;
          position: relative;
        }
        .toast-card::before {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 4px;
        }
        .toast-success::before { background-color: var(--success); }
        .toast-error::before { background-color: var(--danger); }
        .toast-warning::before { background-color: var(--warning); }
        .toast-info::before { background-color: var(--info); }

        .toast-content {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-grow: 1;
        }
        .toast-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border-radius: var(--radius-full);
          font-weight: bold;
          font-size: 0.85rem;
        }
        .toast-success .toast-icon { background-color: var(--success-light); color: var(--success); }
        .toast-error .toast-icon { background-color: var(--danger-light); color: var(--danger); }
        .toast-warning .toast-icon { background-color: var(--warning-light); color: var(--warning); }
        .toast-info .toast-icon { background-color: var(--info-light); color: var(--info); }

        .toast-message {
          font-size: 0.9rem;
          font-weight: 500;
          color: var(--text-primary);
          line-height: 1.4;
        }
        .toast-close {
          background: none;
          border: none;
          color: var(--text-muted);
          font-size: 1.25rem;
          cursor: pointer;
          padding-left: 12px;
          transition: color var(--transition-fast);
        }
        .toast-close:hover {
          color: var(--text-primary);
        }
        
        @keyframes slideInRight {
          from { transform: translateX(120%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}
