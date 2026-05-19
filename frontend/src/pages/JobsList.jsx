import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { listJobs } from '../api/jobs';
import '../styles/JobsList.css';

export default function JobsList() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const data = await listJobs();
        setJobs(data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load jobs');
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  if (loading) return <div className="loading">Loading jobs...</div>;
  if (error) return <div className="error">{error}</div>;

  const visibleJobs = [...jobs]
    .filter((job) => {
      const q = searchTerm.trim().toLowerCase();
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q)
        || job.description.toLowerCase().includes(q)
        || job.required_documents.join(' ').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'title-asc') return a.title.localeCompare(b.title);
      if (sortBy === 'title-desc') return b.title.localeCompare(a.title);
      if (sortBy === 'deadline-asc') {
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return a.deadline.localeCompare(b.deadline);
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });

  return (
    <div className="jobs-container">
      <div className="page-header">
        <h2>Available Jobs</h2>
        <p>{visibleJobs.length} open position{visibleJobs.length !== 1 ? 's' : ''}</p>
      </div>
      <div className="list-controls">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="control-input"
          placeholder="Search by title, description, or document..."
        />
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="control-select">
          <option value="newest">Sort: Newest first</option>
          <option value="title-asc">Sort: Title A-Z</option>
          <option value="title-desc">Sort: Title Z-A</option>
          <option value="deadline-asc">Sort: Nearest deadline</option>
        </select>
        <div className="results-note">Showing {visibleJobs.length} of {jobs.length}</div>
      </div>
      {visibleJobs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">No Openings</div>
          <h3>No matching jobs</h3>
          <p>Try adjusting your search keywords</p>
        </div>
      ) : (
        <div className="jobs-grid">
          {visibleJobs.map((job) => (
            <div key={job.id} className="job-card">
              <span className="job-card-tag">Open</span>
              <h3>{job.title}</h3>
              <p className="description">{job.description}</p>
              <div className="job-card-meta">
                <span>{job.deadline ? `Deadline: ${job.deadline}` : 'No deadline'}</span>
                <span>{job.required_documents.length} required document{job.required_documents.length !== 1 ? 's' : ''}</span>
              </div>
              <button onClick={() => navigate(`/jobs/${job.id}`)} className="view-btn">
                View details
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
