import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import Modal from '../components/Modal';
import { Plus, ShieldAlert, Check, X, Shield, Lock, Eye } from 'lucide-react';

export default function AdminUsers() {
  const { api, user: currentUser } = useAuth();
  const { showNotification } = useNotification();

  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'audit'
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('create'); // 'create' | 'edit'
  const [editingId, setEditingId] = useState(null);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Staff');
  const [status, setStatus] = useState('Active');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await api.get('/users');
      setUsers(data);
    } catch (err) {
      console.error(err);
      showNotification('Failed to fetch system users.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const data = await api.get('/users/audit/logs');
      setAuditLogs(data);
    } catch (err) {
      console.error(err);
      showNotification('Failed to fetch audit logs.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    } else {
      fetchAuditLogs();
    }
  }, [api, activeTab]);

  const openCreateForm = () => {
    setFormMode('create');
    setName('');
    setEmail('');
    setPassword('');
    setRole('Staff');
    setStatus('Active');
    setIsFormOpen(true);
  };

  const openEditForm = (usr) => {
    setFormMode('edit');
    setEditingId(usr.id);
    setName(usr.name);
    setEmail(usr.email);
    setPassword(''); // Leave blank unless changing
    setRole(usr.role);
    setStatus(usr.status);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (formMode === 'create') {
        const newUser = await api.post('/users', { name, email, password, role });
        showNotification('System user added successfully.', 'success');
        setUsers(prev => [...prev, newUser]);
      } else {
        const payload = { name, role, status };
        if (password) payload.password = password;
        const updated = await api.put(`/users/${editingId}`, payload);
        showNotification('System user updated successfully.', 'success');
        setUsers(prev => prev.map(u => u.id === editingId ? updated : u));
      }
      setIsFormOpen(false);
    } catch (err) {
      showNotification(err.message || 'Error occurred while saving.', 'error');
    }
  };

  const handleToggleStatus = async (usr) => {
    if (usr.id === currentUser.id) {
      showNotification('You cannot disable your own administrator account.', 'warning');
      return;
    }
    const nextStatus = usr.status === 'Active' ? 'Disabled' : 'Active';
    try {
      const updated = await api.put(`/users/${usr.id}`, { status: nextStatus });
      showNotification(`Account for ${usr.name} is now ${nextStatus}.`, 'success');
      setUsers(prev => prev.map(u => u.id === usr.id ? updated : u));
    } catch (err) {
      showNotification(err.message || 'Failed to update user status.', 'error');
    }
  };

  return (
    <div className="admin-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>User Administration</h1>
          <p>System configurations, accountant mappings, and security audit log logs.</p>
        </div>
        {activeTab === 'users' && (
          <button className="btn btn-primary" onClick={openCreateForm}>
            <Plus size={18} />
            <span>Add User</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="admin-tabs no-print">
        <button
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Shield size={16} />
          <span>System Users</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'audit' ? 'active' : ''}`}
          onClick={() => setActiveTab('audit')}
        >
          <ShieldAlert size={16} />
          <span>Audit Log Trail</span>
        </button>
      </div>

      {/* Active Tab Panel */}
      {activeTab === 'users' ? (
        <div className="table-container animate-slide-up">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email Address</th>
                <th>System Role</th>
                <th>Account Status</th>
                <th className="no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="text-center">Loading system accounts...</td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center">No system users logged</td>
                </tr>
              ) : (
                users.map(usr => (
                  <tr key={usr.id}>
                    <td>
                      <div className="user-cell">
                        <span className="avatar">{usr.name[0].toUpperCase()}</span>
                        <span className="bold">{usr.name} {usr.id === currentUser.id ? '(You)' : ''}</span>
                      </div>
                    </td>
                    <td>{usr.email}</td>
                    <td>
                      <span className="badge category-badge">
                        <Lock size={10} />
                        {usr.role}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${usr.status === 'Active' ? 'paid' : 'overdue'}`}>
                        <span className="badge-dot"></span>
                        {usr.status}
                      </span>
                    </td>
                    <td className="no-print actions-cell">
                      <button className="btn-table-action btn-edit" onClick={() => openEditForm(usr)} title="Edit User">
                        <span>Edit</span>
                      </button>
                      {usr.id !== currentUser.id && (
                        <button
                          className={`btn-table-action ${usr.status === 'Active' ? 'btn-delete' : 'btn-quickpay'}`}
                          onClick={() => handleToggleStatus(usr)}
                          title={usr.status === 'Active' ? 'Disable Account' : 'Enable Account'}
                        >
                          {usr.status === 'Active' ? 'Disable' : 'Enable'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-container animate-slide-up">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Operator</th>
                <th>Operator Role</th>
                <th>Logged Action</th>
                <th>Description Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="text-center">Loading system audit logs...</td>
                </tr>
              ) : auditLogs.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center">No audit trail logged yet</td>
                </tr>
              ) : (
                auditLogs.map(log => (
                  <tr key={log.id}>
                    <td className="time-cell">
                      {new Date(log.timestamp).toLocaleDateString()} at{' '}
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="bold">{log.userName}</td>
                    <td>
                      <span className="badge category-badge">{log.userRole}</span>
                    </td>
                    <td className="bold color-primary-text">{log.action}</td>
                    <td className="details-cell">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ADD/EDIT USER MODAL */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={formMode === 'create' ? 'Create System Account' : 'Edit User Settings'}
      >
        <form onSubmit={handleFormSubmit} className="modal-form">
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-input"
              required
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input
              type="email"
              className="form-input"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              disabled={formMode === 'edit'}
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              Password {formMode === 'edit' ? '(Leave blank to keep unchanged)' : '*'}
            </label>
            <input
              type="password"
              className="form-input"
              required={formMode === 'create'}
              placeholder={formMode === 'edit' ? '••••••••' : ''}
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>

          <div className="form-row-grid">
            <div className="form-group">
              <label className="form-label">System Role *</label>
              <select className="form-input" value={role} onChange={e => setRole(e.target.value)}>
                <option value="Staff">Staff / Operations</option>
                <option value="Accountant">Accountant</option>
                <option value="Admin">Administrator</option>
              </select>
            </div>

            {formMode === 'edit' && (
              <div className="form-group">
                <label className="form-label">Account Status *</label>
                <select className="form-input" value={status} onChange={e => setStatus(e.target.value)}>
                  <option value="Active">Active</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setIsFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {formMode === 'create' ? 'Add User' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      <style>{`
        .admin-tabs {
          display: flex;
          gap: 12px;
          margin-bottom: 24px;
          border-bottom: 1px solid var(--border);
          padding-bottom: 8px;
        }
        .tab-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 20px;
          background: none;
          border: none;
          cursor: pointer;
          font-weight: 700;
          font-size: 0.9rem;
          color: var(--text-secondary);
          border-bottom: 2px solid transparent;
          transition: all var(--transition-fast);
        }
        .tab-btn:hover {
          color: var(--text-primary);
        }
        .tab-btn.active {
          color: var(--primary);
          border-bottom-color: var(--primary);
        }

        .user-cell {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .user-cell .avatar {
          width: 32px;
          height: 32px;
          border-radius: var(--radius-full);
          background-color: var(--primary-light);
          color: var(--primary);
          font-weight: 700;
          font-size: 0.85rem;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .time-cell {
          font-size: 0.8rem;
          color: var(--text-secondary);
          white-space: nowrap;
        }
        .color-primary-text {
          color: var(--primary);
        }
        .details-cell {
          font-size: 0.875rem;
          color: var(--text-secondary);
          line-height: 1.4;
        }
      `}</style>
    </div>
  );
}
