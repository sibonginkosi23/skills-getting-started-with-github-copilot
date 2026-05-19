import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/NotFound.css';

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="notfound-container">
      <div className="notfound-card">
        <div className="notfound-code">404</div>
        <h2>Page Not Found</h2>
        <p>The page you are looking for does not exist or has been moved.</p>
        <div className="notfound-actions">
          <button onClick={() => navigate(-1)} className="notfound-btn secondary">← Go Back</button>
          <button onClick={() => navigate('/jobs')} className="notfound-btn">Open Positions</button>
        </div>
      </div>
    </div>
  );
}
