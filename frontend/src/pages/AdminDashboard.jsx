import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdminStats } from '../api/stats';
import { useAuth } from '../contexts/AuthContext';
import '../styles/AdminDashboard.css';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { auth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    getAdminStats()
      .then(setStats)
      .catch((err) => setError(err.response?.data?.detail || 'Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;

  const { total_jobs, active_jobs, total_applicants, total_applications, applications_by_status, recent_applications } = stats;

  const statCards = [
    { label: 'Active Jobs', value: active_jobs, sub: `${total_jobs} total`, accent: 'accent-primary' },
    { label: 'Total Applicants', value: total_applicants, sub: 'registered accounts', accent: 'accent-violet' },
    { label: 'Total Applications', value: total_applications, sub: 'all time', accent: 'accent-teal' },
    { label: 'Pending Review', value: applications_by_status.pending, sub: 'awaiting action', accent: 'accent-warning' },
  ];

  const statusColors = {
    pending: 'status-pending',
    reviewed: 'status-reviewed',
    accepted: 'status-accepted',
    rejected: 'status-rejected',
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h2>Dashboard</h2>
          <p>Welcome back, {auth?.name}</p>
        </div>
      </div>

      <div className="stat-grid">
        {statCards.map((card) => (
          <div key={card.label} className={`stat-card ${card.accent}`}>
            <div className="stat-value">{card.value}</div>
            <div className="stat-label">{card.label}</div>
            <div className="stat-sub">{card.sub}</div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-panel">
          <h3 className="panel-title">Applications by Status</h3>
          <div className="status-bars">
            {Object.entries(applications_by_status).map(([status, count]) => (
              <div key={status} className="status-bar-row">
                <span className={`status-badge ${statusColors[status]}`}>{status}</span>
                <div className="bar-track">
                  <div
                    className={`bar-fill bar-${status}`}
                    style={{ width: total_applications > 0 ? `${(count / total_applications) * 100}%` : '0%' }}
                  />
                </div>
                <span className="bar-count">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="panel-header">
            <h3 className="panel-title">Recent Applications</h3>
            <button className="panel-link" onClick={() => navigate('/admin/applications')}>View all →</button>
          </div>
          {recent_applications.length === 0 ? (
            <p className="empty-note">No applications yet.</p>
          ) : (
            <ul className="recent-list">
              {recent_applications.map((app) => (
                <li key={app.id} className="recent-item" onClick={() => navigate(`/applications/${app.id}`)}>
                  <div className="recent-info">
                    <span className="recent-name">{app.applicant_name}</span>
                    <span className="recent-job">{app.job_title}</span>
                  </div>
                  <div className="recent-meta">
                    <span className={`status-badge ${statusColors[app.status]}`}>{app.status}</span>
                    <span className="recent-date">{new Date(app.submitted_at).toLocaleDateString()}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="quick-actions">
        <h3>Quick Actions</h3>
        <div className="action-btns">
          <button className="action-btn" onClick={() => navigate('/admin/jobs/new')}>+ New Job Post</button>
          <button className="action-btn secondary" onClick={() => navigate('/admin/jobs')}>Manage Jobs</button>
          <button className="action-btn secondary" onClick={() => navigate('/admin/applications')}>Review Applications</button>
          <button className="action-btn secondary" onClick={() => navigate('/admin/profiles')}>Manage Profiles</button>
        </div>
      </div>
    </div>
  );
}
