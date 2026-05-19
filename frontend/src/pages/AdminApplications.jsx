import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { listApplications } from '../api/applications';
import '../styles/AdminApplications.css';

export default function AdminApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const data = await listApplications();
        setApplications(data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load applications');
      } finally {
        setLoading(false);
      }
    };
    fetchApplications();
  }, []);

  const filteredApps = [...applications]
    .filter((app) => {
      if (filterStatus !== 'all' && app.status !== filterStatus) return false;
      const q = searchTerm.trim().toLowerCase();
      if (!q) return true;
      return (
        app.job_title.toLowerCase().includes(q)
        || app.applicant_name.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.submitted_at) - new Date(b.submitted_at);
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      if (sortBy === 'applicant') return a.applicant_name.localeCompare(b.applicant_name);
      return new Date(b.submitted_at) - new Date(a.submitted_at);
    });

  if (loading) return <div className="loading">Loading applications...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="admin-applications-container">
      <div className="admin-page-header">
        <div>
          <h2>All Applications</h2>
          <p>{applications.length} total submission{applications.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <div className="filter-tabs">
        {['all', 'pending', 'reviewed', 'accepted', 'rejected'].map((s) => (
          <button
            key={s}
            className={`filter-tab${filterStatus === s ? ' active' : ''}`}
            onClick={() => setFilterStatus(s)}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
            {s !== 'all' && (
              <span className="tab-count">{applications.filter(a => a.status === s).length}</span>
            )}
          </button>
        ))}
      </div>

      <div className="list-controls">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="control-input"
          placeholder="Search by job title or applicant name..."
        />
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="control-select">
          <option value="newest">Sort: Newest first</option>
          <option value="oldest">Sort: Oldest first</option>
          <option value="status">Sort: Status</option>
          <option value="applicant">Sort: Applicant name</option>
        </select>
        <div className="results-note">Showing {filteredApps.length} of {applications.length}</div>
      </div>

      {filteredApps.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">No Results</div>
          <h3>No applications</h3>
          <p>No {filterStatus !== 'all' ? filterStatus : ''} applications found</p>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Applicant</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Docs</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApps.map((app) => (
                  <tr key={app.id}>
                    <td className="cell-title">{app.job_title}</td>
                    <td>{app.applicant_name}</td>
                    <td>
                      <span className={`status-badge status-${app.status}`}>
                        {app.status}
                      </span>
                    </td>
                    <td>{new Date(app.submitted_at).toLocaleDateString()}</td>
                    <td>
                      <span className="docs-pill">{app.documents.length}</span>
                      {app.documents.some(d => d.matched_requirement) && (
                        <span className="match-pill">{app.documents.filter(d => d.matched_requirement).length} matched</span>
                      )}
                    </td>
                    <td>
                      <button onClick={() => navigate(`/applications/${app.id}`)} className="btn-view">
                        View details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
