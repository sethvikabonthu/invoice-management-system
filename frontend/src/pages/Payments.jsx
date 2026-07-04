import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { Search, DollarSign, Calendar, Eye } from 'lucide-react';

export default function Payments() {
  const { api } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();

  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const data = await api.get('/payments');
      setPayments(data);
    } catch (err) {
      console.error(err);
      showNotification('Failed to load payment history.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [api]);

  const filteredPayments = payments.filter(p => 
    p.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
    p.customerName.toLowerCase().includes(search.toLowerCase()) ||
    (p.transactionId && p.transactionId.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="payments-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Payments Log</h1>
          <p>History of all payments recorded, credit transactions, and incoming deposits.</p>
        </div>
      </div>

      <div className="table-actions no-print">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search payments by Invoice #, client name, transaction ID..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="table-container animate-slide-up">
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Invoice Number</th>
              <th>Client / Customer</th>
              <th>Payment Method</th>
              <th>Transaction ID</th>
              <th>Amount Logged</th>
              <th className="no-print">Invoice Link</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="text-center">Loading payment database...</td>
              </tr>
            ) : filteredPayments.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center">No payment records found</td>
              </tr>
            ) : (
              filteredPayments.map(p => (
                <tr key={p.id}>
                  <td>{new Date(p.paymentDate).toLocaleDateString()}</td>
                  <td className="bold">{p.invoiceNumber}</td>
                  <td>{p.customerName}</td>
                  <td>
                    <span className="badge-pay-method">
                      {p.paymentMethod === 'Cash' && '💵'}
                      {p.paymentMethod === 'Bank Transfer' && '🏦'}
                      {p.paymentMethod === 'Credit Card' && '💳'}
                      {p.paymentMethod === 'UPI' && '📱'}
                      {' '}{p.paymentMethod}
                    </span>
                  </td>
                  <td className="bold">{p.transactionId || '—'}</td>
                  <td className="bold color-success">
                    +${p.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="no-print actions-cell">
                    <button className="btn-table-action btn-view" onClick={() => navigate(`/invoices/${p.invoiceId}`)} title="View Invoice">
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .badge-pay-method {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-secondary);
        }
        .color-success {
          color: var(--success);
        }
        .btn-view:hover {
          color: var(--primary);
          border-color: var(--primary);
        }
      `}</style>
    </div>
  );
}
