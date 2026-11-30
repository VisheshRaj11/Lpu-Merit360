import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

// Smart automatic backend URL resolution (zero environment variables required)
const resolveApiBaseUrl = () => {
  // 1. Explicit env var (if provided at build time)
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/+$/, '');
  }

  // 2. Local development fallback (localhost or 127.0.0.1)
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
     window.location.hostname === '127.0.0.1' ||
     window.location.hostname.endsWith('.local'))
  ) {
    return 'http://127.0.0.1:8000/api/v1';
  }

  // 3. User runtime override stored in browser (optional)
  if (typeof window !== 'undefined') {
    const custom = localStorage.getItem('merit360_api_url');
    if (custom) return custom.replace(/\/+$/, '');
  }

  // 4. Production cloud backend on Render (default)
  return 'https://lpu-merit360-backend.onrender.com/api/v1';
};

export const API_BASE_URL = resolveApiBaseUrl();

// Setup axios instance
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('merit360_access_token'));
  const [loading, setLoading] = useState(true);

  // Attach auth token to requests
  useEffect(() => {
    const interceptor = api.interceptors.request.use(
      (config) => {
        const storedToken = localStorage.getItem('merit360_access_token');
        if (storedToken) {
          config.headers.Authorization = `Bearer ${storedToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    return () => {
      api.interceptors.request.eject(interceptor);
    };
  }, []);

  // Fetch current user details on boot
  useEffect(() => {
    const fetchMe = async () => {
      const storedToken = localStorage.getItem('merit360_access_token');
      if (!storedToken) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get('/auth/me/');
        setUser(res.data);
      } catch (err) {
        console.error('Failed to load user profile', err);
        localStorage.removeItem('merit360_access_token');
        localStorage.removeItem('merit360_refresh_token');
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    fetchMe();
  }, [token]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login/', { email, password });
    const { access, refresh, user: userData } = res.data;
    localStorage.setItem('merit360_access_token', access);
    localStorage.setItem('merit360_refresh_token', refresh);
    setToken(access);
    setUser(userData);
    return userData;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register/', formData);
    const { access, refresh, user: userData } = res.data;
    localStorage.setItem('merit360_access_token', access);
    localStorage.setItem('merit360_refresh_token', refresh);
    setToken(access);
    setUser(userData);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('merit360_access_token');
    localStorage.removeItem('merit360_refresh_token');
    setToken(null);
    setUser(null);
  };

  const isStudent = user?.role === 'STUDENT';
  const isOfficer = user?.role === 'OFFICER';
  const isAdmin = user?.role === 'ADMIN';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        isStudent,
        isOfficer,
        isAdmin,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
