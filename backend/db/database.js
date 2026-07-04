const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_FILE = path.join(__dirname, 'db.json');

class JSONDatabase {
  constructor() {
    this.data = {
      users: [],
      customers: [],
      products: [],
      invoices: [],
      invoiceItems: [],
      payments: [],
      expenses: [],
      notifications: [],
      settings: {},
      auditLogs: []
    };
    this.init();
  }

  init() {
    if (!fs.existsSync(path.dirname(DB_FILE))) {
      fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const fileContent = fs.readFileSync(DB_FILE, 'utf8');
        this.data = JSON.parse(fileContent);
      } catch (err) {
        console.error('Error reading database file, resetting database:', err);
        this.seed();
      }
    } else {
      this.seed();
    }
  }

  seed() {
    // Generate salt and hash default passwords
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync('admin123', salt);
    const accountantPassword = bcrypt.hashSync('accountant123', salt);
    const staffPassword = bcrypt.hashSync('staff123', salt);

    this.data = {
      users: [
        {
          id: 'USR-1001',
          name: 'System Admin',
          email: 'admin@example.com',
          password: hashedPassword,
          role: 'Admin',
          status: 'Active',
          createdAt: new Date().toISOString()
        },
        {
          id: 'USR-1002',
          name: 'Lead Accountant',
          email: 'accountant@example.com',
          password: accountantPassword,
          role: 'Accountant',
          status: 'Active',
          createdAt: new Date().toISOString()
        },
        {
          id: 'USR-1003',
          name: 'Junior Staff',
          email: 'staff@example.com',
          password: staffPassword,
          role: 'Staff',
          status: 'Active',
          createdAt: new Date().toISOString()
        }
      ],
      customers: [
        {
          id: 'CUST-1001',
          name: 'Acme Corporation',
          email: 'billing@acme.com',
          phone: '+1-555-0199',
          company: 'Acme Corp',
          gstVatNumber: 'US8923741A',
          billingAddress: '123 Enterprise Way, Suite 500, New York, NY 10001',
          shippingAddress: '123 Enterprise Way, Suite 500, New York, NY 10001',
          createdAt: new Date().toISOString()
        },
        {
          id: 'CUST-1002',
          name: 'Wayne Enterprises',
          email: 'accounts@waynecorp.com',
          phone: '+1-555-0144',
          company: 'Wayne Enterprises Ltd',
          gstVatNumber: 'US7734129B',
          billingAddress: '1007 Mountain Drive, Gotham City, NJ 07001',
          shippingAddress: '1007 Mountain Drive, Gotham City, NJ 07001',
          createdAt: new Date().toISOString()
        }
      ],
      products: [
        {
          id: 'PROD-1001',
          name: 'Enterprise Cloud Hosting',
          sku: 'HOST-ENT-001',
          unitPrice: 299.99,
          taxRate: 18.0,
          category: 'Software Services',
          stock: 9999,
          description: 'High-availability dedicated cloud instance with SLA backups.',
          createdAt: new Date().toISOString()
        },
        {
          id: 'PROD-1002',
          name: 'Strategic IT Consulting',
          sku: 'CONS-IT-002',
          unitPrice: 150.00,
          taxRate: 10.0,
          category: 'Professional Services',
          stock: 9999,
          description: 'Hourly IT infrastructure audit and strategic consultation.',
          createdAt: new Date().toISOString()
        },
        {
          id: 'PROD-1003',
          name: 'NextGen Firewall License',
          sku: 'SEC-FW-003',
          unitPrice: 599.00,
          taxRate: 18.0,
          category: 'Hardware & License',
          stock: 45,
          description: '1-Year subscription for NextGen Enterprise Firewall security.',
          createdAt: new Date().toISOString()
        }
      ],
      invoices: [],
      invoiceItems: [],
      payments: [],
      expenses: [
        {
          id: 'EXP-1001',
          category: 'Office Supplies',
          amount: 45.50,
          vendor: 'Stationery Depot',
          date: new Date().toISOString().split('T')[0],
          notes: 'Printer ink and copy paper.',
          recordedBy: 'System Admin',
          createdAt: new Date().toISOString()
        },
        {
          id: 'EXP-1002',
          category: 'Software Utilities',
          amount: 120.00,
          vendor: 'Slack Technologies',
          date: new Date().toISOString().split('T')[0],
          notes: 'Monthly communication platform license fee.',
          recordedBy: 'Lead Accountant',
          createdAt: new Date().toISOString()
        }
      ],
      notifications: [
        {
          id: 'NTF-1001',
          type: 'System',
          message: 'Invoice Management System initialized successfully.',
          targetId: '',
          isRead: false,
          createdAt: new Date().toISOString()
        }
      ],
      settings: {
        companyName: 'NovaTech Solutions LLC',
        logo: '',
        address: '500 Technology Drive, Suite 100, San Francisco, CA 94105',
        phone: '+1-415-555-0100',
        email: 'finance@novatech.com',
        gstVatNumber: 'US4498321X',
        invoicePrefix: 'INV',
        currency: 'USD',
        timeZone: 'UTC',
        taxPercentage: 18.0
      },
      auditLogs: [
        {
          id: 'AUD-1001',
          userId: 'USR-1001',
          userName: 'System Admin',
          userRole: 'Admin',
          action: 'System Seeded',
          details: 'Initialized local JSON database with seeds.',
          timestamp: new Date().toISOString()
        }
      ]
    };
    this.save();
  }

  save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('Error writing to database file:', err);
    }
  }

  get(table) {
    return this.data[table] || [];
  }

  getById(table, id) {
    return (this.data[table] || []).find(item => item.id === id);
  }

  insert(table, record) {
    if (!this.data[table]) {
      this.data[table] = [];
    }

    // Generate ID
    const prefixMap = {
      users: 'USR',
      customers: 'CUST',
      products: 'PROD',
      invoices: 'INV',
      invoiceItems: 'ITEM',
      payments: 'PAY',
      expenses: 'EXP',
      notifications: 'NTF',
      auditLogs: 'AUD'
    };

    const prefix = prefixMap[table] || 'ID';
    const existing = this.data[table];
    let nextNum = 1001;
    if (existing.length > 0) {
      // Find the max ID number
      const ids = existing.map(item => {
        const parts = item.id.split('-');
        return parts.length > 1 ? parseInt(parts[1], 10) : 0;
      }).filter(n => !isNaN(n));
      const maxId = Math.max(...ids, 1000);
      nextNum = maxId + 1;
    }

    const newId = `${prefix}-${nextNum}`;
    const newRecord = { id: newId, ...record, createdAt: new Date().toISOString() };
    this.data[table].push(newRecord);
    this.save();
    return newRecord;
  }

  update(table, id, updates) {
    const list = this.data[table] || [];
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return null;

    const updatedRecord = { ...list[index], ...updates, updatedAt: new Date().toISOString() };
    list[index] = updatedRecord;
    this.save();
    return updatedRecord;
  }

  delete(table, id) {
    const list = this.data[table] || [];
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return false;

    list.splice(index, 1);
    this.save();
    return true;
  }

  // Helper to directly overwrite settings
  getSettings() {
    return this.data.settings || {};
  }

  updateSettings(newSettings) {
    this.data.settings = { ...this.data.settings, ...newSettings };
    this.save();
    return this.data.settings;
  }

  // Run transactions / bulk logic safely
  runTransaction(fn) {
    try {
      fn(this.data);
      this.save();
      return true;
    } catch (err) {
      console.error('Transaction failed, reloading db:', err);
      this.init(); // Reload
      throw err;
    }
  }
}

const db = new JSONDatabase();
module.exports = db;
