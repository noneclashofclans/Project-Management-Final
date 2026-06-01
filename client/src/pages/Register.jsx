import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import axios from 'axios';

const Register = () => {

  const navigate = useNavigate();

  const [accountType, setAccountType] = useState('employee');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user'
  }); 

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async(e) => {
    e.preventDefault();
    setIsLoading(true);
    setStatus(null);

    const payload = {
      ...formData,
      role: accountType === 'manager' ? 'manager' : 'employee',
    };

    try{
      const response = await axios.post('https://project-management-final-backend.onrender.com/auth/register', payload);
      
      setStatus({ type: 'success', text: 'Account created successfully! Redirecting to login...' });

      setTimeout(() => {
        navigate('/login');
      }, 1500);
    }

    catch(error){
      console.log(error);
      setIsLoading(false);
      setStatus({
        type: 'error',
        text: error.response?.data?.detail || 'Registration failed'
      });
    }
  };


  return (
    <div>
      <Navbar />
  
      <div className="container py-5">
  
        <div className="row justify-content-center">
  
          <div className="col-12 col-sm-10 col-md-8 col-lg-5">
  
            <div className="card shadow-sm border-0 p-4 p-md-5 rounded-4">
  
              <h2 className="text-center mb-4 fw-bold">
                Create Account
              </h2>

              {status && (
                <div className={`alert ${status.type === 'success' ? 'alert-success' : 'alert-danger'} text-center py-2 mb-4 small fw-semibold`} role="alert">
                  {status.text}
                </div>
              )}
  
              <form onSubmit={handleSubmit}>
  
                <div className="mb-3">
  
                  <label className="form-label text-muted">
                    Full Name
                  </label>
  
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="form-control form-control-lg border-secondary-subtle"
                    placeholder="Enter your name"
                    required
                    disabled={isLoading}
                  />
  
                </div>
  
                <div className="mb-3">
  
                  <label className="form-label text-muted">
                    Email
                  </label>
  
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="form-control form-control-lg border-secondary-subtle"
                    placeholder="name@example.com"
                    required
                    disabled={isLoading}
                  />
  
                </div>
  
                <div className="mb-4">
                  <label className="form-label text-muted d-block">
                    Account Type
                  </label>
                  <div className="d-flex gap-4">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="accountType"
                        id="employee"
                        checked={accountType === 'employee'}
                        onChange={() => setAccountType('employee')}
                        disabled={isLoading}
                      />
                      <label className="form-check-label" htmlFor="employee">
                        Employee
                      </label>
                    </div>
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="radio"
                        name="accountType"
                        id="manager"
                        checked={accountType === 'manager'}
                        onChange={() => setAccountType('manager')}
                        disabled={isLoading}
                      />
                      <label className="form-check-label" htmlFor="manager">
                        Manager (Admin)
                      </label>
                    </div>
                  </div>
                </div>

                <div className="mb-4">
 
                  <label className="form-label text-muted">
                    Password
                  </label>
  
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="form-control form-control-lg border-secondary-subtle"
                    placeholder="Create a password"
                    required
                    disabled={isLoading}
                  />
  
                </div>
  
                <button
                  type="submit"
                  className="btn btn-dark btn-lg w-100 mb-3 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2"
                  disabled={isLoading}
                >
                  {isLoading && status?.type === 'success' ? (
                    <span>Success! Redirecting...</span>
                  ) : isLoading ? (
                    <>
                      <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                      <span>Registering...</span>
                    </>
                  ) : (
                    "Register"
                  )}
                </button>
  
                <p className="text-center text-muted mt-3 mb-0">
  
                  Already have an account?{' '}
  
                  <Link
                    to="/login"
                    className="text-dark fw-bold text-decoration-none"
                  >
                    Log in
                  </Link>
  
                </p>
  
              </form>
  
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;