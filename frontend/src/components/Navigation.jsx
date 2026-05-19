import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import '../styles/Navigation.css';

export default function Navigation() {
  const { isAuthenticated, auth, logout, isAdmin, isApplicant } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-brand">
          SchoolJobs Portal
        </Link>
        
        <div className="nav-menu">
          {isAuthenticated ? (
            <>
              {isApplicant && (
                <>
                  <NavLink to="/jobs" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Open Positions</NavLink>
                  <NavLink to="/my-applications" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>My Applications</NavLink>
                </>
              )}
              {isAdmin && (
                <>
                  <NavLink to="/admin/dashboard" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Dashboard</NavLink>
                  <NavLink to="/admin/jobs" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Manage Jobs</NavLink>
                  <NavLink to="/admin/applications" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Applications</NavLink>
                  <NavLink to="/admin/profiles" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Profiles</NavLink>
                </>
              )}
              
              <div className="nav-user">
                <span className="user-name">{auth.name}</span>
                <span className="user-role">{auth.role === 'admin' ? 'Administrator' : 'Applicant'}</span>
              </div>
              <button onClick={handleLogout} className="nav-logout">
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Sign In</NavLink>
              <NavLink to="/register" className={({ isActive }) => `nav-link nav-register${isActive ? ' active' : ''}`}>Create Account</NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
