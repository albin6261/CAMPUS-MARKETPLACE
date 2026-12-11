import { useEffect, useState } from 'react';
import { Check, Inbox, Package, Pencil, PlusCircle, Trash2, X } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import api, { resolveAssetUrl } from '../api/axios';

const CATEGORIES = ['Books', 'Electronics', 'Stationery', 'Clothing', 'Accessories'];
const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];
const AVAILABILITIES = ['AVAILABLE', 'RESERVED', 'SOLD'];

export default function SellerDashboard() {
  const [tab, setTab] = useState('listings');
  const [products, setProducts] = useState([]);
  const [requests, setRequests] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    category: 'Books',
    price: '',
    productCondition: 'Like New',
    availability: 'AVAILABLE',
    description: '',
    image: null,
  });

  async function loadSellerData() {
    try {
      const [prodRes, reqRes] = await Promise.all([
        api.get('/seller/products'),
        api.get('/seller/requests'),
      ]);
      setProducts(prodRes.data.products || []);
      setRequests(reqRes.data.requests || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load seller dashboard.');
    }
  }

  useEffect(() => {
    loadSellerData();
  }, []);

  function resetForm() {
    setEditingId(null);
    setForm({
      title: '',
      category: 'Books',
      price: '',
      productCondition: 'Like New',
      availability: 'AVAILABLE',
      description: '',
      image: null,
    });
  }

  function startEdit(p) {
    setEditingId(p.id);
    setForm({
      title: p.title,
      category: p.category,
      price: String(p.price),
      productCondition: p.product_condition,
      availability: p.availability,
      description: p.description || '',
      image: null,
    });
    setTab('add');
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    setFeedback('');
    setError('');

    const payload = new FormData();
    payload.append('title', form.title);
    payload.append('category', form.category);
    payload.append('price', form.price);
    payload.append('productCondition', form.productCondition);
    payload.append('availability', form.availability);
    payload.append('description', form.description);
    if (form.image) {
      payload.append('image', form.image);
    }

    try {
      if (editingId) {
        const res = await api.put(`/seller/products/${editingId}`, payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setFeedback(res.data.message);
      } else {
        const res = await api.post('/seller/products', payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setFeedback(res.data.message);
      }
      resetForm();
      setTab('listings');
      await loadSellerData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product.');
    }
  }

  async function handleAvailabilityChange(product, nextAvailability) {
    setFeedback('');
    setError('');
    try {
      await api.put(`/seller/products/${product.id}`, {
        title: product.title,
        category: product.category,
        price: product.price,
        productCondition: product.product_condition,
        description: product.description,
        availability: nextAvailability,
      });
      setFeedback(`Updated "${product.title}" availability to ${nextAvailability}.`);
      await loadSellerData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update availability.');
    }
  }

  async function handleDelete(productId) {
    setFeedback('');
    setError('');
    try {
      const res = await api.delete(`/seller/products/${productId}`);
      setFeedback(res.data.message);
      await loadSellerData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete product.');
    }
  }

  async function handleRespond(requestId, status) {
    setFeedback('');
    setError('');
    const reply =
      status === 'ACCEPTED'
        ? 'Accepted! Let us meet near the campus student center.'
        : 'Sorry, this offer cannot be accepted right now.';
    try {
      const res = await api.patch(`/seller/requests/${requestId}`, {
        status,
        sellerReply: reply,
      });
      setFeedback(res.data.message);
      await loadSellerData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not respond to purchase request.');
    }
  }

  return (
    <DashboardLayout
      title="Seller Management Dashboard"
      subtitle="Student Seller Portal"
    >
      {error && <div className="alert-box error">{error}</div>}
      {feedback && <div className="alert-box success">{feedback}</div>}

      <div className="dash-tabs">
        <button
          type="button"
          className={`dash-tab-btn ${tab === 'listings' ? 'active' : ''}`}
          onClick={() => setTab('listings')}
        >
          <Package size={16} />
          My Listings ({products.length})
        </button>
        <button
          type="button"
          className={`dash-tab-btn ${tab === 'add' ? 'active' : ''}`}
          onClick={() => setTab('add')}
        >
          <PlusCircle size={16} />
          {editingId ? 'Edit Product' : 'Add Product'}
        </button>
        <button
          type="button"
          className={`dash-tab-btn ${tab === 'requests' ? 'active' : ''}`}
          onClick={() => setTab('requests')}
        >
          <Inbox size={16} />
          Purchase Requests ({requests.length})
        </button>
      </div>

      {tab === 'listings' && (
        <div className="products-grid">
          {products.map((p) => (
            <div key={p.id} className="product-card">
              <div className="product-thumb">
                {p.image_url ? <img src={resolveAssetUrl(p.image_url)} alt={p.title} /> : <Package size={44} />}
                <span className="product-badge">{p.category}</span>
              </div>
              <div className="product-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="product-price">₹{Number(p.price).toFixed(2)}</span>
                  <select
                    value={p.availability}
                    onChange={(e) => handleAvailabilityChange(p, e.target.value)}
                    style={{
                      borderRadius: '8px',
                      padding: '4px 8px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      border: '1px solid #cbd5e1',
                    }}
                  >
                    {AVAILABILITIES.map((av) => (
                      <option key={av} value={av}>{av}</option>
                    ))}
                  </select>
                </div>
                <div className="product-title">{p.title}</div>
                <p className="product-meta">Condition: {p.product_condition}</p>
                <p className="product-meta">{p.description}</p>
                <div className="product-actions">
                  <button type="button" className="btn-sm navy" onClick={() => startEdit(p)}>
                    <Pencil size={14} /> Edit
                  </button>
                  <button type="button" className="btn-sm danger" onClick={() => handleDelete(p.id)}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'add' && (
        <div className="panel-card">
          <h2>{editingId ? 'Edit Product Listing' : 'Add New Product Listing'}</h2>
          <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="dash-form-grid">
              <input
                className="dash-input"
                placeholder="Product Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
              <select
                className="dash-input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input
                className="dash-input"
                type="number"
                step="0.01"
                placeholder="Price (₹)"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
              />
              <select
                className="dash-input"
                value={form.productCondition}
                onChange={(e) => setForm({ ...form, productCondition: e.target.value })}
              >
                {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <textarea
              className="dash-textarea"
              placeholder="Describe the item condition, usage, and campus pickup spot..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px' }}>
                Upload Product Image (optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setForm({ ...form, image: e.target.files?.[0] || null })}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="submit-btn" style={{ padding: '0 22px' }}>
                {editingId ? 'Save Changes' : 'Publish Listing'}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="btn-sm"
                  style={{ height: '48px' }}
                  onClick={() => {
                    resetForm();
                    setTab('listings');
                  }}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {tab === 'requests' && (
        <div className="panel-card">
          <h2>Incoming Buyer Purchase Requests</h2>
          {requests.length === 0 ? (
            <p style={{ color: '#64748b' }}>No purchase requests received yet.</p>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Buyer</th>
                    <th>Offer</th>
                    <th>Message</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.product_title}</strong></td>
                      <td>{r.buyer_name} ({r.buyer_reg_no})</td>
                      <td>₹{Number(r.offer_price).toFixed(2)}</td>
                      <td>{r.message}</td>
                      <td>
                        <span className={`status-badge status-${r.status}`}>{r.status}</span>
                      </td>
                      <td style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="btn-sm primary"
                          onClick={() => handleRespond(r.id, 'ACCEPTED')}
                        >
                          <Check size={14} /> Accept
                        </button>
                        <button
                          type="button"
                          className="btn-sm danger"
                          onClick={() => handleRespond(r.id, 'DECLINED')}
                        >
                          <X size={14} /> Decline
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
