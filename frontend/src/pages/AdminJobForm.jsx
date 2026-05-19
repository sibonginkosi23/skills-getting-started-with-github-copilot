import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { createJob, getJob, updateJob } from '../api/jobs';
import '../styles/AdminJobForm.css';

const COMMON_REQUIRED_DOCUMENTS = [
  'CV/Resume',
  'Cover Letter',
  'ID Copy',
  'Academic Transcript',
  'Reference Letter',
  'Portfolio',
  'Proof of Enrollment',
  'Motivation Letter',
  'Certificates',
  'Proof of Address',
];

export default function AdminJobForm() {
  const { jobId } = useParams();
  const isEdit = !!jobId;
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requiredDocs, setRequiredDocs] = useState([]);
  const [deadline, setDeadline] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const availableDocOptions = Array.from(new Set([...COMMON_REQUIRED_DOCUMENTS, ...requiredDocs]));

  useEffect(() => {
    if (isEdit) {
      const fetchJob = async () => {
        try {
          const data = await getJob(jobId);
          setTitle(data.title);
          setDescription(data.description);
          setRequiredDocs(data.required_documents);
          setDeadline(data.deadline || '');
        } catch (err) {
          setError(err.response?.data?.detail || 'Failed to load job');
        } finally {
          setLoading(false);
        }
      };
      fetchJob();
    }
  }, [jobId, isEdit]);

  const toggleRequiredDoc = (docName) => {
    setRequiredDocs((prevDocs) => (
      prevDocs.includes(docName)
        ? prevDocs.filter((doc) => doc !== docName)
        : [...prevDocs, docName]
    ));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const docs = requiredDocs.filter(d => d.trim());
    if (!title.trim() || !description.trim() || docs.length === 0) {
      setError('All fields are required');
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateJob(jobId, title, description, docs, deadline);
      } else {
        await createJob(title, description, docs, deadline);
      }
      navigate('/admin/jobs');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save job');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="job-form-container">
      <button onClick={() => navigate(-1)} className="back-btn">← Back</button>
      <div className="form-card">
        <div className="form-card-header">
          <h2>{isEdit ? 'Edit Job Post' : 'Create New Job'}</h2>
          <p>{isEdit ? 'Update the job details below' : 'Fill in the details for the new position'}</p>
        </div>
        <div className="form-card-body">
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Job Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Summer Intern - Marketing"
              required
            />
          </div>

          <div className="form-group">
            <label>Description *</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Job description and requirements"
              rows={6}
              required
            />
          </div>

          <div className="form-group">
            <label>Deadline</label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Required Documents *</label>
            <div className="doc-options-grid">
              {availableDocOptions.map((docName) => (
                <label key={docName} className="doc-option-item">
                  <input
                    type="checkbox"
                    checked={requiredDocs.includes(docName)}
                    onChange={() => toggleRequiredDoc(docName)}
                  />
                  <span>{docName}</span>
                </label>
              ))}
            </div>
            {requiredDocs.length > 0 && (
              <div className="selected-docs-summary">
                <strong>Selected:</strong> {requiredDocs.join(', ')}
              </div>
            )}
            {requiredDocs.length === 0 && (
              <div className="docs-helper-text">
                Select at least one document requirement.
              </div>
            )}
          </div>

          <button type="submit" disabled={submitting} className="submit-btn">
            {submitting ? 'Saving...' : isEdit ? 'Update Job' : 'Create Job'}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
