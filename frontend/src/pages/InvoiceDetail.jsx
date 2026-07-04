import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import Modal from '../components/Modal';
import {
  ArrowLeft,
  Printer,
  Mail,
  Check,
  Copy,
  DollarSign,
  Calendar,
  CreditCard,
  FileText
} from 'lucide-react';

export default function InvoiceDetail() {
  const { api } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();
  const { id } = useParams();

  const [invoice, setInvoice] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  // Payments Modals
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [payTrxId, setPayTrxId] = useState('');
  const [payNotes, setPayNotes] = useState('');

  const fetchInvoiceDetails = async () => {
    try {
      setLoading(true);
      const [invData, settingsData] = await Promise.all([
        api.get(`/invoices/${id}`),
        api.get('/settings')
      ]);
      setInvoice(invData);
      setSettings(settingsData);
      setPayAmount(String(invData.balanceDue)); // Default to paying remaining balance
    } catch (err) {
      console.error(err);
      showNotification('Failed to load invoice details.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoiceDetails();
  }, [api, id]);

  const handlePrint = () => {
    window.print();
  };

  const handleEmail = async () => {
    try {
      await api.post(`/invoices/${id}/send`);
      showNotification('Invoice sent successfully (Mock Email Triggered).', 'success');
      setInvoice(prev => ({ ...prev, status: prev.status === 'Draft' ? 'Sent' : prev.status }));
    } catch (err) {
      showNotification('Failed to email invoice.', 'error');
    }
  };

  const handleDuplicate = async () => {
    try {
      const duplicated = await api.post(`/invoices/${id}/duplicate`);
      showNotification(`Duplicated to draft invoice ${duplicated.invoiceNumber}.`, 'success');
      navigate(`/invoices/${duplicated.id}`);
    } catch (err) {
      showNotification('Duplication failed.', 'error');
    }
  };

  const handleQuickPay = async () => {
    try {
      const res = await api.post(`/invoices/${id}/pay`);
      showNotification(res.message, 'success');
      fetchInvoiceDetails();
    } catch (err) {
      showNotification(err.message || 'Payment recording failed.', 'error');
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    const amountVal = parseFloat(payAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      showNotification('Payment amount must be positive.', 'warning');
      return;
    }

    try {
      const res = await api.post('/payments', {
        invoiceId: invoice.id,
        amount: amountVal,
        paymentDate: payDate,
        paymentMethod: payMethod,
        transactionId: payTrxId,
        notes: payNotes
      });

      showNotification(res.message, 'success');
      setIsPayModalOpen(false);
      
      // Clear payment form
      setPayTrxId('');
      setPayNotes('');

      fetchInvoiceDetails();
    } catch (err) {
      showNotification(err.message || 'Failed to record payment.', 'error');
    }
  };

  if (loading) return <div className="card">Loading invoice details...</div>;
  if (!invoice || !settings) return <div className="card">Invoice details not found.</div>;

  return (
    <div className="invoice-detail-page animate-fade-in">
      {/* Action Bar */}
      <div className="detail-actions-bar no-print">
        <button className="btn btn-secondary" onClick={() => navigate('/invoices')}>
          <ArrowLeft size={16} />
          <span>Back to Invoices</span>
        </button>

        <div className="action-buttons-group">
          <button className="btn btn-secondary" onClick={handlePrint}>
            <Printer size={16} />
            <span>Print / PDF</span>
          </button>
          
          <button className="btn btn-secondary" onClick={handleEmail}>
            <Mail size={16} />
            <span>Email Client</span>
          </button>

          <button className="btn btn-secondary" onClick={handleDuplicate}>
            <Copy size={16} />
            <span>Duplicate</span>
          </button>

          {invoice.balanceDue > 0 && invoice.status !== 'Draft' && (
            <>
              <button className="btn btn-secondary" onClick={handleQuickPay}>
                <Check size={16} />
                <span>Mark Paid</span>
              </button>
              <button className="btn btn-primary" onClick={() => setIsPayModalOpen(true)}>
                <DollarSign size={16} />
                <span>Record Payment</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Invoice Letterhead Wrapper */}
      <div className="invoice-print-wrapper card print-container">
        {/* Header */}
        <div className="letterhead-header">
          <div className="company-info-block">
            {settings.logo ? (
              <img src={settings.logo} alt="Company Logo" className="invoice-logo" />
            ) : (
              <div className="logo-initials-badge">📊</div>
            )}
            <div>
              <h2>{settings.companyName}</h2>
              <p>{settings.address}</p>
              <p>Email: {settings.email} | Phone: {settings.phone}</p>
              <p>GST/VAT Tax ID: {settings.gstVatNumber}</p>
            </div>
          </div>

          <div className="invoice-meta-block">
            <h1 className="invoice-doc-title">INVOICE</h1>
            <div className="meta-details-grid">
              <span className="lbl">Invoice Number:</span>
              <span className="val bold">{invoice.invoiceNumber}</span>
              
              <span className="lbl">Invoice Date:</span>
              <span className="val">{new Date(invoice.invoiceDate).toLocaleDateString()}</span>
              
              <span className="lbl">Due Date:</span>
              <span className="val">{new Date(invoice.dueDate).toLocaleDateString()}</span>

              <span className="lbl">Status:</span>
              <span className="val">
                <span className={`badge badge-${invoice.status.toLowerCase()}`}>
                  <span className="badge-dot"></span>
                  {invoice.status}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="invoice-bill-to-row">
          <div className="bill-to-block">
            <h3>Bill To:</h3>
            {invoice.customerDetails ? (
              <>
                <p className="bold">{invoice.customerDetails.name}</p>
                {invoice.customerDetails.company && <p className="company">{invoice.customerDetails.company}</p>}
                <p className="address">{invoice.customerDetails.billingAddress}</p>
                <p>Email: {invoice.customerDetails.email} | Phone: {invoice.customerDetails.phone}</p>
                {invoice.customerDetails.gstVatNumber && (
                  <p className="vat">GST/VAT Tax ID: <strong>{invoice.customerDetails.gstVatNumber}</strong></p>
                )}
              </>
            ) : (
              <p>Unknown customer details.</p>
            )}
          </div>

          {/* QR Code generator using responsive SVGs */}
          <div className="qr-code-block">
            <svg width="100" height="100" viewBox="0 0 100 100" className="qr-code-svg">
              <rect width="100" height="100" fill="white" />
              {/* Draw nested borders simulating QR anchors */}
              <rect x="5" y="5" width="25" height="25" fill="black" />
              <rect x="10" y="10" width="15" height="15" fill="white" />
              <rect x="12" y="12" width="11" height="11" fill="black" />

              <rect x="70" y="5" width="25" height="25" fill="black" />
              <rect x="75" y="10" width="15" height="15" fill="white" />
              <rect x="77" y="12" width="11" height="11" fill="black" />

              <rect x="5" y="70" width="25" height="25" fill="black" />
              <rect x="10" y="75" width="15" height="15" fill="white" />
              <rect x="12" y="77" width="11" height="11" fill="black" />

              {/* Mock binary pixels */}
              <rect x="40" y="10" width="8" height="8" fill="black" />
              <rect x="55" y="15" width="6" height="6" fill="black" />
              <rect x="45" y="30" width="10" height="10" fill="black" />
              <rect x="15" y="45" width="8" height="6" fill="black" />
              <rect x="35" y="45" width="15" height="8" fill="black" />
              <rect x="60" y="40" width="12" height="12" fill="black" />
              <rect x="80" y="45" width="8" height="8" fill="black" />
              
              <rect x="45" y="60" width="6" height="12" fill="black" />
              <rect x="60" y="70" width="10" height="8" fill="black" />
              <rect x="80" y="70" width="12" height="12" fill="black" />
              <rect x="40" y="80" width="12" height="6" fill="black" />
            </svg>
            <span className="qr-lbl">Scan to pay / verify</span>
          </div>
        </div>

        {/* Invoice items table */}
        <div className="table-container items-print-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product Description</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Unit Price</th>
                <th className="text-right">Tax Rate</th>
                <th className="text-right">Line Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="bold">{item.productName}</td>
                  <td className="text-right">{item.quantity}</td>
                  <td className="text-right">${item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="text-right">{item.taxRate}%</td>
                  <td className="text-right bold">${item.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Calculations Block */}
        <div className="invoice-calculations-footer">
          <div className="notes-col">
            {invoice.notes && (
              <div className="invoice-notes-card">
                <h4>Notes:</h4>
                <p>{invoice.notes}</p>
              </div>
            )}
            {invoice.terms && (
              <div className="invoice-notes-card">
                <h4>Terms & Conditions:</h4>
                <p className="pre">{invoice.terms}</p>
              </div>
            )}
          </div>

          <div className="totals-col">
            <div className="tot-row">
              <span>Subtotal:</span>
              <span>${invoice.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
            
            {invoice.discountRate > 0 && (
              <div className="tot-row color-danger">
                <span>Discount ({invoice.discountRate}%):</span>
                <span>-${invoice.discountAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            )}

            <div className="tot-row">
              <span>Tax Total:</span>
              <span>${invoice.taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>

            <div className="tot-row grand-total-row">
              <span>Grand Total:</span>
              <span className="bold">${invoice.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>

            <div className="tot-row remaining-due-row">
              <span>Balance Due:</span>
              <span className="bold color-danger">${invoice.balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        {/* Payments History List */}
        {invoice.payments && invoice.payments.length > 0 && (
          <div className="payments-log-section mt-4">
            <h3>Payments Logged</h3>
            <div className="table-container mt-2">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Payment Method</th>
                    <th>Transaction ID</th>
                    <th>Amount Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.payments.map((p, idx) => (
                    <tr key={idx}>
                      <td>{new Date(p.paymentDate).toLocaleDateString()}</td>
                      <td>{p.paymentMethod}</td>
                      <td className="bold">{p.transactionId}</td>
                      <td className="bold color-success">+${p.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* RECORD PAYMENT MODAL */}
      <Modal
        isOpen={isPayModalOpen}
        onClose={() => setIsPayModalOpen(false)}
        title={`Record Payment - ${invoice.invoiceNumber}`}
      >
        <form onSubmit={handleRecordPayment} className="modal-form">
          <div className="form-group">
            <label className="form-label">Remaining Balance Due</label>
            <div className="remaining-balance-banner">
              ${invoice.balanceDue.toLocaleString()} {invoice.currency}
            </div>
          </div>

          <div className="form-row-grid">
            <div className="form-group">
              <label className="form-label">Payment Amount *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={invoice.balanceDue}
                className="form-input"
                required
                value={payAmount}
                onChange={e => setPayAmount(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Payment Date *</label>
              <input
                type="date"
                className="form-input"
                required
                value={payDate}
                onChange={e => setPayDate(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row-grid">
            <div className="form-group">
              <label className="form-label">Payment Method *</label>
              <select
                className="form-input"
                value={payMethod}
                onChange={e => setPayMethod(e.target.value)}
              >
                <option value="Bank Transfer">Bank Transfer / Wire</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Cash">Cash</option>
                <option value="UPI">UPI / Online Wallet</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Transaction / Reference ID</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. TXN10293847"
                value={payTrxId}
                onChange={e => setPayTrxId(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Private Notes</label>
            <textarea
              className="form-input text-area"
              rows="3"
              placeholder="Private details, check numbers..."
              value={payNotes}
              onChange={e => setPayNotes(e.target.value)}
            ></textarea>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setIsPayModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Record Payment
            </button>
          </div>
        </form>
      </Modal>

      <style>{`
        .detail-actions-bar {
          display: flex;
          justify-content: space-between;
          margin-bottom: 24px;
          gap: 16px;
        }
        @media (max-width: 767px) {
          .detail-actions-bar {
            flex-direction: column;
          }
          .action-buttons-group {
            width: 100%;
            justify-content: space-between;
          }
        }

        .action-buttons-group {
          display: flex;
          gap: 10px;
        }

        .invoice-print-wrapper {
          padding: 48px;
        }
        @media (max-width: 575px) {
          .invoice-print-wrapper {
            padding: 24px;
          }
        }

        .letterhead-header {
          display: flex;
          justify-content: space-between;
          border-bottom: 2px solid var(--border);
          padding-bottom: 30px;
          gap: 24px;
        }
        @media (max-width: 767px) {
          .letterhead-header {
            flex-direction: column;
            gap: 20px;
          }
        }

        .company-info-block {
          display: flex;
          gap: 16px;
        }
        .logo-initials-badge {
          width: 60px;
          height: 60px;
          border-radius: var(--radius-md);
          background-color: var(--primary-light);
          color: var(--primary);
          font-size: 2rem;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .invoice-logo {
          max-width: 120px;
          max-height: 60px;
        }
        
        .invoice-meta-block {
          text-align: right;
        }
        @media (max-width: 767px) {
          .invoice-meta-block {
            text-align: left;
          }
        }
        .invoice-doc-title {
          font-size: 2.25rem;
          font-weight: 800;
          color: var(--primary);
          margin-bottom: 12px;
        }
        .meta-details-grid {
          display: grid;
          grid-template-columns: auto auto;
          gap: 8px 16px;
          justify-content: end;
          text-align: left;
        }
        @media (max-width: 767px) {
          .meta-details-grid {
            justify-content: start;
          }
        }
        .meta-details-grid .lbl {
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--text-muted);
          text-transform: uppercase;
        }
        .meta-details-grid .val {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        /* Bill To & QR Code Row */
        .invoice-bill-to-row {
          display: flex;
          justify-content: space-between;
          margin-top: 30px;
          padding-bottom: 24px;
          gap: 24px;
        }
        @media (max-width: 575px) {
          .invoice-bill-to-row {
            flex-direction: column;
          }
        }
        .bill-to-block h3 {
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--text-muted);
          text-transform: uppercase;
          margin-bottom: 10px;
        }
        .bill-to-block .address {
          white-space: pre-line;
          margin-top: 4px;
        }

        .qr-code-block {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }
        .qr-code-svg {
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
        }
        .qr-lbl {
          font-size: 0.7rem;
          font-weight: 700;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .items-print-table-container {
          margin-top: 30px;
        }

        /* Calculations Footer */
        .invoice-calculations-footer {
          display: flex;
          justify-content: space-between;
          margin-top: 30px;
          gap: 30px;
        }
        @media (max-width: 767px) {
          .invoice-calculations-footer {
            flex-direction: column-reverse;
          }
        }
        .notes-col {
          flex-grow: 1;
          display: flex;
          flex-direction: column;
          gap: 16px;
          max-width: 480px;
        }
        .invoice-notes-card {
          background-color: var(--background);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 16px;
        }
        .invoice-notes-card h4 {
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--text-secondary);
          text-transform: uppercase;
          margin-bottom: 6px;
        }
        .invoice-notes-card p {
          font-size: 0.85rem;
          color: var(--text-secondary);
          line-height: 1.4;
        }
        .invoice-notes-card p.pre {
          white-space: pre-line;
        }

        .totals-col {
          width: 300px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        @media (max-width: 767px) {
          .totals-col {
            width: 100%;
          }
        }
        .tot-row {
          display: flex;
          justify-content: space-between;
          font-size: 0.9rem;
          color: var(--text-secondary);
        }
        .tot-row.grand-total-row {
          font-size: 1.05rem;
          color: var(--text-primary);
          border-top: 1px solid var(--border);
          padding-top: 10px;
        }
        .tot-row.remaining-due-row {
          font-size: 1.05rem;
          background-color: var(--danger-light);
          padding: 8px 12px;
          border-radius: var(--radius-sm);
        }

        /* Pay modal helpers */
        .remaining-balance-banner {
          background-color: var(--primary-light);
          color: var(--primary);
          padding: 12px 16px;
          border-radius: var(--radius-md);
          font-weight: 800;
          font-size: 1.2rem;
          text-align: center;
        }
      `}</style>
    </div>
  );
}
