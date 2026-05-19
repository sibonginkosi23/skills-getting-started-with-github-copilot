import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getApplication, updateApplicationStatus } from '../api/applications';
import { useAuth } from '../contexts/AuthContext';
import '../styles/ApplicationDetail.css';

export default function ApplicationDetail() {
  const { appId } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  useEffect(() => {
    const fetchApplication = async () => {
      try {
        const data = await getApplication(appId);
        setApplication(data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load application');
      } finally {
        setLoading(false);
      }
    };
    fetchApplication();
  }, [appId]);

  const handleStatusChange = async (newStatus) => {
    setUpdating(true);
    try {
      const updated = await updateApplicationStatus(appId, newStatus);
      setApplication(updated);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!application) return <div className="error">Application not found</div>;

  return (
    <div className="app-detail-container">
      <button onClick={() => navigate(-1)} className="back-btn">← Back</button>
      <div className="app-detail-card">
        <div className="app-detail-header">
          <div>
            <h2>{application.job_title}</h2>
            <p>Application #{application.id}</p>
          </div>
          <span className={`status-badge status-${application.status}`}>{application.status}</span>
        </div>

        <div className="app-detail-body">
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Applicant</span>
              <span className="info-value">{application.applicant_name}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Submitted</span>
              <span className="info-value">{new Date(application.submitted_at).toLocaleDateString()}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Documents</span>
              <span className="info-value">{application.documents.length} file{application.documents.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Matched</span>
              <span className="info-value">{application.documents.filter(d => d.matched_requirement).length} / {application.documents.length}</span>
            </div>
          </div>

          <div className="documents-section">
            <h3>Submitted Documents</h3>
            {application.documents.length === 0 ? (
              <p>No documents submitted</p>
            ) : (
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Filename</th>
                    <th>Requirement Match</th>
                    <th>Download</th>
                  </tr>
                </thead>
                <tbody>
                  {application.documents.map((doc) => (
                    <tr key={doc.id}>
                      <td>{doc.original_filename}</td>
                      <td>
                        {doc.matched_requirement ? (
                          <span className="match-badge matched">Matched: {doc.matched_requirement}</span>
                        ) : (
                          <span className="match-badge unmatched">Unmatched</span>
                        )}
                      </td>
                      <td>
                        <a
                          href={`/files/${doc.stored_filename}`}
                          download={doc.original_filename}
                          className="download-link"
                        >
                          ↓ Download
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {isAdmin && (
            <div className="admin-panel">
              <h3>Update Application Status</h3>
              <div className="status-grid">
                {['pending', 'reviewed', 'accepted', 'rejected'].map((status) => (
                  <button
                    key={status}
                    onClick={() => handleStatusChange(status)}
                    disabled={updating || application.status === status}
                    className={`status-action-btn ${status}${application.status === status ? ' current' : ''}`}
                  >
                    {application.status === status ? 'Current: ' : ''}{status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
