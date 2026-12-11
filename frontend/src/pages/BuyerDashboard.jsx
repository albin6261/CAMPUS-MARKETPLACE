import { useCallback, useEffect, useState } from 'react';
import { Heart, Mail, Package, Search, Send, ShoppingBag, X } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import api, { resolveAssetUrl } from '../api/axios';

const CATEGORIES = ['All', 'Books', 'Electronics', 'Stationery', 'Clothing', 'Accessories'];

export default function BuyerDashboard() {
  const [tab, setTab] = useState('browse');
  const [products, setProducts] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [requestMsg, setRequestMsg] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const loadProducts = useCallback(async () => {
    try {
      const res = await api.get('/buyer/products', {
        params: { search, category },
      });
      setProducts(res.data.products || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load products.');
    }
  }, [search, category]);

  async function loadWishlistAndRequests() {
    try {
      const [wishRes, reqRes] = await Promise.all([
        api.get('/buyer/wishlist'),
        api.get('/buyer/requests'),
      ]);
      setWishlist(wishRes.data.wishlist || []);
      setRequests(reqRes.data.requests || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load buyer activity.');
    }
  }

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    loadWishlistAndRequests();
  }, []);

  async function handleToggleWishlist(productId) {
    setFeedback('');
    setError('');
    try {
      const res = await api.post(`/buyer/wishlist/${productId}`);
      setFeedback(res.data.message);
      await Promise.all([loadProducts(), loadWishlistAndRequests()]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update wishlist.');
    }
  }

  async function handleSendRequest(e) {
    e.preventDefault();
    if (!selectedProduct) return;
    setFeedback('');
    setError('');
    try {
      const res = await api.post('/buyer/requests', {
        productId: selectedProduct.id,
        offerPrice,
        message: requestMsg,
      });
      setFeedback(res.data.message);
      setSelectedProduct(null);
      setOfferPrice('');
      setRequestMsg('');
      await loadWishlistAndRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send purchase request.');
    }
  }

  return (
    <DashboardLayout
      title="Buyer Marketplace Dashboard"
      subtitle="Student Buyer Portal"
    >
      {error && <div className="alert-box error">{error}</div>}
      {feedback && <div className="alert-box success">{feedback}</div>}

      <div className="dash-tabs">
        <button
          type="button"
          className={`dash-tab-btn ${tab === 'browse' ? 'active' : ''}`}
          onClick={() => setTab('browse')}
        >
          <ShoppingBag size={16} />
          Browse Products ({products.length})
        </button>
        <button
          type="button"
          className={`dash-tab-btn ${tab === 'wishlist' ? 'active' : ''}`}
          onClick={() => setTab('wishlist')}
        >
          <Heart size={16} />
          My Wishlist ({wishlist.length})
        </button>
        <button
          type="button"
          className={`dash-tab-btn ${tab === 'requests' ? 'active' : ''}`}
          onClick={() => setTab('requests')}
        >
          <Send size={16} />
          Sent Requests ({requests.length})
        </button>
      </div>

      {tab === 'browse' && (
        <>
          <div className="panel-card">
            <div className="filter-bar">
              <Search size={18} color="#64748b" />
              <input
                type="text"
                placeholder="Search books, electronics, stationery, clothing..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="products-grid">
            {products.map((p) => (
              <div key={p.id} className="product-card">
                <div className="product-thumb">
                  {p.image_url ? (
                    <img src={resolveAssetUrl(p.image_url)} alt={p.title} />
                  ) : (
                    <Package size={44} />
                  )}
                  <span className="product-badge">{p.category}</span>
                </div>
                <div className="product-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span className="product-price">₹{Number(p.price).toFixed(2)}</span>
                    <span className={`status-badge status-${p.availability}`}>{p.availability}</span>
                  </div>
                  <div className="product-title">{p.title}</div>
                  <p className="product-meta">
                    Condition: {p.product_condition} • Seller: {p.seller_name}
                  </p>
                  <p className="product-meta" style={{ color: '#334155' }}>
                    {p.description}
                  </p>

                  <div className="product-actions">
                    <button
                      type="button"
                      className={`btn-sm ${p.is_wishlisted ? 'wish-active' : ''}`}
                      onClick={() => handleToggleWishlist(p.id)}
                      title="Toggle Wishlist"
                    >
                      <Heart size={15} fill={p.is_wishlisted ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      className="btn-sm primary"
                      disabled={p.availability === 'SOLD'}
                      onClick={() => {
                        setSelectedProduct(p);
                        setOfferPrice(String(p.price));
                        setRequestMsg(`Hi ${p.seller_name}, I'm interested in buying "${p.title}".`);
                      }}
                    >
                      <Mail size={15} />
                      {p.availability === 'SOLD' ? 'Sold Out' : 'Request / Contact'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'wishlist' && (
        <div className="panel-card">
          <h2>Saved Wishlist Items</h2>
          {wishlist.length === 0 ? (
            <p style={{ color: '#64748b' }}>Your wishlist is empty. Save products while browsing!</p>
          ) : (
            <div className="products-grid">
              {wishlist.map((item) => (
                <div key={item.id} className="product-card">
                  <div className="product-body">
                    <div className="product-title">{item.title}</div>
                    <div className="product-price">₹{Number(item.price).toFixed(2)}</div>
                    <p className="product-meta">
                      {item.category} • Seller: {item.seller_name} ({item.seller_phone})
                    </p>
                    <div className="product-actions">
                      <button
                        type="button"
                        className="btn-sm danger"
                        onClick={() => handleToggleWishlist(item.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'requests' && (
        <div className="panel-card">
          <h2>Your Purchase Requests</h2>
          {requests.length === 0 ? (
            <p style={{ color: '#64748b' }}>You have not sent any purchase requests yet.</p>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Seller</th>
                    <th>Offer</th>
                    <th>Your Message</th>
                    <th>Status</th>
                    <th>Seller Reply</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.product_title}</strong></td>
                      <td>{r.seller_name} ({r.seller_email})</td>
                      <td>₹{Number(r.offer_price).toFixed(2)}</td>
                      <td>{r.message}</td>
                      <td>
                        <span className={`status-badge status-${r.status}`}>{r.status}</span>
                      </td>
                      <td>{r.seller_reply || 'Awaiting seller response'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selectedProduct && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h2>Contact Seller &amp; Request Purchase</h2>
              <button
                type="button"
                className="modal-close"
                onClick={() => setSelectedProduct(null)}
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '0.86rem', color: '#475569', marginBottom: '12px' }}>
              Listing: <strong>{selectedProduct.title}</strong> by {selectedProduct.seller_name} (
              {selectedProduct.seller_email})
            </p>
            <form onSubmit={handleSendRequest} className="auth-form">
              <div className="form-group">
                <label className="form-label" htmlFor="offer-price">Offer Price (₹)</label>
                <input
                  id="offer-price"
                  type="number"
                  step="0.01"
                  className="dash-input"
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="req-message">Message to Seller</label>
                <textarea
                  id="req-message"
                  className="dash-textarea"
                  value={requestMsg}
                  onChange={(e) => setRequestMsg(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="submit-btn">
                Send Purchase Request
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
