import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getJob } from '../api/jobs';
import { applyForJob } from '../api/applications';
import '../styles/ApplyForm.css';

export default function ApplyForm() {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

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

  const handleFileChange = (e) => {
    setFiles(Array.from(e.target.files));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (files.length === 0) {
      setError('Please select at least one file');
      return;
    }

    setSubmitting(true);
    try {
      await applyForJob(jobId, files);
      setSuccess('Application submitted successfully!');
      setTimeout(() => navigate('/my-applications'), 2000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error && !success) return <div className="error-page">{error}</div>;
  if (!job) return <div className="error-page">Job not found</div>;

  return (
    <div className="apply-container">
      <button onClick={() => navigate(-1)} className="back-btn">← Back</button>
      <div className="apply-card">
        <div className="apply-card-header">
          <h2>{job.title}</h2>
          <p>Upload your documents to apply</p>
        </div>
        <div className="apply-card-body">
          {success && <div className="success-message">{success}</div>}
          {error && <div className="error-message">{error}</div>}
          <div className="requirements-panel">
            <h3>Required Documents</h3>
            <div className="req-list">
              {job.required_documents.map((doc, idx) => (
                <div key={idx} className="req-item">
                  {doc}
                </div>
              ))}
            </div>
            <p className="hint-text">Name files clearly to match the listed requirements (example: my_cv.pdf, cover_letter.docx).</p>
          </div>
          <form onSubmit={handleSubmit}>
            <div className={`upload-area${files.length > 0 ? ' has-files' : ''}`}>
              <input type="file" multiple onChange={handleFileChange} accept=".pdf,.docx,.doc,.jpg,.jpeg,.png" />
              {files.length === 0 ? (
                <>
                  <div className="upload-icon">Upload</div>
                  <h4>Select files to upload</h4>
                  <p>PDF, DOCX, DOC, JPG, PNG accepted</p>
                </>
              ) : (
                <>
                  <div className="upload-icon">Ready</div>
                  <h4>{files.length} file{files.length !== 1 ? 's' : ''} selected</h4>
                  <p>Click to change selection</p>
                </>
              )}
            </div>
            {files.length > 0 && (
              <div className="files-preview">
                <div className="files-preview-header">{files.length} file{files.length !== 1 ? 's' : ''} ready to upload</div>
                {files.map((file, idx) => (
                  <div key={idx} className="file-item">
                    <span className="file-icon">File</span>
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">{(file.size / 1024).toFixed(0)} KB</span>
                  </div>
                ))}
              </div>
            )}
            <button type="submit" disabled={submitting} className="submit-btn">
              {submitting ? 'Submitting...' : 'Submit application'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
