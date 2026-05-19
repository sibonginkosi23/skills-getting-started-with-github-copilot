import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { listApplications } from '../api/applications';
import '../styles/MyApplications.css';

export default function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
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

  if (loading) return <div className="loading">Loading applications...</div>;
  if (error) return <div className="error">{error}</div>;

  const visibleApplications = [...applications]
    .filter((app) => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      const q = searchTerm.trim().toLowerCase();
      if (!q) return true;
      return app.job_title.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.submitted_at) - new Date(b.submitted_at);
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return new Date(b.submitted_at) - new Date(a.submitted_at);
    });

  return (
    <div className="my-applications-container">
      <div className="page-header">
        <h2>My Applications</h2>
        <p>{visibleApplications.length} submission{visibleApplications.length !== 1 ? 's' : ''}</p>
      </div>
      <div className="list-controls">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="control-input"
          placeholder="Search by job title..."
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="control-select">
          <option value="all">Status: All</option>
          <option value="pending">Status: Pending</option>
          <option value="reviewed">Status: Reviewed</option>
          <option value="accepted">Status: Accepted</option>
          <option value="rejected">Status: Rejected</option>
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="control-select">
          <option value="newest">Sort: Newest first</option>
          <option value="oldest">Sort: Oldest first</option>
          <option value="status">Sort: Status</option>
        </select>
      </div>
      {visibleApplications.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">No Applications</div>
          <h3>No matching applications</h3>
          <p>Try changing your search or status filter</p>
          <button onClick={() => navigate('/jobs')} className="btn-view">Browse jobs</button>
        </div>
      ) : (
        <div className="applications-list">
          {visibleApplications.map((app) => (
            <div key={app.id} className="app-card">
              <div className="app-card-header">
                <h3>{app.job_title}</h3>
                <span className={`status-badge status-${app.status}`}>{app.status}</span>
              </div>
              <div className="app-card-body">
                <div className="app-card-meta">
                  <span>{new Date(app.submitted_at).toLocaleDateString()}</span>
                  <span>{app.documents.length} document{app.documents.length !== 1 ? 's' : ''}</span>
                </div>

                {app.documents.length > 0 && (
                  <details className="docs-accordion">
                    <summary>View submitted documents</summary>
                    <div className="docs-accordion-body">
                      {app.documents.map((doc, idx) => (
                        <div key={idx} className="doc-row">
                          <span className="doc-name">{doc.original_filename}</span>
                          {doc.matched_requirement ? (
                            <span className="match-badge matched">Matched: {doc.matched_requirement}</span>
                          ) : (
                            <span className="match-badge unmatched">No match</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </details>
                )}

                <button onClick={() => navigate(`/applications/${app.id}`)} className="details-btn">
                  View details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
