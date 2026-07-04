# 🚀 NovaInvoice – Enterprise Invoice Management System

A modern, responsive, full-stack **Invoice Management System** built using **React, Node.js, Express.js, and a JSON-based database**. The application helps businesses efficiently manage customers, products, invoices, payments, expenses, and reports through a secure role-based platform.

---

## 📌 Overview

The Invoice Management System simplifies day-to-day business operations by providing an intuitive dashboard, secure authentication, invoice generation, payment tracking, reporting, and analytics in one centralized application.

It features role-based access control, professional invoice management, interactive dashboards, and a responsive user interface suitable for small and medium-sized businesses.

---

# ✨ Features

### 🔐 Authentication & Security

- JWT Authentication
- Secure password hashing using **bcryptjs**
- Role-Based Access Control (RBAC)
- Admin, Accountant, and Staff roles
- Protected API routes
- Audit logging

---

### 📊 Dashboard

- Revenue overview
- Invoice statistics
- Payment summary
- Pending and overdue invoice tracking
- Interactive charts
- Recent activity panel

---

### 👥 Customer Management

- Add, edit, and delete customers
- Customer profiles
- Billing and shipping information
- Customer invoice history
- GST/VAT support

---

### 📦 Product Management

- Product inventory
- SKU management
- Product categories
- Pricing management
- Tax configuration
- Low stock alerts

---

### 🧾 Invoice Management

- Create professional invoices
- Automatic tax calculation
- Discount calculation
- Draft invoices
- Paid/Pending status
- Invoice duplication
- Printable invoice format

---

### 💳 Payments

- Record payments
- Partial payments
- Multiple payment methods
- Outstanding balance tracking

---

### 💰 Expense Management

- Office expenses
- Utilities
- Software expenses
- Rent management
- Custom expense categories

---

### 📈 Reports

- Revenue reports
- Expense reports
- Outstanding payments
- Tax reports
- CSV export
- Excel export
- PDF export

---

# 🛠️ Tech Stack

## Frontend

- React 18
- Vite
- React Router DOM
- JavaScript
- Vanilla CSS
- Lucide Icons

## Backend

- Node.js
- Express.js
- JSON Database
- Morgan Logger

## Authentication

- JWT
- bcryptjs

## Development Tools

- Git
- GitHub
- VS Code
- npm

---

# 📂 Project Structure

```text
invoice-management-system/
│
├── backend/
│   ├── db/
│   │   ├── database.js
│   │   └── db.json
│   │
│   ├── middleware/
│   │   ├── auth.js
│   │   └── logger.js
│   │
│   ├── routes/
│   │   ├── auth.js
│   │   ├── customers.js
│   │   ├── expenses.js
│   │   ├── invoices.js
│   │   ├── notifications.js
│   │   ├── payments.js
│   │   ├── products.js
│   │   ├── reports.js
│   │   ├── settings.js
│   │   └── users.js
│   │
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   └── index.html
│
├── package.json
├── package-lock.json
└── README.md
```

---

# ⚙️ Installation

## Clone the repository

```bash
git clone https://github.com/sethvikabonthu/invoice-management-system.git
```

## Navigate to the project

```bash
cd invoice-management-system
```

## Install dependencies

```bash
npm install
```

## Start the backend

```bash
cd backend
npm install
npm start
```

## Start the frontend

```bash
cd frontend
npm install
npm run dev
```

The application runs at:

**Frontend**

```
http://localhost:5173
```

**Backend**

```
http://localhost:5000
```

---

# 👥 User Roles

## 👑 Admin

- Manage users
- Manage customers
- Manage products
- View reports
- Manage system settings
- View audit logs

## 💼 Accountant

- Manage payments
- Manage expenses
- Generate reports
- Export business data

## 👨‍💻 Staff

- Manage customers
- Create invoices
- Manage products

---

# 📊 Dashboard Analytics

The dashboard provides:

- Revenue overview
- Monthly sales
- Customer growth
- Expense analysis
- Invoice status distribution
- Payment tracking

---

# 🎯 Future Enhancements

- Email invoice delivery
- Cloud database integration (MongoDB/MySQL)
- Online payment gateway
- QR code payments
- SMS notifications
- Multi-language support
- Multi-company support
- Docker deployment
- Cloud deployment

---

# 🤝 Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch.

```bash
git checkout -b feature-name
```

3. Commit your changes.

```bash
git commit -m "Added new feature"
```

4. Push your branch.

```bash
git push origin feature-name
```

5. Open a Pull Request.

---

# 📄 License

This project is licensed under the **MIT License**.

See the **LICENSE** file for more information.

---

## ⭐ Support

If you found this project helpful, please consider giving it a **⭐ Star** on GitHub.

---

**Built with ❤️ using React, Node.js, Express.js, and JavaScript**
