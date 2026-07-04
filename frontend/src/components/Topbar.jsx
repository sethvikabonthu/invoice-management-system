import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { Bell, Sun, Moon, Menu, Plus, Check } from 'lucide-react';

export default function Topbar({ toggleSidebar, title = 'NovaInvoice' }) {
  const { theme, toggleTheme } = useTheme();
  const { api } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Load notifications from API
  const fetchNotifications = async () => {
    try {
      const data = await api.get('/notifications');
      setNotifications(data);
      setUnreadCount(data.filter(n => !n.isRead).length);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll notifications every 30 seconds for alerts
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [api]);

  // Close notifications dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, isRead: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      showNotification('All notifications marked as read.', 'success');
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  };

  return (
    <header className="topbar no-print">
      <div className="topbar-left">
        <button className="topbar-menu-btn" onClick={toggleSidebar}>
          <Menu size={24} />
        </button>
        <h2 className="topbar-title">{title}</h2>
      </div>

      <div className="topbar-right">
        {/* Quick Create Button */}
        <button className="btn btn-primary btn-quick-invoice" onClick={() => navigate('/invoices/new')}>
          <Plus size={16} />
          <span>New Invoice</span>
        </button>

        {/* Theme Switcher */}
        <button className="topbar-action-btn" onClick={toggleTheme} title="Toggle Theme">
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        {/* Notifications Dropdown */}
        <div className="notifications-dropdown-container" ref={dropdownRef}>
          <button className="topbar-action-btn" onClick={() => setIsNotifOpen(!isNotifOpen)} title="Notifications">
            <Bell size={20} />
            {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
          </button>

          {isNotifOpen && (
            <div className="notif-dropdown animate-scale-in">
              <div className="notif-header">
                <h4>Notifications</h4>
                {unreadCount > 0 && (
                  <button className="btn-mark-all-read" onClick={handleMarkAllRead}>
                    Mark all read
                  </button>
                )}
              </div>
              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div className="notif-empty">No notifications yet.</div>
                ) : (
                  notifications.map(notif => (
                    <div key={notif.id} className={`notif-item ${!notif.isRead ? 'notif-unread' : ''}`}>
                      <div className="notif-item-body">
                        <p className="notif-message">{notif.message}</p>
                        <span className="notif-time">
                          {new Date(notif.createdAt).toLocaleDateString()} at{' '}
                          {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      {!notif.isRead && (
                        <button className="btn-notif-read" onClick={() => handleMarkAsRead(notif.id)} title="Mark as Read">
                          <Check size={14} />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .topbar {
          position: fixed;
          top: 0;
          right: 0;
          left: var(--sidebar-width);
          height: var(--topbar-height);
          background-color: var(--surface);
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 30px;
          z-index: 990;
          transition: left var(--transition-smooth);
        }

        @media (max-width: 991px) {
          .topbar {
            left: 0;
            padding: 0 20px;
          }
        }

        .topbar-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .topbar-menu-btn {
          background: none;
          border: none;
          color: var(--text-primary);
          cursor: pointer;
          display: none;
        }

        @media (max-width: 991px) {
          .topbar-menu-btn {
            display: block;
          }
        }

        .topbar-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .topbar-right {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        @media (max-width: 575px) {
          .btn-quick-invoice span {
            display: none;
          }
          .btn-quick-invoice {
            padding: 10px;
          }
        }

        .topbar-action-btn {
          background: none;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 8px;
          border-radius: var(--radius-sm);
          position: relative;
          transition: all var(--transition-fast);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .topbar-action-btn:hover {
          background-color: var(--surface-hover);
          color: var(--text-primary);
        }

        .notif-badge {
          position: absolute;
          top: 2px;
          right: 2px;
          background-color: var(--danger);
          color: var(--text-on-primary);
          font-size: 0.7rem;
          font-weight: 700;
          width: 16px;
          height: 16px;
          border-radius: var(--radius-full);
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid var(--surface);
        }

        .notifications-dropdown-container {
          position: relative;
        }

        .notif-dropdown {
          position: absolute;
          top: calc(100% + 10px);
          right: 0;
          width: 320px;
          background-color: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-lg);
          z-index: 1000;
          overflow: hidden;
        }

        .notif-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          border-bottom: 1px solid var(--border);
        }
        .notif-header h4 {
          font-weight: 700;
          font-size: 0.95rem;
        }
        .btn-mark-all-read {
          background: none;
          border: none;
          color: var(--primary);
          font-size: 0.775rem;
          font-weight: 700;
          cursor: pointer;
        }

        .notif-list {
          max-height: 360px;
          overflow-y: auto;
        }

        .notif-empty {
          padding: 24px;
          text-align: center;
          color: var(--text-muted);
          font-size: 0.875rem;
        }

        .notif-item {
          display: flex;
          gap: 12px;
          padding: 14px 20px;
          border-bottom: 1px solid var(--border);
          transition: background-color var(--transition-fast);
        }
        .notif-item:last-child {
          border-bottom: none;
        }
        .notif-unread {
          background-color: var(--primary-light);
        }
        
        .notif-item-body {
          flex-grow: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
          overflow: hidden;
        }
        .notif-message {
          font-size: 0.85rem;
          font-weight: 550;
          color: var(--text-primary);
          line-height: 1.3;
        }
        .notif-time {
          font-size: 0.725rem;
          color: var(--text-muted);
        }

        .btn-notif-read {
          align-self: center;
          background-color: var(--surface);
          border: 1px solid var(--border);
          color: var(--text-secondary);
          width: 24px;
          height: 24px;
          border-radius: var(--radius-full);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all var(--transition-fast);
          flex-shrink: 0;
        }
        .btn-notif-read:hover {
          background-color: var(--success);
          color: var(--text-on-primary);
          border-color: transparent;
        }
      `}</style>
    </header>
  );
}
