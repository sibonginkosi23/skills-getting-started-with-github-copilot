import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getJob } from '../api/jobs';
import { useAuth } from '../contexts/AuthContext';
import '../styles/JobDetail.css';

export default function JobDetail() {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { isApplicant, isAuthenticated } = useAuth();

  useEffect(() => {
    const fetchJob = async () => {
      try {
        const data = await getJob(jobId);
        setJob(data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load job');
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [jobId]);

  if (loading) return <div className="loading">Loading job details...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!job) return <div className="error">Job not found</div>;

  return (
    <div className="job-detail-container">
      <button onClick={() => navigate(-1)} className="back-btn">← Back</button>
      <div className="job-detail-card">
        <div className="job-detail-hero">
          <span className="job-detail-tag">Open Position</span>
          <h2>{job.title}</h2>
          <div className="job-detail-meta">
            <span>{job.deadline || 'No deadline'}</span>
            <span>Posted {new Date(job.created_at).toLocaleDateString()}</span>
            <span>{job.is_active ? 'Active' : 'Closed'}</span>
          </div>
        </div>
        <div className="job-detail-body">
          <h3>About this role</h3>
          <p className="job-description">{job.description}</p>
          <h3>Required Documents</h3>
          <div className="required-docs-list">
            {job.required_documents.map((doc, idx) => (
              <div key={idx} className="required-doc-item">
                {doc}
              </div>
            ))}
          </div>
          {isApplicant && isAuthenticated && job.is_active && (
            <button onClick={() => navigate(`/apply/${jobId}`)} className="apply-btn">
              Apply for this position
            </button>
          )}
          {!job.is_active && <div className="closed-badge">This position is no longer accepting applications</div>}
        </div>
      </div>
    </div>
  );
}
