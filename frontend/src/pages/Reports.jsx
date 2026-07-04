import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { API_BASE_URL } from '../context/AuthContext';
import { Download, FileText, BarChart3, TrendingUp, DollarSign, Receipt } from 'lucide-react';

export default function Reports() {
  const { token } = useAuth();
  const { showNotification } = useNotification();

  const [activeReport, setActiveReport] = useState('revenue'); // 'revenue' | 'taxes' | 'expenses' | 'outstanding'

  const handleExport = (format) => {
    // Open export link in new tab with auth token
    const downloadUrl = `${API_BASE_URL}/reports/export?format=${format}&type=${activeReport}&token=${token || localStorage.getItem('token')}`;
    
    // We can trigger download programmatically
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', `${activeReport}_report.${format === 'excel' ? 'xlsx' : format}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification(`Downloading ${activeReport.toUpperCase()} report as ${format.toUpperCase()}`, 'info');
  };

  return (
    <div className="reports-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Financial Reports</h1>
          <p>Extract financial analytics, tax aggregates, outstanding balances, and export data spreadsheets.</p>
        </div>
      </div>

      <div className="reports-grid-layout">
        {/* Reports Side Menu */}
        <div className="card report-menu-card">
          <h3>Report Types</h3>
          <div className="report-menu-list">
            <button
              className={`menu-btn ${activeReport === 'revenue' ? 'active' : ''}`}
              onClick={() => setActiveReport('revenue')}
            >
              <TrendingUp size={16} />
              <span>Revenue Report</span>
            </button>
            <button
              className={`menu-btn ${activeReport === 'outstanding' ? 'active' : ''}`}
              onClick={() => setActiveReport('outstanding')}
            >
              <DollarSign size={16} />
              <span>Outstanding Invoices</span>
            </button>
            <button
              className={`menu-btn ${activeReport === 'taxes' ? 'active' : ''}`}
              onClick={() => setActiveReport('taxes')}
            >
              <FileText size={16} />
              <span>Tax / VAT Ledger</span>
            </button>
            <button
              className={`menu-btn ${activeReport === 'expenses' ? 'active' : ''}`}
              onClick={() => setActiveReport('expenses')}
            >
              <Receipt size={16} />
              <span>Expense Statement</span>
            </button>
          </div>
        </div>

        {/* Report Preview & Download Panel */}
        <div className="card report-view-card">
          <div className="report-view-header">
            <div>
              <h3>
                {activeReport === 'revenue' && 'Revenue & Collections Summary'}
                {activeReport === 'outstanding' && 'Outstanding Receivables Report'}
                {activeReport === 'taxes' && 'Tax Collected / VAT Summary'}
                {activeReport === 'expenses' && 'Business Outgoings Statement'}
              </h3>
              <p>Download structured data files representing your current financial records.</p>
            </div>
            
            <span className="visual-icon">📊</span>
          </div>

          <div className="report-actions-container">
            <h4>Export Report As:</h4>
            <div className="export-buttons-grid">
              <button className="btn btn-secondary export-btn" onClick={() => handleExport('csv')}>
                <Download size={16} />
                <div className="export-btn-text">
                  <span className="title">Comma-Separated CSV</span>
                  <span className="desc">Ideal for database imports</span>
                </div>
              </button>

              <button className="btn btn-secondary export-btn" onClick={() => handleExport('excel')}>
                <Download size={16} />
                <div className="export-btn-text">
                  <span className="title">Microsoft Excel (XLSX)</span>
                  <span className="desc">Ready for spreadsheet calculations</span>
                </div>
              </button>

              <button className="btn btn-secondary export-btn" onClick={() => handleExport('pdf')}>
                <Download size={16} />
                <div className="export-btn-text">
                  <span className="title">Portable Document PDF</span>
                  <span className="desc">Printable corporate statement layout</span>
                </div>
              </button>
            </div>
          </div>

          {/* Quick Informative Banner */}
          <div className="reports-warning-banner">
            <span className="info-badge">INFO</span>
            <p>
              Generated exports dynamically compile all logged payments, invoice entries, and expenses from the database matching real-time business ledgers.
            </p>
          </div>
        </div>
      </div>

      <style>{`
        .reports-grid-layout {
          display: grid;
          grid-template-columns: 280px 1fr;
          gap: 24px;
          align-items: start;
        }
        @media (max-width: 767px) {
          .reports-grid-layout {
            grid-template-columns: 1fr;
          }
        }

        .report-menu-card {
          padding: 20px;
        }
        .report-menu-card h3 {
          font-size: 0.95rem;
          text-transform: uppercase;
          color: var(--text-muted);
          letter-spacing: 0.05em;
          margin-bottom: 16px;
        }
        .report-menu-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .menu-btn {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          border-radius: var(--radius-md);
          background: none;
          border: none;
          color: var(--text-secondary);
          font-weight: 600;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all var(--transition-fast);
          text-align: left;
        }
        .menu-btn:hover {
          background-color: var(--surface-hover);
          color: var(--text-primary);
        }
        .menu-btn.active {
          background-color: var(--primary-light);
          color: var(--primary);
        }

        /* View Card */
        .report-view-card {
          padding: 30px;
        }
        .report-view-header {
          display: flex;
          justify-content: space-between;
          border-bottom: 1px solid var(--border);
          padding-bottom: 24px;
          align-items: center;
        }
        .report-view-header h3 {
          font-size: 1.25rem;
          color: var(--text-primary);
          margin-bottom: 6px;
        }
        .report-view-header p {
          font-size: 0.9rem;
          color: var(--text-secondary);
        }
        .visual-icon {
          font-size: 2.5rem;
        }

        .report-actions-container {
          margin-top: 30px;
        }
        .report-actions-container h4 {
          font-size: 0.9rem;
          font-weight: 700;
          margin-bottom: 16px;
          color: var(--text-secondary);
        }

        .export-buttons-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
        }
        .export-btn {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          gap: 16px;
          padding: 16px 20px;
          text-align: left;
          border-color: var(--border);
          border-radius: var(--radius-md);
        }
        .export-btn:hover {
          border-color: var(--text-muted);
          transform: translateY(-1px);
        }
        .export-btn-text {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .export-btn-text .title {
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--text-primary);
        }
        .export-btn-text .desc {
          font-size: 0.775rem;
          color: var(--text-muted);
        }

        .reports-warning-banner {
          margin-top: 30px;
          background-color: var(--primary-light);
          padding: 16px 20px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .info-badge {
          background-color: var(--primary);
          color: var(--text-on-primary);
          font-size: 0.7rem;
          font-weight: 800;
          padding: 3px 8px;
          border-radius: var(--radius-sm);
        }
        .reports-warning-banner p {
          font-size: 0.85rem;
          color: var(--text-secondary);
          line-height: 1.4;
        }
      `}</style>
    </div>
  );
}
