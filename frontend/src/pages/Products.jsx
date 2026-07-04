import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { Plus, Edit2, Trash2, Search, Tag, Package } from 'lucide-react';

export default function Products() {
  const { api } = useAuth();
  const { showNotification } = useNotification();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [formMode, setFormMode] = useState('create'); // 'create' | 'edit'
  const [editingId, setEditingId] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    unitPrice: '',
    taxRate: '18',
    category: '',
    stock: '',
    description: ''
  });

  // Extract unique categories for filtering
  const categories = [...new Set(products.map(p => p.category))].filter(Boolean);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      let query = `?search=${search}`;
      if (categoryFilter) query += `&category=${categoryFilter}`;
      
      const data = await api.get(`/products${query}`);
      setProducts(data);
    } catch (err) {
      console.error(err);
      showNotification('Failed to load products.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [api, search, categoryFilter]);

  const openCreateForm = () => {
    setFormMode('create');
    setFormData({
      name: '',
      sku: '',
      unitPrice: '',
      taxRate: '18',
      category: 'General',
      stock: '10',
      description: ''
    });
    setIsFormOpen(true);
  };

  const openEditForm = (prod) => {
    setFormMode('edit');
    setEditingId(prod.id);
    setFormData({
      name: prod.name,
      sku: prod.sku,
      unitPrice: String(prod.unitPrice),
      taxRate: String(prod.taxRate),
      category: prod.category || 'General',
      stock: String(prod.stock),
      description: prod.description || ''
    });
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (formMode === 'create') {
        const newProd = await api.post('/products', formData);
        showNotification('Product added successfully.', 'success');
        setProducts(prev => [...prev, newProd]);
      } else {
        const updated = await api.put(`/products/${editingId}`, formData);
        showNotification('Product updated successfully.', 'success');
        setProducts(prev => prev.map(p => p.id === editingId ? updated : p));
      }
      setIsFormOpen(false);
    } catch (err) {
      showNotification(err.message || 'Error saving product.', 'error');
    }
  };

  const confirmDelete = (id) => {
    setDeleteTargetId(id);
    setIsDeleteOpen(true);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/products/${deleteTargetId}`);
      showNotification('Product deleted successfully.', 'success');
      setProducts(prev => prev.filter(p => p.id !== deleteTargetId));
    } catch (err) {
      showNotification(err.message || 'Failed to delete product.', 'error');
    }
  };

  return (
    <div className="products-page animate-fade-in">
      <div className="page-header">
        <div>
          <h1>Products & Services</h1>
          <p>Maintain your catalog of items, pricing models, stock counts, and default VAT/GST taxes.</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateForm}>
          <Plus size={18} />
          <span>Add Product</span>
        </button>
      </div>

      <div className="table-actions no-print">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search products by SKU, name, description..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        
        <select
          className="form-input filter-select"
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      <div className="table-container animate-slide-up">
        <table className="data-table">
          <thead>
            <tr>
              <th>Item Code / SKU</th>
              <th>Name</th>
              <th>Category</th>
              <th>Unit Price</th>
              <th>Tax Rate</th>
              <th>Stock</th>
              <th className="no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="text-center">Loading product records...</td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center">No products found</td>
              </tr>
            ) : (
              products.map(prod => (
                <tr key={prod.id}>
                  <td className="bold sku-cell">{prod.sku}</td>
                  <td>
                    <div className="product-name-cell">
                      <span className="bold">{prod.name}</span>
                      {prod.description && <span className="desc">{prod.description}</span>}
                    </div>
                  </td>
                  <td>
                    <span className="badge category-badge">
                      <Tag size={10} />
                      {prod.category || 'General'}
                    </span>
                  </td>
                  <td className="bold">${prod.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td>{prod.taxRate}%</td>
                  <td>
                    <div className="stock-level-cell">
                      <Package size={14} className="text-muted" />
                      <span className={prod.stock < 10 ? 'low-stock' : ''}>
                        {prod.stock.toLocaleString()}
                      </span>
                    </div>
                  </td>
                  <td className="no-print actions-cell">
                    <button className="btn-table-action btn-edit" onClick={() => openEditForm(prod)} title="Edit Product">
                      <Edit2 size={15} />
                    </button>
                    <button className="btn-table-action btn-delete" onClick={() => confirmDelete(prod.id)} title="Delete Product">
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* CREATE/EDIT FORM MODAL */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={formMode === 'create' ? 'Add New Product' : 'Edit Product'}
      >
        <form onSubmit={handleFormSubmit} className="modal-form">
          <div className="form-row-grid">
            <div className="form-group">
              <label className="form-label">Product Name *</label>
              <input
                type="text"
                className="form-input"
                required
                placeholder="e.g. NextGen Firewall License"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">SKU / Item Code *</label>
              <input
                type="text"
                className="form-input"
                required
                placeholder="e.g. SEC-FW-003"
                value={formData.sku}
                onChange={e => setFormData({ ...formData, sku: e.target.value })}
                disabled={formMode === 'edit'}
              />
            </div>
          </div>

          <div className="form-row-grid">
            <div className="form-group">
              <label className="form-label">Unit Price ($) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="form-input"
                required
                placeholder="0.00"
                value={formData.unitPrice}
                onChange={e => setFormData({ ...formData, unitPrice: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">VAT/GST Tax Rate (%)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                className="form-input"
                value={formData.taxRate}
                onChange={e => setFormData({ ...formData, taxRate: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-grid">
            <div className="form-group">
              <label className="form-label">Category</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Hardware"
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Stock Level (Optional)</label>
              <input
                type="number"
                min="0"
                className="form-input"
                placeholder="0"
                value={formData.stock}
                onChange={e => setFormData({ ...formData, stock: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-input text-area"
              rows="3"
              placeholder="Detailed description of the product or service details..."
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
            ></textarea>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setIsFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {formMode === 'create' ? 'Add Product' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Product Item"
        message="Are you sure you want to delete this product? This will fail if the item has been billed on any active invoices."
      />

      <style>{`
        .filter-select {
          max-width: 200px;
          cursor: pointer;
        }

        .sku-cell {
          font-family: monospace;
          letter-spacing: 0.02em;
          color: var(--text-secondary);
        }

        .product-name-cell {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .product-name-cell .desc {
          font-size: 0.8rem;
          color: var(--text-muted);
          max-width: 320px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .category-badge {
          background-color: var(--background);
          color: var(--text-secondary);
          border: 1px solid var(--border);
          padding: 4px 8px;
          font-size: 0.775rem;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .stock-level-cell {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
        }
        
        .low-stock {
          color: var(--danger);
          font-weight: 700;
        }
      `}</style>
    </div>
  );
}
