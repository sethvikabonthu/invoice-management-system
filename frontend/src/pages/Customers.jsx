import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { Plus, Edit2, Trash2, Search, Mail, Phone, MapPin, Hash, ArrowLeft } from 'lucide-react';

export default function Customers() {
  const { api } = useAuth();
  const { showNotification } = useNotification();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Selection and Profile details
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // CRUD Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [formMode, setFormMode] = useState('create'); // 'create' | 'edit'
  const [editingId, setEditingId] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    gstVatNumber: '',
    billingAddress: '',
    shippingAddress: ''
  });

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const data = await api.get(`/customers?search=${search}`);
      setCustomers(data);
    } catch (err) {
      console.error(err);
      showNotification('Failed to load customers.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [api, search]);

  const fetchCustomerProfile = async (id) => {
    try {
      setProfileLoading(true);
      const data = await api.get(`/customers/${id}`);
      setSelectedCustomer(data);
    } catch (err) {
      console.error(err);
      showNotification('Failed to load customer profile.', 'error');
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCustomerId) {
      fetchCustomerProfile(selectedCustomerId);
    } else {
      setSelectedCustomer(null);
    }
  }, [selectedCustomerId]);

  const openCreateForm = () => {
    setFormMode('create');
    setFormData({
      name: '',
      email: '',
      phone: '',
      company: '',
      gstVatNumber: '',
      billingAddress: '',
      shippingAddress: ''
    });
    setIsFormOpen(true);
  };

  const openEditForm = (cust, e) => {
    e.stopPropagation();
    setFormMode('edit');
    setEditingId(cust.id);
    setFormData({
      name: cust.name,
      email: cust.email,
      phone: cust.phone || '',
      company: cust.company || '',
      gstVatNumber: cust.gstVatNumber || '',
      billingAddress: cust.billingAddress || '',
      shippingAddress: cust.shippingAddress || ''
    });
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (formMode === 'create') {
        const newCust = await api.post('/customers', formData);
        showNotification('Customer added successfully.', 'success');
        setCustomers(prev => [...prev, newCust]);
      } else {
        const updated = await api.put(`/customers/${editingId}`, formData);
        showNotification('Customer updated successfully.', 'success');
        setCustomers(prev => prev.map(c => c.id === editingId ? updated : c));
        if (selectedCustomerId === editingId) {
          fetchCustomerProfile(editingId);
        }
      }
      setIsFormOpen(false);
    } catch (err) {
      showNotification(err.message || 'Error saving customer.', 'error');
    }
  };

  const confirmDelete = (id, name, e) => {
    e.stopPropagation();
    setDeleteTargetId(id);
    setIsDeleteOpen(true);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/customers/${deleteTargetId}`);
      showNotification('Customer deleted successfully.', 'success');
      setCustomers(prev => prev.filter(c => c.id !== deleteTargetId));
      if (selectedCustomerId === deleteTargetId) {
        setSelectedCustomerId(null);
      }
    } catch (err) {
      showNotification(err.message || 'Failed to delete customer.', 'error');
    }
  };

  return (
    <div className="customers-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Customers</h1>
          <p>Create, manage and inspect customer details and invoice logs.</p>
        </div>
        {!selectedCustomerId && (
          <button className="btn btn-primary" onClick={openCreateForm}>
            <Plus size={18} />
            <span>Add Customer</span>
          </button>
        )}
      </div>

      {selectedCustomerId ? (
        // Profile & Invoice History sliding pane
        <div className="profile-container animate-slide-up">
          <button className="btn btn-secondary btn-back" onClick={() => setSelectedCustomerId(null)}>
            <ArrowLeft size={16} />
            <span>Back to Customers list</span>
          </button>

          {profileLoading || !selectedCustomer ? (
            <div className="profile-loading-card card">Loading customer profile...</div>
          ) : (
            <div className="profile-grid">
              {/* Profile Card */}
              <div className="card customer-info-card">
                <div className="avatar-header">
                  <div className="profile-avatar">{selectedCustomer.name[0].toUpperCase()}</div>
                  <div>
                    <h3>{selectedCustomer.name}</h3>
                    <p className="bold-company">{selectedCustomer.company || 'Private Customer'}</p>
                  </div>
                </div>

                <div className="profile-details-list">
                  <div className="detail-item">
                    <Mail size={16} />
                    <div className="detail-val">
                      <span className="lbl">Email</span>
                      <a href={`mailto:${selectedCustomer.email}`}>{selectedCustomer.email}</a>
                    </div>
                  </div>
                  <div className="detail-item">
                    <Phone size={16} />
                    <div className="detail-val">
                      <span className="lbl">Phone</span>
                      <span>{selectedCustomer.phone || 'N/A'}</span>
                    </div>
                  </div>
                  <div className="detail-item">
                    <Hash size={16} />
                    <div className="detail-val">
                      <span className="lbl">GST/VAT Number</span>
                      <span className="gst-vat-tag">{selectedCustomer.gstVatNumber || 'N/A'}</span>
                    </div>
                  </div>
                  <div className="detail-item align-start">
                    <MapPin size={16} className="mt-2" />
                    <div className="detail-val">
                      <span className="lbl">Billing Address</span>
                      <span className="address-text">{selectedCustomer.billingAddress || 'No Address Logged'}</span>
                    </div>
                  </div>
                  <div className="detail-item align-start">
                    <MapPin size={16} className="mt-2" />
                    <div className="detail-val">
                      <span className="lbl">Shipping Address</span>
                      <span className="address-text">{selectedCustomer.shippingAddress || 'Same as billing'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Invoice History Grid */}
              <div className="card customer-history-card">
                <div className="card-header">
                  <h3>Invoice History</h3>
                </div>
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Invoice Number</th>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Balance Due</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedCustomer.invoices.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-center">No invoice history found</td>
                        </tr>
                      ) : (
                        selectedCustomer.invoices.map(inv => (
                          <tr key={inv.id}>
                            <td className="bold">{inv.invoiceNumber}</td>
                            <td>{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                            <td className="bold">${inv.grandTotal.toLocaleString()}</td>
                            <td className={inv.balanceDue > 0 ? 'color-danger bold' : 'bold'}>
                              ${inv.balanceDue.toLocaleString()}
                            </td>
                            <td>
                              <span className={`badge badge-${inv.status.toLowerCase()}`}>
                                <span className="badge-dot"></span>
                                {inv.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        // Customers Grid Table
        <div className="customers-list-panel animate-slide-up">
          <div className="table-actions no-print">
            <div className="search-box">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search customers by name, company, email..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>GST/VAT</th>
                  <th className="no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="text-center">Loading customers list...</td>
                  </tr>
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center">No customers found</td>
                  </tr>
                ) : (
                  customers.map(cust => (
                    <tr key={cust.id} className="clickable-row" onClick={() => setSelectedCustomerId(cust.id)}>
                      <td>
                        <div className="cust-avatar-cell">
                          <span className="avatar">{cust.name[0].toUpperCase()}</span>
                          <span className="name bold">{cust.name}</span>
                        </div>
                      </td>
                      <td>{cust.company || '—'}</td>
                      <td>{cust.email}</td>
                      <td>{cust.phone || '—'}</td>
                      <td>
                        <span className="gst-vat-tag">{cust.gstVatNumber || '—'}</span>
                      </td>
                      <td className="no-print actions-cell" onClick={e => e.stopPropagation()}>
                        <button className="btn-table-action btn-edit" onClick={e => openEditForm(cust, e)} title="Edit Customer">
                          <Edit2 size={15} />
                        </button>
                        <button className="btn-table-action btn-delete" onClick={e => confirmDelete(cust.id, cust.name, e)} title="Delete Customer">
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE/EDIT MODAL */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={formMode === 'create' ? 'Add New Customer' : 'Edit Customer'}
      >
        <form onSubmit={handleFormSubmit} className="modal-form">
          <div className="form-row-grid">
            <div className="form-group">
              <label className="form-label">Customer Name *</label>
              <input
                type="text"
                className="form-input"
                required
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="form-input"
                required
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-grid">
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="text"
                className="form-input"
                placeholder="+1-555-0100"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Company Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="Business Corp LLC"
                value={formData.company}
                onChange={e => setFormData({ ...formData, company: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">GST/VAT Tax Number</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. EU123456789"
              value={formData.gstVatNumber}
              onChange={e => setFormData({ ...formData, gstVatNumber: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Billing Address</label>
            <textarea
              className="form-input text-area"
              rows="3"
              placeholder="Full Billing Address"
              value={formData.billingAddress}
              onChange={e => setFormData({ ...formData, billingAddress: e.target.value })}
            ></textarea>
          </div>

          <div className="form-group">
            <label className="form-label">Shipping Address</label>
            <textarea
              className="form-input text-area"
              rows="3"
              placeholder="Leave blank if same as billing"
              value={formData.shippingAddress}
              onChange={e => setFormData({ ...formData, shippingAddress: e.target.value })}
            ></textarea>
          </div>

          <div className="modal-actions mt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setIsFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {formMode === 'create' ? 'Add Customer' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Customer Account"
        message="Are you sure you want to delete this customer? This will fail if they have any active invoice history."
      />

      <style>{`
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        
        .table-actions {
          margin-bottom: 20px;
          display: flex;
          gap: 16px;
        }

        .search-box {
          display: flex;
          align-items: center;
          gap: 10px;
          background-color: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 8px 16px;
          flex-grow: 1;
          max-width: 480px;
          box-shadow: var(--shadow-sm);
        }
        .search-box input {
          border: none;
          background: none;
          width: 100%;
          color: var(--text-primary);
          font-size: 0.9rem;
        }
        .search-box input::placeholder {
          color: var(--text-muted);
        }

        .cust-avatar-cell {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .cust-avatar-cell .avatar {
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

        .actions-cell {
          display: flex;
          gap: 8px;
        }
        .btn-table-action {
          border: none;
          background-color: var(--surface);
          border: 1px solid var(--border);
          cursor: pointer;
          width: 32px;
          height: 32px;
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-secondary);
          transition: all var(--transition-fast);
        }
        .btn-table-action:hover {
          background-color: var(--surface-hover);
        }
        .btn-edit:hover {
          color: var(--primary);
          border-color: var(--primary);
        }
        .btn-delete:hover {
          color: var(--danger);
          border-color: var(--danger);
        }

        .gst-vat-tag {
          font-family: monospace;
          background-color: var(--background);
          color: var(--text-secondary);
          padding: 2px 6px;
          border-radius: var(--radius-sm);
          font-size: 0.8rem;
          border: 1px solid var(--border);
        }

        /* Profile Layout */
        .btn-back {
          margin-bottom: 20px;
        }
        .profile-grid {
          display: grid;
          grid-template-columns: 360px 1fr;
          gap: 24px;
          align-items: start;
        }
        @media (max-width: 991px) {
          .profile-grid {
            grid-template-columns: 1fr;
          }
        }
        .avatar-header {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 24px;
          padding-bottom: 16px;
          border-bottom: 1px solid var(--border);
        }
        .profile-avatar {
          width: 56px;
          height: 56px;
          border-radius: var(--radius-full);
          background-color: var(--primary);
          color: var(--text-on-primary);
          font-weight: 800;
          font-size: 1.5rem;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .bold-company {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-muted);
        }
        
        .profile-details-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .detail-item {
          display: flex;
          align-items: center;
          gap: 12px;
          color: var(--text-muted);
        }
        .detail-item.align-start {
          align-items: flex-start;
        }
        .mt-2 {
          margin-top: 2px;
        }
        .detail-val {
          display: flex;
          flex-direction: column;
        }
        .detail-val .lbl {
          font-size: 0.725rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
          margin-bottom: 2px;
        }
        .detail-val span, .detail-val a {
          font-size: 0.9rem;
          font-weight: 550;
          color: var(--text-primary);
        }
        .detail-val a:hover {
          text-decoration: underline;
          color: var(--primary);
        }
        .address-text {
          line-height: 1.4;
          white-space: pre-line;
        }

        /* Modal form helpers */
        .form-row-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        @media (max-width: 575px) {
          .form-row-grid {
            grid-template-columns: 1fr;
            gap: 0;
          }
        }
        .text-area {
          resize: vertical;
        }
        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
        }
      `}</style>
    </div>
  );
}
