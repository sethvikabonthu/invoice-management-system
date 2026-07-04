const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/logger');

// Apply auth middleware to all product routes
router.use(authenticateToken);

// GET /api/products (List, search, filter)
router.get('/', (req, res) => {
  let list = db.get('products');
  const { search, category } = req.query;

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(p => 
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.sku && p.sku.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q))
    );
  }

  if (category) {
    list = list.filter(p => p.category === category);
  }

  res.json(list);
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  const prod = db.getById('products', req.params.id);
  if (!prod) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  res.json(prod);
});

// POST /api/products
router.post('/', (req, res) => {
  const { name, sku, unitPrice, taxRate, category, stock, description } = req.body;

  if (!name || !sku || unitPrice === undefined) {
    return res.status(400).json({ error: 'Product name, SKU, and unit price are required.' });
  }

  // Check duplicate SKU
  const skuExists = db.get('products').some(p => p.sku.toLowerCase() === sku.toLowerCase());
  if (skuExists) {
    return res.status(409).json({ error: 'A product with this SKU already exists.' });
  }

  const prodData = {
    name,
    sku: sku.toUpperCase(),
    unitPrice: parseFloat(unitPrice),
    taxRate: taxRate !== undefined ? parseFloat(taxRate) : 0,
    category: category || 'General',
    stock: stock !== undefined ? parseInt(stock, 10) : 0,
    description: description || ''
  };

  const newProd = db.insert('products', prodData);

  logAuditAction(req.user.id, 'Product Created', `Created product ${newProd.name} (SKU: ${newProd.sku})`);

  res.status(201).json(newProd);
});

// PUT /api/products/:id
router.put('/:id', (req, res) => {
  const prod = db.getById('products', req.params.id);
  if (!prod) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const { name, sku, unitPrice, taxRate, category, stock, description } = req.body;

  if (sku && sku.toUpperCase() !== prod.sku) {
    // Check duplicate SKU
    const skuExists = db.get('products').some(p => p.sku === sku.toUpperCase() && p.id !== prod.id);
    if (skuExists) {
      return res.status(409).json({ error: 'A product with this SKU already exists.' });
    }
  }

  const updates = {
    name: name !== undefined ? name : prod.name,
    sku: sku !== undefined ? sku.toUpperCase() : prod.sku,
    unitPrice: unitPrice !== undefined ? parseFloat(unitPrice) : prod.unitPrice,
    taxRate: taxRate !== undefined ? parseFloat(taxRate) : prod.taxRate,
    category: category !== undefined ? category : prod.category,
    stock: stock !== undefined ? parseInt(stock, 10) : prod.stock,
    description: description !== undefined ? description : prod.description
  };

  const updatedProd = db.update('products', req.params.id, updates);

  logAuditAction(req.user.id, 'Product Updated', `Updated product details for SKU: ${updatedProd.sku}`);

  res.json(updatedProd);
});

// DELETE /api/products/:id
router.delete('/:id', (req, res) => {
  const prod = db.getById('products', req.params.id);
  if (!prod) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  // Check if it exists in any invoice item
  const hasInvoiceItem = db.get('invoiceItems').some(item => item.productId === req.params.id);
  if (hasInvoiceItem) {
    return res.status(400).json({ error: 'Cannot delete product that has active invoice line items. Consider renaming or editing instead.' });
  }

  db.delete('products', req.params.id);

  logAuditAction(req.user.id, 'Product Deleted', `Deleted product ${prod.name} (SKU: ${prod.sku})`);

  res.json({ message: 'Product deleted successfully.' });
});

module.exports = router;
