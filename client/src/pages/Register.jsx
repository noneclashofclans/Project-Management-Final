import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import axios from 'axios';

const Register = () => {
  const navigate = useNavigate();
  const [accountType, setAccountType] = useState('employee');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setStatus(null);
    const payload = { ...formData, role: accountType === 'manager' ? 'manager' : 'employee' };
    try {
      await axios.post('https://project-management-final-backend.onrender.com/auth/register', payload);
      setStatus({ type: 'success', text: 'Account created! Redirecting to login...' });
      setTimeout(() => navigate('/login'), 1500);
    } catch (error) {
      setIsLoading(false);
      setStatus({ type: 'error', text: error.response?.data?.detail || 'Registration failed' });
    }
  };

  const inputStyle = {
    width: '100%', padding: '10px 14px', borderRadius: 8,
    border: '1px solid #e5e7eb', fontSize: '0.9rem',
    fontFamily: 'inherit', outline: 'none',
    background: isLoading ? '#f9fafb' : '#fff',
    boxSizing: 'border-box', color: '#111827'
  };

  const labelStyle = {
    display: 'block', fontSize: '0.82rem',
    fontWeight: 500, color: '#374151', marginBottom: 6
  };

  return (
    <div style={{ background: '#f9fafb', minHeight: '100vh' }}>
      <Navbar />

      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '60px 16px' }}>
        <div style={{
          background: '#ffffff', borderRadius: 16,
          border: '1px solid #e5e7eb', padding: '40px 36px',
          width: '100%', maxWidth: 420,
          boxShadow: '0 4px 24px rgba(0,0,0,0.06)'
        }}>

          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <h2 style={{ fontWeight: 700, fontSize: '1.5rem', color: '#111827', margin: 0 }}>
              Create account
            </h2>
            <p style={{ color: '#6b7280', fontSize: '0.88rem', marginTop: 6 }}>
              Fill in the details to get started
            </p>
          </div>

          {/* Status Message */}
          {status && (
            <div style={{
              padding: '10px 14px', borderRadius: 8, marginBottom: 20,
              fontSize: '0.85rem', fontWeight: 500, textAlign: 'center',
              background: status.type === 'success' ? '#f0fdf4' : '#fef2f2',
              color: status.type === 'success' ? '#16a34a' : '#dc2626',
              border: `1px solid ${status.type === 'success' ? '#bbf7d0' : '#fecaca'}`
            }}>
              {status.text}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {/* Full Name */}
            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Full Name</label>
              <input
                type="text" name="name" value={formData.name}
                onChange={handleChange} placeholder="Enter your name"
                required disabled={isLoading} style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#2563eb'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
              />
            </div>

            {/* Email */}
            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Email address</label>
              <input
                type="email" name="email" value={formData.email}
                onChange={handleChange} placeholder="name@example.com"
                required disabled={isLoading} style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#2563eb'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
              />
            </div>

            {/* Account Type Toggle */}
            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Account Type</label>
              <div style={{
                display: 'flex', background: '#f3f4f6',
                borderRadius: 10, padding: 4
              }}>
                {['employee', 'manager'].map(r => (
                  <button key={r} type="button" onClick={() => setAccountType(r)}
                    disabled={isLoading}
                    style={{
                      flex: 1, padding: '8px 0', border: 'none', cursor: 'pointer',
                      borderRadius: 8, fontSize: '0.88rem', fontWeight: 600,
                      fontFamily: 'inherit', transition: 'all 0.2s',
                      background: accountType === r ? '#ffffff' : 'transparent',
                      color: accountType === r ? '#111827' : '#6b7280',
                      boxShadow: accountType === r ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
                      textTransform: 'capitalize'
                    }}>
                    {r === 'manager' ? 'Manager (Admin)' : 'Employee'}
                  </button>
                ))}
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: 24 }}>
              <label style={labelStyle}>Password</label>
              <input
                type="password" name="password" value={formData.password}
                onChange={handleChange} placeholder="Create a password"
                required disabled={isLoading} style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#2563eb'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
              />
            </div>

            {/* Submit */}
            <button type="submit" disabled={isLoading}
              style={{
                width: '100%', padding: '11px',
                background: isLoading ? '#972d00' : '#791906',
                color: '#fff', border: 'none', borderRadius: 8,
                fontSize: '0.95rem', fontWeight: 600,
                cursor: isLoading ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit', transition: 'background 0.2s'
              }}>
              {isLoading && status?.type !== 'success' ? 'Creating account...' :
               status?.type === 'success' ? 'Redirecting...' : 'Create account'}
            </button>

          </form>

          <p style={{ textAlign: 'center', fontSize: '0.85rem', color: '#6b7280', marginTop: 20, marginBottom: 0 }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}>
              Log in
            </Link>
          </p>

        </div>
      </div>
    </div>
  );
};

export default Register;