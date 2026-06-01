import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import axios from 'axios';

const Login = () => {

  const navigate = useNavigate();

  const [role, setRole] = useState('employee');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setStatus(null);

    try {
      const response = await axios.post(
        "https://project-management-final-backend.onrender.com/auth/login",
        {
          email,
          password,
          role,
        }
      );

      localStorage.setItem(
        "token",
        response.data.access_token
      );

      localStorage.setItem(
        "user",
        JSON.stringify(response.data.user)
      );

      localStorage.setItem(
        "role",
        response.data.user.role
      );

      setStatus({ type: 'success', text: "Login Successful! Redirecting..." });

      const userRole = response.data.user.role;

      setTimeout(() => {
        if (userRole === "admin" || userRole === "manager") {
          navigate("/admin-dashboard");
        } else {
          navigate("/employee-dashboard");
        }
      }, 1500);

    } catch (error) {
      console.log(error);
      setIsLoading(false);
      setStatus({
        type: 'error',
        text: error.response?.data?.detail || "Login failed"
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
                Login
              </h2>


              <div className="d-flex justify-content-center mb-4 gap-4">

                <div className="form-check">

                  <input
                    className="form-check-input"
                    type="radio"
                    name="role"
                    id="emp"
                    checked={role === 'employee'}
                    onChange={() => setRole('employee')}
                  />

                  <label
                    className="form-check-label fw-medium text-muted"
                    htmlFor="emp"
                  >
                    Employee
                  </label>

                </div>

                <div className="form-check">

                  <input
                    className="form-check-input"
                    type="radio"
                    name="role"
                    id="mgr"
                    checked={role === 'manager'}
                    onChange={() => setRole('manager')}
                  />

                  <label
                    className="form-check-label fw-medium text-muted"
                    htmlFor="mgr"
                  >
                    Manager
                  </label>

                </div>

              </div>
               <p className="text-center text-muted small mb-4">
                Select the account type you registered with.
              </p>

              {status && (
                <div className={`alert ${status.type === 'success' ? 'alert-success' : 'alert-danger'} text-center py-2 mb-4 small fw-semibold`} role="alert">
                  {status.text}
                </div>
              )}

              <form onSubmit={handleLogin}>

                <div className="mb-3">

                  <label className="form-label text-muted">
                    Email address
                  </label>

                  <input
                    type="email"
                    className="form-control form-control-lg border-secondary-subtle"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading}
                  />

                </div>

                <div className="mb-4">

                  <label className="form-label text-muted">
                    Password
                  </label>

                  <input
                    type="password"
                    className="form-control form-control-lg border-secondary-subtle"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoading}
                  />

                </div>

                <button
                  type="submit"
                  className="btn btn-dark btn-lg w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2"
                  disabled={isLoading}
                >
                  {isLoading && status?.type === 'success' ? (
                    <span>Success! Redirecting...</span>
                  ) : isLoading ? (
                    <>
                      <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                      <span>Logging in...</span>
                    </>
                  ) : (
                    "Log in"
                  )}
                </button>

              </form>

              <p className="text-center text-muted mt-3 mb-0">

                Don't have an account?{' '}

                <Link
                  to="/register"
                  className="text-dark fw-bold text-decoration-none"
                >
                  Register here
                </Link>

              </p>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;