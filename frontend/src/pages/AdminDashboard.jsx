import { useEffect, useState } from 'react';
import { Package, ShieldPlus, Trash2, UserCheck, UserX, Users } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import api from '../api/axios';

export default function AdminDashboard() {
  const [tab, setTab] = useState('users');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [newAdmin, setNewAdmin] = useState({
    fullName: '',
    username: '',
    email: '',
    phone: '',
    password: '',
  });

  async function loadOverview() {
    try {
      setLoading(true);
      const res = await api.get('/admin/overview');
      setStats(res.data.stats);
      setUsers(res.data.users);
      setProducts(res.data.products);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  async function handleStatusToggle(userItem) {
    setFeedback('');
    setError('');
    const nextStatus = userItem.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const res = await api.patch(`/admin/users/${userItem.id}/status`, { status: nextStatus });
      setFeedback(res.data.message);
      await loadOverview();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update user status.');
    }
  }

  async function handleCreateAdmin(e) {
    e.preventDefault();
    setFeedback('');
    setError('');
    try {
      const res = await api.post('/admin/admins', newAdmin);
      setFeedback(res.data.message);
      setNewAdmin({ fullName: '', username: '', email: '', phone: '', password: '' });
      await loadOverview();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create admin account.');
    }
  }

  async function handleDeleteProduct(productId) {
    setFeedback('');
    setError('');
    try {
      const res = await api.delete(`/admin/products/${productId}`);
      setFeedback(res.data.message);
      await loadOverview();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not remove listing.');
    }
  }

  return (
    <DashboardLayout
      title="Administration Dashboard"
      subtitle="Admin Governance &amp; Moderation Portal"
    >
      {error && <div className="alert-box error">{error}</div>}
      {feedback && <div className="alert-box success">{feedback}</div>}

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Accounts</div>
            <div className="stat-value">{stats.totalUsers}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Buyers / Sellers</div>
            <div className="stat-value">
              {stats.buyerCount} / {stats.sellerCount}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Listings</div>
            <div className="stat-value">{stats.totalProducts}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Purchase Requests</div>
            <div className="stat-value">{stats.totalRequests}</div>
          </div>
        </div>
      )}

      <div className="dash-tabs">
        <button
          type="button"
          className={`dash-tab-btn ${tab === 'users' ? 'active' : ''}`}
          onClick={() => setTab('users')}
        >
          <Users size={16} />
          Manage Users ({users.length})
        </button>
        <button
          type="button"
          className={`dash-tab-btn ${tab === 'products' ? 'active' : ''}`}
          onClick={() => setTab('products')}
        >
          <Package size={16} />
          Moderate Listings ({products.length})
        </button>
        <button
          type="button"
          className={`dash-tab-btn ${tab === 'create-admin' ? 'active' : ''}`}
          onClick={() => setTab('create-admin')}
        >
          <ShieldPlus size={16} />
          Provision Admin Account
        </button>
      </div>

      {loading ? (
        <div className="panel-card">Loading administration data...</div>
      ) : tab === 'users' ? (
        <div className="panel-card">
          <h2>Registered Campus Accounts</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>ID / Username</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.full_name}</strong></td>
                    <td>{u.role}</td>
                    <td>{u.register_number || u.username || '-'}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`status-badge status-${u.status}`}>{u.status}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn-sm ${u.status === 'ACTIVE' ? 'danger' : 'primary'}`}
                        onClick={() => handleStatusToggle(u)}
                      >
                        {u.status === 'ACTIVE' ? <UserX size={14} /> : <UserCheck size={14} />}
                        {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'products' ? (
        <div className="panel-card">
          <h2>Marketplace Product Moderation</h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Seller</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.title}</strong></td>
                    <td>{p.category}</td>
                    <td>₹{Number(p.price).toFixed(2)}</td>
                    <td>{p.seller_name} ({p.seller_reg_no})</td>
                    <td>
                      <span className={`status-badge status-${p.availability}`}>
                        {p.availability}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-sm danger"
                        onClick={() => handleDeleteProduct(p.id)}
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="panel-card">
          <h2>Create New Administrator Account</h2>
          <p style={{ color: '#64748b', fontSize: '0.88rem', marginBottom: '16px' }}>
            Admin accounts cannot be self-registered publicly. Authorized administrators can
            provision additional admin accounts here.
          </p>
          <form onSubmit={handleCreateAdmin} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="dash-form-grid">
              <input
                className="dash-input"
                placeholder="Full Name"
                value={newAdmin.fullName}
                onChange={(e) => setNewAdmin({ ...newAdmin, fullName: e.target.value })}
                required
              />
              <input
                className="dash-input"
                placeholder="Admin Username (e.g. sysadmin2)"
                value={newAdmin.username}
                onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                required
              />
              <input
                className="dash-input"
                type="email"
                placeholder="Admin Email"
                value={newAdmin.email}
                onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                required
              />
              <input
                className="dash-input"
                placeholder="Phone Number"
                value={newAdmin.phone}
                onChange={(e) => setNewAdmin({ ...newAdmin, phone: e.target.value })}
              />
              <input
                className="dash-input"
                type="password"
                placeholder="Password (min 6 chars)"
                value={newAdmin.password}
                onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="submit-btn admin-btn" style={{ width: 'fit-content', padding: '0 22px' }}>
              Create Admin Account
            </button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
