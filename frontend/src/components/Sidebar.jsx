import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  FileText,
  Users,
  Package,
  DollarSign,
  Receipt,
  BarChart3,
  Settings,
  ShieldAlert,
  LogOut,
  X
} from 'lucide-react';

export default function Sidebar({ isOpen, toggleSidebar }) {
  const { user, logout } = useAuth();

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['Admin', 'Accountant', 'Staff'] },
    { to: '/invoices', label: 'Invoices', icon: FileText, roles: ['Admin', 'Accountant', 'Staff'] },
    { to: '/customers', label: 'Customers', icon: Users, roles: ['Admin', 'Accountant', 'Staff'] },
    { to: '/products', label: 'Products', icon: Package, roles: ['Admin', 'Accountant', 'Staff'] },
    { to: '/payments', label: 'Payments', icon: DollarSign, roles: ['Admin', 'Accountant', 'Staff'] },
    { to: '/expenses', label: 'Expenses', icon: Receipt, roles: ['Admin', 'Accountant'] },
    { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['Admin', 'Accountant'] },
    { to: '/settings', label: 'Settings', icon: Settings, roles: ['Admin', 'Accountant'] },
    { to: '/admin', label: 'User Admin', icon: ShieldAlert, roles: ['Admin'] }
  ];

  const filteredItems = navItems.filter(item => user && item.roles.includes(user.role));

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isOpen && <div className="sidebar-overlay no-print" onClick={toggleSidebar}></div>}

      <aside className={`sidebar no-print ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <span className="logo-icon">📊</span>
            <span className="logo-text">NovaInvoice</span>
          </div>
          <button className="sidebar-close-btn" onClick={toggleSidebar}>
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {filteredItems.map(item => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => {
                  if (window.innerWidth < 992) toggleSidebar();
                }}
                className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
                end={item.to === '/'}
              >
                <Icon size={18} className="nav-icon" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-profile-summary">
            <div className="user-avatar">{user?.name ? user.name[0].toUpperCase() : 'U'}</div>
            <div className="user-info-text">
              <p className="user-name">{user?.name}</p>
              <p className="user-role">{user?.role}</p>
            </div>
          </div>
          <button className="btn-logout" onClick={logout} title="Log Out">
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <style>{`
        .sidebar-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.4);
          backdrop-filter: blur(4px);
          z-index: 1000;
          display: none;
        }
        
        .sidebar {
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;
          width: var(--sidebar-width);
          background-color: var(--surface);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          z-index: 1010;
          transition: transform var(--transition-smooth);
        }

        .sidebar-header {
          height: var(--topbar-height);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 24px;
          border-bottom: 1px solid var(--border);
        }

        .sidebar-logo {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .logo-icon {
          font-size: 1.5rem;
        }
        .logo-text {
          font-size: 1.15rem;
          font-weight: 800;
          letter-spacing: -0.02em;
          color: var(--text-primary);
        }

        .sidebar-close-btn {
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          display: none;
        }

        .sidebar-nav {
          flex-grow: 1;
          padding: 24px 16px;
          display: flex;
          flex-direction: column;
          gap: 6px;
          overflow-y: auto;
        }

        .nav-link {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          font-weight: 600;
          font-size: 0.925rem;
          transition: all var(--transition-fast);
        }
        .nav-link:hover {
          background-color: var(--surface-hover);
          color: var(--text-primary);
        }
        .nav-link-active {
          background-color: var(--primary-light);
          color: var(--primary);
        }
        .nav-icon {
          flex-shrink: 0;
        }

        .sidebar-footer {
          padding: 20px 24px;
          border-top: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .user-profile-summary {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .user-avatar {
          width: 40px;
          height: 40px;
          border-radius: var(--radius-full);
          background-color: var(--primary);
          color: var(--text-on-primary);
          font-weight: 700;
          font-size: 1.1rem;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .user-info-text {
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .user-name {
          font-weight: 700;
          font-size: 0.9rem;
          color: var(--text-primary);
          white-space: nowrap;
          text-overflow: ellipsis;
          overflow: hidden;
        }
        .user-role {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .btn-logout {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          padding: 10px;
          border-radius: var(--radius-md);
          border: 1px solid var(--border);
          background: none;
          color: var(--text-secondary);
          font-weight: 600;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all var(--transition-fast);
        }
        .btn-logout:hover {
          background-color: var(--danger-light);
          color: var(--danger);
          border-color: transparent;
        }

        @media (max-width: 991px) {
          .sidebar-overlay {
            display: block;
          }
          .sidebar {
            transform: translateX(-100%);
          }
          .sidebar-open {
            transform: translateX(0);
          }
          .sidebar-close-btn {
            display: block;
          }
        }
      `}</style>
    </>
  );
}
