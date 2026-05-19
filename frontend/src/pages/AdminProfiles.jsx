import React, { useEffect, useState } from 'react';
import { listProfiles, updateProfile } from '../api/profiles';
import '../styles/AdminProfiles.css';

export default function AdminProfiles() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name-asc');

  const [editingId, setEditingId] = useState('');
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('applicant');

  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        const data = await listProfiles();
        setProfiles(data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load profiles');
      } finally {
        setLoading(false);
      }
    };

    fetchProfiles();
  }, []);

  const startEditing = (profile) => {
    setEditingId(profile.id);
    setEditName(profile.name);
    setEditRole(profile.role);
    setError('');
  };

  const cancelEditing = () => {
    setEditingId('');
    setEditName('');
    setEditRole('applicant');
  };

  const saveProfile = async (profileId) => {
    setSavingId(profileId);
    setError('');
    try {
      const updated = await updateProfile(profileId, { name: editName, role: editRole });
      setProfiles((prev) => prev.map((p) => (p.id === profileId ? updated : p)));
      cancelEditing();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setSavingId('');
    }
  };

  const visibleProfiles = [...profiles]
    .filter((profile) => {
      if (roleFilter !== 'all' && profile.role !== roleFilter) return false;
      const q = searchTerm.trim().toLowerCase();
      if (!q) return true;
      return profile.name.toLowerCase().includes(q) || profile.email.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      if (sortBy === 'email-asc') return a.email.localeCompare(b.email);
      if (sortBy === 'applications-desc') return b.applications_count - a.applications_count;
      if (sortBy === 'jobs-desc') return b.jobs_created_count - a.jobs_created_count;
      return a.name.localeCompare(b.name);
    });

  if (loading) return <div className="loading">Loading profiles...</div>;
  if (error && profiles.length === 0) return <div className="error">{error}</div>;

  return (
    <div className="admin-profiles-container">
      <div className="admin-page-header">
        <div>
          <h2>Manage Profiles</h2>
          <p>{visibleProfiles.length} user profile{visibleProfiles.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="list-controls">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="control-input"
          placeholder="Search by name or email..."
        />
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="control-select">
          <option value="all">Role: All</option>
          <option value="admin">Role: Admin</option>
          <option value="applicant">Role: Applicant</option>
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="control-select">
          <option value="name-asc">Sort: Name A-Z</option>
          <option value="name-desc">Sort: Name Z-A</option>
          <option value="email-asc">Sort: Email A-Z</option>
          <option value="applications-desc">Sort: Most applications</option>
          <option value="jobs-desc">Sort: Most jobs created</option>
        </select>
      </div>

      {visibleProfiles.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">No Results</div>
          <h3>No matching profiles</h3>
          <p>Adjust your search or role filter and try again</p>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Applications</th>
                  <th>Jobs Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleProfiles.map((profile) => {
                  const isEditing = editingId === profile.id;
                  const isSaving = savingId === profile.id;
                  return (
                    <tr key={profile.id}>
                      <td className="cell-title">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="inline-input"
                          />
                        ) : (
                          profile.name
                        )}
                      </td>
                      <td>{profile.email}</td>
                      <td>
                        {isEditing ? (
                          <select value={editRole} onChange={(e) => setEditRole(e.target.value)} className="inline-select">
                            <option value="applicant">Applicant</option>
                            <option value="admin">Admin</option>
                          </select>
                        ) : (
                          <span className={`status-badge role-${profile.role}`}>{profile.role}</span>
                        )}
                      </td>
                      <td>{profile.applications_count}</td>
                      <td>{profile.jobs_created_count}</td>
                      <td>
                        <div className="actions-cell">
                          {isEditing ? (
                            <>
                              <button
                                className="btn-icon btn-activate"
                                onClick={() => saveProfile(profile.id)}
                                disabled={isSaving}
                              >
                                {isSaving ? 'Saving...' : 'Save'}
                              </button>
                              <button className="btn-icon btn-deactivate" onClick={cancelEditing}>
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button className="btn-icon btn-edit" onClick={() => startEditing(profile)}>
                              Edit
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
