import React, { createContext, useState, useCallback } from 'react';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(() => {
    const stored = localStorage.getItem('auth');
    return stored ? JSON.parse(stored) : null;
  });

  const login = useCallback((token, role, name, user_id) => {
    const authData = { token, role, name, user_id };
    setAuth(authData);
    localStorage.setItem('auth', JSON.stringify(authData));
  }, []);

  const logout = useCallback(() => {
    setAuth(null);
    localStorage.removeItem('auth');
  }, []);

  const isAuthenticated = !!auth;
  const isAdmin = auth?.role === 'admin';
  const isApplicant = auth?.role === 'applicant';

  return (
    <AuthContext.Provider value={{ auth, login, logout, isAuthenticated, isAdmin, isApplicant }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
