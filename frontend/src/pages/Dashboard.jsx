import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { RevenueTrendChart, StatusPieChart, CustomerGrowthChart } from '../components/ChartSVG';
import {
  FileText,
  CheckCircle,
  Clock,
  AlertTriangle,
  TrendingUp,
  Plus,
  Receipt,
  DollarSign,
  BarChart3,
  ChevronRight
} from 'lucide-react';

export default function Dashboard() {
  const { api, user } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reports/dashboard');
      setData(res);
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
      showNotification('Could not load dashboard metrics.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [api]);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading dashboard analytics...</p>
        <style>{`
          .dashboard-loading {
            height: 60vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 16px;
            color: var(--text-secondary);
          }
          .spinner {
            width: 40px;
            height: 40px;
            border: 4px solid var(--border);
            border-top-color: var(--primary);
            border-radius: 50%;
            animation: spin 1s linear infinite;
          }
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  if (!data) return <div className="card">Error loading dashboard.</div>;

  const { metrics, recentInvoices, recentPayments, charts } = data;

  return (
    <div className="dashboard-page animate-fade-in">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div>
          <h1>Welcome back, {user?.name}!</h1>
          <p>Here is what's happening with your business financials today.</p>
        </div>
        <div className="quick-action-badge">{user?.role} Portal</div>
      </div>

      {/* Summary Cards */}
      <div className="metrics-grid">
        <div className="card metric-card">
          <div className="metric-icon color-revenue">
            <TrendingUp size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total Revenue</span>
            <h2 className="metric-value">${metrics.totalRevenue.toLocaleString()}</h2>
          </div>
        </div>

        <div className="card metric-card">
          <div className="metric-icon color-invoices">
            <FileText size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total Invoiced</span>
            <h2 className="metric-value">{metrics.totalInvoices}</h2>
          </div>
        </div>

        <div className="card metric-card">
          <div className="metric-icon color-paid">
            <CheckCircle size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Paid Invoices</span>
            <h2 className="metric-value">{metrics.paidInvoices}</h2>
          </div>
        </div>

        <div className="card metric-card">
          <div className="metric-icon color-pending">
            <Clock size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Pending / Partial</span>
            <h2 className="metric-value">{metrics.pendingInvoices}</h2>
          </div>
        </div>

        <div className="card metric-card">
          <div className="metric-icon color-overdue">
            <AlertTriangle size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Overdue Invoices</span>
            <h2 className="metric-value">{metrics.overdueInvoices}</h2>
          </div>
        </div>
      </div>

      {/* Charts Panels */}
      <div className="charts-grid">
        <div className="card chart-card span-2">
          <div className="card-header">
            <h3>Revenue & Expenses Trend</h3>
            <span className="chart-subtitle">Last 6 Months</span>
          </div>
          <RevenueTrendChart data={charts.monthlyRevenue} />
        </div>

        <div className="card chart-card">
          <div className="card-header">
            <h3>Invoice Status Breakdown</h3>
          </div>
          <StatusPieChart data={charts.statusPie} />
        </div>

        <div className="card chart-card span-2">
          <div className="card-header">
            <h3>Customer Growth</h3>
            <span className="chart-subtitle">Total Customers Over Time</span>
          </div>
          <CustomerGrowthChart data={charts.customerGrowth} />
        </div>

        {/* Quick Actions Panel */}
        <div className="card quick-actions-card">
          <div className="card-header">
            <h3>Quick Actions</h3>
          </div>
          <div className="quick-actions-list">
            <button className="quick-btn" onClick={() => navigate('/invoices/new')}>
              <span className="quick-icon-bg primary"><Plus size={18} /></span>
              <div className="quick-btn-text">
                <span className="quick-title">Create Invoice</span>
                <span className="quick-desc">Bill a client for items</span>
              </div>
              <ChevronRight size={16} className="arrow" />
            </button>
            <button className="quick-btn" onClick={() => navigate('/payments')}>
              <span className="quick-icon-bg success"><DollarSign size={18} /></span>
              <div className="quick-btn-text">
                <span className="quick-title">Record Payment</span>
                <span className="quick-desc">Log cash, check, or wire</span>
              </div>
              <ChevronRight size={16} className="arrow" />
            </button>
            {['Admin', 'Accountant'].includes(user?.role) && (
              <button className="quick-btn" onClick={() => navigate('/expenses')}>
                <span className="quick-icon-bg danger"><Receipt size={18} /></span>
                <div className="quick-btn-text">
                  <span className="quick-title">Log Expense</span>
                  <span className="quick-desc">Record vendor invoice/bills</span>
                </div>
                <ChevronRight size={16} className="arrow" />
              </button>
            )}
            <button className="quick-btn" onClick={() => navigate('/reports')}>
              <span className="quick-icon-bg info"><BarChart3 size={18} /></span>
              <div className="quick-btn-text">
                <span className="quick-title">View Reports</span>
                <span className="quick-desc">Taxes, cashflow summaries</span>
              </div>
              <ChevronRight size={16} className="arrow" />
            </button>
          </div>
        </div>
      </div>

      {/* Lists Panels */}
      <div className="dashboard-lists-grid">
        <div className="card list-card">
          <div className="card-header">
            <h3>Recent Invoices</h3>
            <button className="btn btn-secondary btn-sm no-print" onClick={() => navigate('/invoices')}>
              View All
            </button>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Number</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentInvoices.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center">No recent invoices</td>
                  </tr>
                ) : (
                  recentInvoices.map(inv => (
                    <tr key={inv.id} className="clickable-row" onClick={() => navigate(`/invoices/${inv.id}`)}>
                      <td className="bold">{inv.invoiceNumber}</td>
                      <td>{inv.customerName}</td>
                      <td>${inv.grandTotal.toLocaleString()}</td>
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

        <div className="card list-card">
          <div className="card-header">
            <h3>Recent Payments</h3>
            <button className="btn btn-secondary btn-sm no-print" onClick={() => navigate('/payments')}>
              View All
            </button>
          </div>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Method</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center">No recent payments</td>
                  </tr>
                ) : (
                  recentPayments.map(p => (
                    <tr key={p.id}>
                      <td className="bold">{p.invoiceNumber}</td>
                      <td>{p.customerName}</td>
                      <td className="color-success bold">+${p.amount.toLocaleString()}</td>
                      <td>{p.paymentMethod}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <style>{`
        .dashboard-page {
          display: flex;
          flex-direction: column;
          gap: 30px;
        }

        .welcome-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: linear-gradient(135deg, var(--primary) 0%, hsl(var(--primary-hue), 85%, 45%) 100%);
          color: var(--text-on-primary);
          padding: 24px 30px;
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-md);
        }
        .welcome-banner h1 {
          font-size: 1.6rem;
          font-weight: 800;
          letter-spacing: -0.02em;
          margin-bottom: 6px;
        }
        .welcome-banner p {
          color: rgba(255, 255, 255, 0.85);
          font-size: 0.95rem;
        }
        .quick-action-badge {
          background-color: rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(10px);
          padding: 6px 14px;
          border-radius: var(--radius-full);
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        @media (max-width: 767px) {
          .welcome-banner {
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
            padding: 20px;
          }
        }

        /* Metrics grid */
        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 20px;
        }
        @media (max-width: 1200px) {
          .metrics-grid {
            grid-template-columns: repeat(3, 1fr);
          }
        }
        @media (max-width: 767px) {
          .metrics-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (max-width: 479px) {
          .metrics-grid {
            grid-template-columns: 1fr;
          }
        }

        .metric-card {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px;
        }
        .metric-icon {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .metric-icon.color-revenue { background-color: var(--success-light); color: var(--success); }
        .metric-icon.color-invoices { background-color: var(--primary-light); color: var(--primary); }
        .metric-icon.color-paid { background-color: var(--success-light); color: var(--success); }
        .metric-icon.color-pending { background-color: var(--warning-light); color: var(--warning); }
        .metric-icon.color-overdue { background-color: var(--danger-light); color: var(--danger); }
        
        .metric-info {
          display: flex;
          flex-direction: column;
        }
        .metric-label {
          font-size: 0.775rem;
          font-weight: 700;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .metric-value {
          font-size: 1.35rem;
          font-weight: 800;
          color: var(--text-primary);
          margin-top: 2px;
        }

        /* Charts grid */
        .charts-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }
        @media (max-width: 1199px) {
          .charts-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .charts-grid .span-2 {
            grid-column: span 2;
          }
        }
        @media (max-width: 767px) {
          .charts-grid {
            grid-template-columns: 1fr;
          }
          .charts-grid .span-2 {
            grid-column: span 1;
          }
        }

        .chart-card {
          display: flex;
          flex-direction: column;
        }
        .chart-card.span-2 {
          grid-column: span 2;
        }
        @media (max-width: 1199px) {
          .chart-card.span-2 {
            grid-column: span 2;
          }
        }
        @media (max-width: 767px) {
          .chart-card.span-2 {
            grid-column: span 1;
          }
        }
        .chart-subtitle {
          font-size: 0.75rem;
          color: var(--text-muted);
          font-weight: 600;
        }

        /* Quick actions list */
        .quick-actions-card {
          display: flex;
          flex-direction: column;
        }
        .quick-actions-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
          flex-grow: 1;
          justify-content: center;
        }
        .quick-btn {
          display: flex;
          align-items: center;
          width: 100%;
          background-color: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-md);
          padding: 10px 14px;
          cursor: pointer;
          transition: all var(--transition-fast);
          text-align: left;
        }
        .quick-btn:hover {
          background-color: var(--surface-hover);
          transform: translateX(2px);
          border-color: var(--text-muted);
        }
        .quick-icon-bg {
          width: 36px;
          height: 36px;
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 14px;
          flex-shrink: 0;
        }
        .quick-icon-bg.primary { background-color: var(--primary-light); color: var(--primary); }
        .quick-icon-bg.success { background-color: var(--success-light); color: var(--success); }
        .quick-icon-bg.danger { background-color: var(--danger-light); color: var(--danger); }
        .quick-icon-bg.info { background-color: var(--info-light); color: var(--info); }
        
        .quick-btn-text {
          flex-grow: 1;
          display: flex;
          flex-direction: column;
        }
        .quick-title {
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--text-primary);
        }
        .quick-desc {
          font-size: 0.75rem;
          color: var(--text-muted);
        }
        .quick-btn .arrow {
          color: var(--text-muted);
          transition: color var(--transition-fast);
        }
        .quick-btn:hover .arrow {
          color: var(--text-primary);
        }

        /* Lists grid */
        .dashboard-lists-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
        }
        @media (max-width: 991px) {
          .dashboard-lists-grid {
            grid-template-columns: 1fr;
          }
        }
        
        .list-card {
          display: flex;
          flex-direction: column;
        }
        
        .clickable-row {
          cursor: pointer;
        }
        
        .btn-sm {
          padding: 6px 12px;
          font-size: 0.8rem;
        }
        
        .bold {
          font-weight: 700;
        }
        .color-success {
          color: var(--success);
        }
        .text-center {
          text-align: center;
          color: var(--text-muted);
        }
      `}</style>
    </div>
  );
}
