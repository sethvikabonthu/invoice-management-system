import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { Save, Shield } from 'lucide-react';

export default function Settings() {
  const { api } = useAuth();
  const { showNotification } = useNotification();

  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    companyName: '',
    logo: '',
    address: '',
    phone: '',
    email: '',
    gstVatNumber: '',
    invoicePrefix: 'INV',
    currency: 'USD',
    timeZone: 'UTC',
    taxPercentage: '18'
  });

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await api.get('/settings');
      setFormData({
        companyName: data.companyName || '',
        logo: data.logo || '',
        address: data.address || '',
        phone: data.phone || '',
        email: data.email || '',
        gstVatNumber: data.gstVatNumber || '',
        invoicePrefix: data.invoicePrefix || 'INV',
        currency: data.currency || 'USD',
        timeZone: data.timeZone || 'UTC',
        taxPercentage: String(data.taxPercentage !== undefined ? data.taxPercentage : 18)
      });
    } catch (err) {
      console.error(err);
      showNotification('Failed to load company settings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [api]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const updated = await api.put('/settings', formData);
      showNotification('Business settings updated successfully.', 'success');
    } catch (err) {
      showNotification(err.message || 'Failed to save settings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="settings-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>Configure company profiles, default invoice prefixes, currencies, and base tax structures.</p>
        </div>
      </div>

      {loading ? (
        <div className="card">Loading settings panel...</div>
      ) : (
        <div className="settings-layout-grid">
          <form onSubmit={handleSubmit} className="card settings-form-card">
            <h3>Business Information</h3>
            <p className="section-subtitle">This info will display directly on all generated printable customer invoices.</p>

            <div className="form-row-grid mt-4">
              <div className="form-group">
                <label className="form-label">Legal Company Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={formData.companyName}
                  onChange={e => setFormData({ ...formData, companyName: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Billing Email Address *</label>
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
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">GST/VAT Tax Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.gstVatNumber}
                  onChange={e => setFormData({ ...formData, gstVatNumber: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Company Logo URL (PNG/JPG)</label>
              <input
                type="text"
                className="form-input"
                placeholder="https://company.com/logo.png"
                value={formData.logo}
                onChange={e => setFormData({ ...formData, logo: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Business Address</label>
              <textarea
                className="form-input text-area"
                rows="3"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
              ></textarea>
            </div>

            <h3 className="section-divider">Invoice Preferences</h3>
            
            <div className="form-row-grid mt-4">
              <div className="form-group">
                <label className="form-label">Invoice Number Prefix</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.invoicePrefix}
                  onChange={e => setFormData({ ...formData, invoicePrefix: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Default Base Tax Percentage (%)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  className="form-input"
                  value={formData.taxPercentage}
                  onChange={e => setFormData({ ...formData, taxPercentage: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row-grid">
              <div className="form-group">
                <label className="form-label">Primary Currency</label>
                <select
                  className="form-input"
                  value={formData.currency}
                  onChange={e => setFormData({ ...formData, currency: e.target.value })}
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="INR">INR (₹)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Time Zone</label>
                <select
                  className="form-input"
                  value={formData.timeZone}
                  onChange={e => setFormData({ ...formData, timeZone: e.target.value })}
                >
                  <option value="UTC">UTC</option>
                  <option value="GMT">GMT</option>
                  <option value="EST">EST</option>
                  <option value="IST">IST</option>
                </select>
              </div>
            </div>

            <div className="settings-actions mt-4">
              <button type="submit" className="btn btn-primary btn-save">
                <Save size={16} />
                <span>Save Configuration</span>
              </button>
            </div>
          </form>

          {/* Security Banner Card */}
          <div className="card settings-security-card">
            <div className="security-title-row">
              <Shield size={24} className="color-primary" />
              <h3>System Security</h3>
            </div>
            <p>
              Security parameters, API integration endpoints, and database connection pools are locked under Admin scopes.
            </p>
            <div className="security-bullet">
              <strong>Database status:</strong> Persistent Local JSON
            </div>
            <div className="security-bullet">
              <strong>JWT expirations:</strong> 24 Hours
            </div>
          </div>
        </div>
      )}

      <style>{`
        .settings-layout-grid {
          display: grid;
          grid-template-columns: 1fr 320px;
          gap: 24px;
          align-items: start;
        }
        @media (max-width: 991px) {
          .settings-layout-grid {
            grid-template-columns: 1fr;
          }
        }

        .settings-form-card {
          padding: 30px;
        }
        .section-subtitle {
          font-size: 0.85rem;
          color: var(--text-muted);
          margin-top: 4px;
        }
        .section-divider {
          margin-top: 30px;
          border-top: 1px solid var(--border);
          padding-top: 24px;
        }

        .settings-actions {
          display: flex;
          justify-content: flex-end;
          border-top: 1px solid var(--border);
          padding-top: 20px;
        }
        .btn-save {
          padding: 12px 24px;
        }

        /* Security Card */
        .settings-security-card {
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .security-title-row {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .security-title-row h3 {
          font-size: 1rem;
        }
        .color-primary { color: var(--primary); }
        .security-bullet {
          background-color: var(--background);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 8px 12px;
          font-size: 0.825rem;
          color: var(--text-secondary);
        }
      `}</style>
    </div>
  );
}
