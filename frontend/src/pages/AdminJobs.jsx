import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { listAllJobs, toggleJob, deleteJob } from '../api/jobs';
import '../styles/AdminJobs.css';

export default function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const data = await listAllJobs();
        setJobs(data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load jobs');
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  const handleToggleJob = async (jobId, isActive) => {
    try {
      const updated = await toggleJob(jobId);
      setJobs(jobs.map(j => j.id === jobId ? updated : j));
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to toggle job');
    }
  };

  const handleDeleteJob = async (jobId, jobTitle) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${jobTitle}"?\n\nThis will also delete all applications and uploaded documents for this job. This cannot be undone.`)) return;
    try {
      await deleteJob(jobId);
      setJobs(jobs.filter(j => j.id !== jobId));
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete job');
    }
  };

  if (loading) return <div className="loading">Loading jobs...</div>;
  if (error) return <div className="error">{error}</div>;

  const visibleJobs = [...jobs]
    .filter((job) => {
      if (statusFilter === 'active' && !job.is_active) return false;
      if (statusFilter === 'inactive' && job.is_active) return false;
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
    <div className="admin-jobs-container">
      <div className="admin-page-header">
        <div>
          <h2>Manage Jobs</h2>
          <p>{visibleJobs.length} total posting{visibleJobs.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => navigate('/admin/jobs/new')} className="new-job-btn">
          + New Job Post
        </button>
      </div>

      <div className="list-controls">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="control-input"
          placeholder="Search jobs by title, description, or required docs..."
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="control-select">
          <option value="all">Status: All</option>
          <option value="active">Status: Active</option>
          <option value="inactive">Status: Inactive</option>
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="control-select">
          <option value="newest">Sort: Newest first</option>
          <option value="title-asc">Sort: Title A-Z</option>
          <option value="title-desc">Sort: Title Z-A</option>
          <option value="deadline-asc">Sort: Nearest deadline</option>
        </select>
      </div>

      {visibleJobs.length === 0 ? (
        <p>No jobs found for current search/filter</p>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Status</th>
                  <th>Deadline</th>
                  <th>Docs</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleJobs.map((job) => (
                  <tr key={job.id}>
                    <td className="cell-title">{job.title}</td>
                    <td>
                      <span className={`status-badge ${job.is_active ? 'active' : 'inactive'}`}>
                        {job.is_active ? '● Active' : '○ Inactive'}
                      </span>
                    </td>
                    <td>{job.deadline || '—'}</td>
                    <td><span className="docs-pill">{job.required_documents.length}</span></td>
                    <td>
                      <div className="actions-cell">
                        <button onClick={() => navigate(`/admin/jobs/${job.id}/edit`)} className="btn-icon btn-edit">✏ Edit</button>
                        <button onClick={() => handleToggleJob(job.id, job.is_active)} className={`btn-icon ${job.is_active ? 'btn-deactivate' : 'btn-activate'}`}>
                          {job.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button onClick={() => handleDeleteJob(job.id, job.title)} className="btn-icon btn-delete">
                          Delete
                        </button>
                      </div>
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
