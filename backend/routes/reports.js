const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

// Apply auth middleware
router.use(authenticateToken);

// Helper: Scan and update overdue invoices dynamically
function checkAndUpdateOverdueInvoices() {
  const today = new Date().toISOString().split('T')[0];
  const invoices = db.get('invoices');
  
  let updated = false;

  invoices.forEach(inv => {
    if (
      inv.status !== 'Paid' && 
      inv.status !== 'Cancelled' && 
      inv.status !== 'Overdue' && 
      inv.dueDate < today
    ) {
      db.update('invoices', inv.id, { status: 'Overdue' });
      
      // Send notification
      db.insert('notifications', {
        type: 'Overdue Reminder',
        message: `Invoice ${inv.invoiceNumber} is overdue. Balance: $${inv.balanceDue}.`,
        targetId: inv.id,
        isRead: false
      });

      updated = true;
    }
  });

  return updated;
}

// GET /api/reports/dashboard (Dashboard data aggregator)
router.get('/dashboard', (req, res) => {
  // Update overdue status first
  checkAndUpdateOverdueInvoices();

  const invoices = db.get('invoices');
  const payments = db.get('payments');
  const customers = db.get('customers');
  const expenses = db.get('expenses');

  // Summary Metrics
  const totalInvoices = invoices.length;
  const paidInvoices = invoices.filter(i => i.status === 'Paid').length;
  const pendingInvoices = invoices.filter(i => i.status === 'Sent' || i.status === 'Partial').length;
  const overdueInvoices = invoices.filter(i => i.status === 'Overdue').length;

  // Calculate Total Revenue (Sum of all completed payments)
  const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);

  // Recent 5 Invoices
  const recentInvoices = [...invoices]
    .map(inv => {
      const cust = db.getById('customers', inv.customerId);
      return { ...inv, customerName: cust ? cust.name : 'Unknown Customer' };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  // Recent 5 Payments
  const recentPayments = [...payments]
    .map(p => {
      const inv = db.getById('invoices', p.invoiceId);
      const cust = inv ? db.getById('customers', inv.customerId) : null;
      return {
        ...p,
        invoiceNumber: inv ? inv.invoiceNumber : 'N/A',
        customerName: cust ? cust.name : 'Unknown'
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  // Chart 1: Revenue Trend (Sum of payments grouped by Month Year for the last 6 months)
  // Get last 6 months labels
  const monthlyRevenueData = [];
  const monthLabels = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const label = d.toLocaleString('default', { month: 'short', year: '2-digit' });
    const yearMonthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    
    monthLabels.push(label);

    // Sum payments in this month
    const monthPayments = payments.filter(p => p.paymentDate.startsWith(yearMonthKey));
    const revenueSum = monthPayments.reduce((sum, p) => sum + p.amount, 0);

    // Sum expenses in this month
    const monthExpenses = expenses.filter(e => e.date.startsWith(yearMonthKey));
    const expenseSum = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

    monthlyRevenueData.push({
      month: label,
      revenue: parseFloat(revenueSum.toFixed(2)),
      expense: parseFloat(expenseSum.toFixed(2))
    });
  }

  // Chart 2: Invoice Status Pie Chart
  const statusPieData = {
    labels: ['Paid', 'Pending/Partial', 'Overdue', 'Draft/Cancelled'],
    data: [
      invoices.filter(i => i.status === 'Paid').length,
      invoices.filter(i => i.status === 'Sent' || i.status === 'Partial').length,
      invoices.filter(i => i.status === 'Overdue').length,
      invoices.filter(i => i.status === 'Draft' || i.status === 'Cancelled').length
    ]
  };

  // Chart 3: Customer growth trend
  // Count how many customers existed at the end of each month
  const customerGrowthData = [];
  monthLabels.forEach((label, index) => {
    // Determine the cutoff date for this month
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - index));
    // Set to end of month
    const cutoff = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString();
    
    const count = customers.filter(c => c.createdAt <= cutoff).length;
    customerGrowthData.push(count);
  });

  res.json({
    metrics: {
      totalInvoices,
      paidInvoices,
      pendingInvoices,
      overdueInvoices,
      totalRevenue: parseFloat(totalRevenue.toFixed(2))
    },
    recentInvoices,
    recentPayments,
    charts: {
      monthlyRevenue: monthlyRevenueData,
      statusPie: statusPieData,
      customerGrowth: {
        labels: monthLabels,
        data: customerGrowthData
      }
    }
  });
});

// GET /api/reports/revenue (Full Revenue Log)
router.get('/revenue', (req, res) => {
  const payments = db.get('payments');
  const details = payments.map(p => {
    const inv = db.getById('invoices', p.invoiceId);
    const cust = inv ? db.getById('customers', inv.customerId) : null;
    return {
      id: p.id,
      date: p.paymentDate,
      invoiceNumber: inv ? inv.invoiceNumber : 'N/A',
      customerName: cust ? cust.name : 'Unknown',
      method: p.paymentMethod,
      transactionId: p.transactionId,
      amount: p.amount
    };
  });
  res.json(details);
});

// GET /api/reports/taxes (Tax Report aggregated by invoice)
router.get('/taxes', (req, res) => {
  const invoices = db.get('invoices').filter(i => i.status !== 'Draft' && i.status !== 'Cancelled');
  const report = invoices.map(i => {
    const cust = db.getById('customers', i.customerId);
    return {
      invoiceId: i.id,
      invoiceNumber: i.invoiceNumber,
      date: i.invoiceDate,
      customerName: cust ? cust.name : 'Unknown',
      subtotal: i.subtotal,
      taxAmount: i.taxAmount,
      grandTotal: i.grandTotal
    };
  });
  res.json(report);
});

// GET /api/reports/expenses (Expense report logs)
router.get('/expenses', (req, res) => {
  const list = db.get('expenses');
  res.json(list);
});

// GET /api/reports/export (Mock export endpoint)
router.get('/export', (req, res) => {
  const { format, type } = req.query; // format = csv|excel|pdf, type = revenue|taxes|expenses|outstanding

  if (!format || !type) {
    return res.status(400).json({ error: 'Format and type query params are required.' });
  }

  // Set appropriate headers to mock download
  let contentType = 'text/csv';
  let filename = `${type}_report.${format}`;

  if (format === 'excel') {
    contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  } else if (format === 'pdf') {
    contentType = 'application/pdf';
  }

  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  // Send mock contents
  if (format === 'csv') {
    let csvData = '';
    if (type === 'revenue') {
      csvData = 'Payment ID,Date,Invoice Number,Customer,Method,Amount\n';
      db.get('payments').forEach(p => {
        const inv = db.getById('invoices', p.invoiceId);
        const cust = inv ? db.getById('customers', inv.customerId) : null;
        csvData += `${p.id},${p.paymentDate},${inv ? inv.invoiceNumber : 'N/A'},"${cust ? cust.name : 'Unknown'}",${p.paymentMethod},${p.amount}\n`;
      });
    } else if (type === 'expenses') {
      csvData = 'Expense ID,Category,Amount,Vendor,Date,Notes\n';
      db.get('expenses').forEach(e => {
        csvData += `${e.id},${e.category},${e.amount},"${e.vendor}",${e.date},"${e.notes}"\n`;
      });
    } else {
      csvData = 'ID,Date,Detail,Amount\n';
    }
    return res.send(csvData);
  }

  // For other formats, send dummy binary buffers
  res.send(Buffer.from('MOCK BINARY FILE CONTENT FOR ' + format.toUpperCase()));
});

module.exports = router;
