import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { Plus, Eye, Check, Copy, Trash2, Search, Filter, Calendar } from 'lucide-react';

export default function Invoices() {
  const { api, user } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();

  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Delete Confirm
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      let query = `?search=${search}`;
      if (statusFilter) query += `&status=${statusFilter}`;
      if (customerFilter) query += `&customerId=${customerFilter}`;
      if (startDate) query += `&startDate=${startDate}`;
      if (endDate) query += `&endDate=${endDate}`;

      const data = await api.get(`/invoices${query}`);
      setInvoices(data);
    } catch (err) {
      console.error(err);
      showNotification('Failed to load invoices.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const data = await api.get('/customers');
      setCustomers(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [api]);

  useEffect(() => {
    fetchInvoices();
  }, [api, search, statusFilter, customerFilter, startDate, endDate]);

  const handleDuplicate = async (id, invoiceNumber, e) => {
    e.stopPropagation();
    try {
      const duplicated = await api.post(`/invoices/${id}/duplicate`);
      showNotification(`Duplicated invoice to ${duplicated.invoiceNumber}.`, 'success');
      setInvoices(prev => [duplicated, ...prev]);
    } catch (err) {
      showNotification('Failed to duplicate invoice.', 'error');
    }
  };

  const handleQuickPay = async (id, invoiceNumber, e) => {
    e.stopPropagation();
    try {
      const res = await api.post(`/invoices/${id}/pay`);
      showNotification(res.message, 'success');
      setInvoices(prev =>
        prev.map(inv => (inv.id === id ? { ...inv, status: 'Paid', balanceDue: 0 } : inv))
      );
    } catch (err) {
      showNotification(err.message || 'Payment recording failed.', 'error');
    }
  };

  const confirmDelete = (id, e) => {
    e.stopPropagation();
    setDeleteTargetId(id);
    setIsDeleteOpen(true);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/invoices/${deleteTargetId}`);
      showNotification('Invoice deleted successfully.', 'success');
      setInvoices(prev => prev.filter(inv => inv.id !== deleteTargetId));
    } catch (err) {
      showNotification(err.message || 'Failed to delete invoice.', 'error');
    }
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setCustomerFilter('');
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="invoices-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Invoices</h1>
          <p>Create, duplicate, track, print, and record payments for customer invoices.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/invoices/new')}>
          <Plus size={18} />
          <span>Create Invoice</span>
        </button>
      </div>

      {/* Advanced Filters Panel */}
      <div className="filters-card card no-print">
        <div className="search-row">
          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search by invoice number or client name..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <button className="btn btn-secondary btn-clear" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>

        <div className="filters-grid">
          <div className="filter-group">
            <label className="filter-lbl"><Filter size={12} /> Status</label>
            <select
              className="form-input"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Sent">Sent</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Overdue">Overdue</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-lbl"><Filter size={12} /> Customer</label>
            <select
              className="form-input"
              value={customerFilter}
              onChange={e => setCustomerFilter(e.target.value)}
            >
              <option value="">All Customers</option>
              {customers.map(cust => (
                <option key={cust.id} value={cust.id}>{cust.name}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-lbl"><Calendar size={12} /> Start Date</label>
            <input
              type="date"
              className="form-input"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label className="filter-lbl"><Calendar size={12} /> End Date</label>
            <input
              type="date"
              className="form-input"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Invoices List Table */}
      <div className="table-container animate-slide-up">
        <table className="data-table">
          <thead>
            <tr>
              <th>Invoice Number</th>
              <th>Customer</th>
              <th>Created Date</th>
              <th>Due Date</th>
              <th>Grand Total</th>
              <th>Balance Due</th>
              <th>Status</th>
              <th className="no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="8" className="text-center">Loading invoices database...</td>
              </tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan="8" className="text-center">No invoices found</td>
              </tr>
            ) : (
              invoices.map(inv => (
                <tr key={inv.id} className="clickable-row" onClick={() => navigate(`/invoices/${inv.id}`)}>
                  <td className="bold">{inv.invoiceNumber}</td>
                  <td>{inv.customerName}</td>
                  <td>{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                  <td>{new Date(inv.dueDate).toLocaleDateString()}</td>
                  <td className="bold">${inv.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className={inv.balanceDue > 0 && inv.status !== 'Draft' ? 'color-danger bold' : 'bold'}>
                    ${inv.balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td>
                    <span className={`badge badge-${inv.status.toLowerCase()}`}>
                      <span className="badge-dot"></span>
                      {inv.status}
                    </span>
                  </td>
                  <td className="no-print actions-cell" onClick={e => e.stopPropagation()}>
                    <button className="btn-table-action btn-view" onClick={() => navigate(`/invoices/${inv.id}`)} title="View Details">
                      <Eye size={15} />
                    </button>
                    {inv.status !== 'Paid' && inv.status !== 'Draft' && inv.status !== 'Cancelled' && (
                      <button className="btn-table-action btn-quickpay" onClick={(e) => handleQuickPay(inv.id, inv.invoiceNumber, e)} title="Quick Mark as Paid">
                        <Check size={15} />
                      </button>
                    )}
                    <button className="btn-table-action btn-duplicate" onClick={(e) => handleDuplicate(inv.id, inv.invoiceNumber, e)} title="Duplicate Invoice">
                      <Copy size={15} />
                    </button>
                    {inv.status !== 'Paid' && (
                      <button className="btn-table-action btn-delete" onClick={(e) => confirmDelete(inv.id, e)} title="Delete Invoice">
                        <Trash2 size={15} />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Invoice"
        message="Are you sure you want to permanently delete this invoice? All associated payments will be deleted too."
      />

      <style>{`
        .filters-card {
          padding: 20px;
          margin-bottom: 24px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .search-row {
          display: flex;
          gap: 16px;
        }
        .btn-clear {
          flex-shrink: 0;
          white-space: nowrap;
        }

        .filters-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }
        @media (max-width: 991px) {
          .filters-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (max-width: 575px) {
          .filters-grid {
            grid-template-columns: 1fr;
          }
          .search-row {
            flex-direction: column;
          }
        }

        .filter-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .filter-lbl {
          font-size: 0.775rem;
          font-weight: 700;
          color: var(--text-secondary);
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .btn-quickpay:hover {
          color: var(--success);
          border-color: var(--success);
        }
        .btn-duplicate:hover {
          color: var(--primary);
          border-color: var(--primary);
        }
        .btn-view:hover {
          color: var(--primary);
          border-color: var(--primary);
        }
        
        .color-danger {
          color: var(--danger);
        }
      `}</style>
    </div>
  );
}
