import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { Plus, Trash2, ArrowLeft, Save } from 'lucide-react';

export default function InvoiceForm() {
  const { api } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();
  const { id } = useParams(); // Exists if we are in Edit Mode

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  // Form Fields
  const [customerId, setCustomerId] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // 14 days default due date
  );
  const [currency, setCurrency] = useState('USD');
  const [discountRate, setDiscountRate] = useState(0);
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');
  const [items, setItems] = useState([
    { productId: '', productName: '', quantity: 1, unitPrice: 0, taxRate: 18, total: 0 }
  ]);

  // Totals calculations
  const [subtotal, setSubtotal] = useState(0);
  const [taxAmount, setTaxAmount] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [grandTotal, setGrandTotal] = useState(0);

  // Load baseline resources
  useEffect(() => {
    const loadResources = async () => {
      try {
        setLoading(true);
        const [custData, prodData] = await Promise.all([
          api.get('/customers'),
          api.get('/products')
        ]);
        setCustomers(custData);
        setProducts(prodData);

        // If in Edit Mode, fetch details
        if (id) {
          const inv = await api.get(`/invoices/${id}`);
          setCustomerId(inv.customerId);
          setInvoiceDate(inv.invoiceDate);
          setDueDate(inv.dueDate);
          setCurrency(inv.currency);
          setDiscountRate(inv.discountRate);
          setNotes(inv.notes || '');
          setTerms(inv.terms || '');
          setItems(inv.items.map(item => ({
            productId: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            taxRate: item.taxRate,
            total: item.total
          })));
        }
      } catch (err) {
        console.error(err);
        showNotification('Failed to initialize resources.', 'error');
      } finally {
        setLoading(false);
      }
    };

    loadResources();
  }, [api, id]);

  // Recalculate calculations whenever items or discountRate change
  useEffect(() => {
    let sub = 0;
    let tax = 0;

    const updatedItems = items.map(item => {
      const qty = parseFloat(item.quantity) || 0;
      const price = parseFloat(item.unitPrice) || 0;
      const rate = parseFloat(item.taxRate) || 0;

      const lineSub = qty * price;
      const lineTax = lineSub * (rate / 100);
      const lineTot = lineSub + lineTax;

      sub += lineSub;
      tax += lineTax;

      return { ...item, total: parseFloat(lineTot.toFixed(2)) };
    });

    const discAmt = sub * (parseFloat(discountRate || 0) / 100);
    const gTot = Math.max(0, sub - discAmt + tax);

    setSubtotal(parseFloat(sub.toFixed(2)));
    setDiscountAmount(parseFloat(discAmt.toFixed(2)));
    setTaxAmount(parseFloat(tax.toFixed(2)));
    setGrandTotal(parseFloat(gTot.toFixed(2)));
  }, [items, discountRate]);

  const handleProductChange = (index, prodId) => {
    const prod = products.find(p => p.id === prodId);
    if (!prod) return;

    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      productId: prod.id,
      productName: prod.name,
      unitPrice: prod.unitPrice,
      taxRate: prod.taxRate
    };
    setItems(newItems);
  };

  const handleItemValueChange = (index, field, val) => {
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      [field]: val
    };
    setItems(newItems);
  };

  const addItemRow = () => {
    setItems([
      ...items,
      { productId: '', productName: '', quantity: 1, unitPrice: 0, taxRate: 18, total: 0 }
    ]);
  };

  const removeItemRow = (index) => {
    if (items.length === 1) {
      showNotification('Invoices must contain at least one item.', 'warning');
      return;
    }
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (status = 'Draft') => {
    if (!customerId) {
      showNotification('Please select a customer.', 'warning');
      return;
    }

    const invalidItem = items.some(item => !item.productId || item.quantity <= 0 || item.unitPrice < 0);
    if (invalidItem) {
      showNotification('Please fill out all line items with valid quantities/prices.', 'warning');
      return;
    }

    const payload = {
      customerId,
      invoiceDate,
      dueDate,
      currency,
      discountRate,
      notes,
      terms,
      status,
      items
    };

    try {
      setLoading(true);
      if (id) {
        // Edit existing invoice
        await api.put(`/invoices/${id}`, payload);
        showNotification('Invoice updated successfully.', 'success');
      } else {
        // Create new invoice
        await api.post('/invoices', payload);
        showNotification('Invoice created successfully.', 'success');
      }
      navigate('/invoices');
    } catch (err) {
      showNotification(err.message || 'Error occurred while saving.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="invoice-form-page animate-fade-in">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate('/invoices')}>
          <ArrowLeft size={16} />
          <span>Back to Invoices</span>
        </button>
        <h1>{id ? 'Edit Invoice' : 'Create New Invoice'}</h1>
      </div>

      {loading && <div className="card">Loading invoice editor...</div>}

      {!loading && (
        <div className="form-layout-grid">
          {/* Main Form Fields */}
          <div className="card form-main-card">
            <div className="form-row-grid">
              <div className="form-group">
                <label className="form-label">Client / Customer *</label>
                <select
                  className="form-input"
                  required
                  value={customerId}
                  onChange={e => setCustomerId(e.target.value)}
                >
                  <option value="">-- Select Client --</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.company ? `(${c.company})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Currency</label>
                <select
                  className="form-input"
                  value={currency}
                  onChange={e => setCurrency(e.target.value)}
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="INR">INR (₹)</option>
                </select>
              </div>
            </div>

            <div className="form-row-grid">
              <div className="form-group">
                <label className="form-label">Invoice Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={invoiceDate}
                  onChange={e => setInvoiceDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                />
              </div>
            </div>

            {/* Line Items Table */}
            <div className="items-table-section">
              <h3>Line Items</h3>
              
              <div className="items-grid-header">
                <span className="col-product">Product / Service</span>
                <span className="col-qty">Qty</span>
                <span className="col-price">Unit Price</span>
                <span className="col-tax">Tax (%)</span>
                <span className="col-total">Total</span>
                <span className="col-action"></span>
              </div>

              <div className="items-rows-list">
                {items.map((item, index) => (
                  <div key={index} className="item-form-row">
                    <div className="col-product">
                      <select
                        className="form-input"
                        value={item.productId}
                        onChange={e => handleProductChange(index, e.target.value)}
                      >
                        <option value="">-- Select Item --</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.sku} - {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-qty">
                      <input
                        type="number"
                        min="1"
                        className="form-input text-right"
                        value={item.quantity}
                        onChange={e => handleItemValueChange(index, 'quantity', parseInt(e.target.value, 10) || 1)}
                      />
                    </div>

                    <div className="col-price">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="form-input text-right"
                        value={item.unitPrice}
                        onChange={e => handleItemValueChange(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                      />
                    </div>

                    <div className="col-tax">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        className="form-input text-right"
                        value={item.taxRate}
                        onChange={e => handleItemValueChange(index, 'taxRate', parseFloat(e.target.value) || 0)}
                      />
                    </div>

                    <div className="col-total bold text-right">
                      ${item.total.toFixed(2)}
                    </div>

                    <div className="col-action">
                      <button type="button" className="btn-remove-row" onClick={() => removeItemRow(index)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button type="button" className="btn btn-secondary btn-add-row mt-3" onClick={addItemRow}>
                <Plus size={16} />
                <span>Add Item Line</span>
              </button>
            </div>

            <div className="form-row-grid mt-4">
              <div className="form-group">
                <label className="form-label">Client Notes</label>
                <textarea
                  className="form-input text-area"
                  rows="3"
                  placeholder="Notes shown on invoice..."
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                ></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Terms & Conditions</label>
                <textarea
                  className="form-input text-area"
                  rows="3"
                  placeholder="Payment terms, bank details..."
                  value={terms}
                  onChange={e => setTerms(e.target.value)}
                ></textarea>
              </div>
            </div>
          </div>

          {/* Checkout & Summary Sidebar Card */}
          <div className="card summary-sidebar-card">
            <h3>Invoice Summary</h3>
            
            <div className="summary-rows">
              <div className="summary-row">
                <span>Subtotal:</span>
                <span className="bold">${subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              
              <div className="summary-row">
                <span className="flex-align">
                  Discount Rate:
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="form-input inline-num-input"
                    value={discountRate}
                    onChange={e => setDiscountRate(Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                  />
                  %
                </span>
                <span className="bold color-danger">-${discountAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>

              <div className="summary-row">
                <span>Total Tax Amount:</span>
                <span className="bold">${taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>

              <div className="summary-separator"></div>

              <div className="summary-row grand-total-row">
                <span>Grand Total:</span>
                <span className="total-val">${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            <div className="summary-actions">
              <button
                type="button"
                className="btn btn-secondary w-full"
                onClick={() => handleSubmit('Draft')}
                disabled={loading}
              >
                <Save size={16} />
                <span>Save Draft</span>
              </button>
              
              <button
                type="button"
                className="btn btn-primary w-full"
                onClick={() => handleSubmit('Sent')}
                disabled={loading}
              >
                <span>Save & Mark as Sent</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .form-layout-grid {
          display: grid;
          grid-template-columns: 1fr 340px;
          gap: 24px;
          align-items: start;
        }
        @media (max-width: 991px) {
          .form-layout-grid {
            grid-template-columns: 1fr;
          }
        }

        .items-table-section {
          margin-top: 30px;
          border-top: 1px solid var(--border);
          padding-top: 24px;
        }
        .items-table-section h3 {
          font-size: 1rem;
          margin-bottom: 16px;
        }

        .items-grid-header {
          display: grid;
          grid-template-columns: 1fr 70px 110px 80px 100px 40px;
          gap: 12px;
          padding: 8px 12px;
          background-color: var(--background);
          border-radius: var(--radius-sm);
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--text-secondary);
          text-transform: uppercase;
        }

        .items-rows-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-top: 10px;
        }

        .item-form-row {
          display: grid;
          grid-template-columns: 1fr 70px 110px 80px 100px 40px;
          gap: 12px;
          align-items: center;
          padding: 4px 12px;
          border-bottom: 1px solid var(--border);
        }
        @media (max-width: 767px) {
          .items-grid-header {
            display: none;
          }
          .item-form-row {
            grid-template-columns: 1fr 1fr;
            padding: 16px 0;
            gap: 16px;
          }
          .col-product { grid-column: span 2; }
          .col-total { text-align: left !important; }
        }

        .text-right { text-align: right; }

        .btn-remove-row {
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          transition: color var(--transition-fast);
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: var(--radius-sm);
        }
        .btn-remove-row:hover {
          color: var(--danger);
          background-color: var(--danger-light);
        }

        .btn-add-row {
          padding: 8px 14px;
        }

        /* Summary Card */
        .summary-sidebar-card {
          position: sticky;
          top: calc(var(--topbar-height) + 24px);
        }
        .summary-rows {
          display: flex;
          flex-direction: column;
          gap: 14px;
          margin: 20px 0;
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          font-size: 0.875rem;
          color: var(--text-secondary);
          align-items: center;
        }
        .flex-align {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .inline-num-input {
          width: 54px;
          padding: 4px 8px;
          font-size: 0.8rem;
          text-align: center;
        }
        .summary-separator {
          height: 1px;
          background-color: var(--border);
        }
        .grand-total-row {
          color: var(--text-primary);
          font-size: 1rem;
        }
        .total-val {
          font-size: 1.35rem;
          font-weight: 800;
          color: var(--primary);
        }

        .summary-actions {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: 20px;
        }
        .w-full { width: 100%; }
        .mt-3 { margin-top: 12px; }
        .mt-4 { margin-top: 16px; }
      `}</style>
    </div>
  );
}
