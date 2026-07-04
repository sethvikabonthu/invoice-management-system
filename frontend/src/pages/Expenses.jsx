import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { Plus, Edit2, Trash2, Search, Receipt } from 'lucide-react';

export default function Expenses() {
  const { api, user } = useAuth();
  const { showNotification } = useNotification();

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [formMode, setFormMode] = useState('create'); // 'create' | 'edit'
  const [editingId, setEditingId] = useState(null);

  // Form Fields
  const [formData, setFormData] = useState({
    category: '',
    amount: '',
    vendor: '',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const categories = ['Software Utilities', 'Office Supplies', 'Rent & Utilities', 'Travel & Meals', 'Advertising', 'Salaries', 'General'];

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      let query = `?search=${search}`;
      if (categoryFilter) query += `&category=${categoryFilter}`;
      
      const data = await api.get(`/expenses${query}`);
      setExpenses(data);
    } catch (err) {
      console.error(err);
      showNotification('Failed to load expenses.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [api, search, categoryFilter]);

  const openCreateForm = () => {
    setFormMode('create');
    setFormData({
      category: 'General',
      amount: '',
      vendor: '',
      date: new Date().toISOString().split('T')[0],
      notes: ''
    });
    setIsFormOpen(true);
  };

  const openEditForm = (exp) => {
    setFormMode('edit');
    setEditingId(exp.id);
    setFormData({
      category: exp.category,
      amount: String(exp.amount),
      vendor: exp.vendor,
      date: exp.date,
      notes: exp.notes || ''
    });
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (formMode === 'create') {
        const newExp = await api.post('/expenses', formData);
        showNotification('Expense recorded successfully.', 'success');
        setExpenses(prev => [newExp, ...prev]);
      } else {
        const updated = await api.put(`/expenses/${editingId}`, formData);
        showNotification('Expense updated successfully.', 'success');
        setExpenses(prev => prev.map(exp => exp.id === editingId ? updated : exp));
      }
      setIsFormOpen(false);
    } catch (err) {
      showNotification(err.message || 'Failed to save expense.', 'error');
    }
  };

  const confirmDelete = (id) => {
    setDeleteTargetId(id);
    setIsDeleteOpen(true);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/expenses/${deleteTargetId}`);
      showNotification('Expense record removed.', 'success');
      setExpenses(prev => prev.filter(exp => exp.id !== deleteTargetId));
    } catch (err) {
      showNotification(err.message || 'Failed to delete expense.', 'error');
    }
  };

  return (
    <div className="expenses-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Expenses Tracker</h1>
          <p>Log outbound vendor bills, operational utility costs, and office supplies payments.</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateForm}>
          <Plus size={18} />
          <span>Log Expense</span>
        </button>
      </div>

      <div className="table-actions no-print">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search expenses by vendor or notes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <select
          className="form-input filter-select"
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      <div className="table-container animate-slide-up">
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Vendor</th>
              <th>Recorded By</th>
              <th>Notes</th>
              <th>Amount Logged</th>
              <th className="no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="text-center">Loading expenses logs...</td>
              </tr>
            ) : expenses.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center">No expenses logs found</td>
              </tr>
            ) : (
              expenses.map(exp => (
                <tr key={exp.id}>
                  <td>{new Date(exp.date).toLocaleDateString()}</td>
                  <td>
                    <span className="badge category-badge">
                      <Receipt size={10} />
                      {exp.category}
                    </span>
                  </td>
                  <td className="bold">{exp.vendor}</td>
                  <td>{exp.recordedBy}</td>
                  <td className="desc-cell">{exp.notes || '—'}</td>
                  <td className="bold color-danger">
                    -${exp.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="no-print actions-cell">
                    <button className="btn-table-action btn-edit" onClick={() => openEditForm(exp)} title="Edit Expense">
                      <Edit2 size={15} />
                    </button>
                    <button className="btn-table-action btn-delete" onClick={() => confirmDelete(exp.id)} title="Delete Expense">
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* CREATE/EDIT MODAL */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={formMode === 'create' ? 'Record Expense' : 'Edit Expense Details'}
      >
        <form onSubmit={handleFormSubmit} className="modal-form">
          <div className="form-row-grid">
            <div className="form-group">
              <label className="form-label">Expense Category *</label>
              <select
                className="form-input"
                required
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
              >
                {categories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Amount ($) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className="form-input"
                required
                placeholder="0.00"
                value={formData.amount}
                onChange={e => setFormData({ ...formData, amount: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-grid">
            <div className="form-group">
              <label className="form-label">Vendor / Recipient *</label>
              <input
                type="text"
                className="form-input"
                required
                placeholder="e.g. AWS Cloud Services"
                value={formData.vendor}
                onChange={e => setFormData({ ...formData, vendor: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Billing Date *</label>
              <input
                type="date"
                className="form-input"
                required
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Private Notes</label>
            <textarea
              className="form-input text-area"
              rows="3"
              placeholder="Provide invoice details or items purchased..."
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
            ></textarea>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setIsFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {formMode === 'create' ? 'Record Expense' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Expense Record"
        message="Are you sure you want to permanently delete this expense logger item?"
      />

      <style>{`
        .color-danger {
          color: var(--danger);
        }
        .desc-cell {
          max-width: 250px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      `}</style>
    </div>
  );
}
