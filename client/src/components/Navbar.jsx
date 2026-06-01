import React from 'react';
import { useNavigate, Link } from 'react-router-dom';

const Navbar = () => {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('user');
        navigate('/login');
    };

    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    const isAdmin = role === 'admin' || role === 'manager';

    let user = null;
    if (token) {
        try {
            user = JSON.parse(atob(token.split('.')[1]));
        } catch (error) {
            console.error("Invalid token format", error);
        }
    }

    return (
        <nav className="navbar navbar-expand-lg navbar-dark bg-dark">
            <div className="container-fluid">
                <Link className="navbar-brand fw-bold d-flex align-items-center gap-2" to='/'>
                    <img src="/nalco logo.png" alt="NALCO company logo with white letters inside a rounded blue emblem on a dark navigation bar" height="36" />
                    
                </Link>

                <button
                    className="navbar-toggler"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#navbarSupportedContent"
                    aria-controls="navbarSupportedContent"
                    aria-expanded="false"
                    aria-label="Toggle navigation"
                >
                    <span className="navbar-toggler-icon"></span>
                </button>

                <div className="collapse navbar-collapse" id="navbarSupportedContent">
                    <ul className="navbar-nav me-auto mb-2 mb-lg-0 align-items-center">
    
                        {isAdmin && (
                            <li className="nav-item">
                                <Link className="nav-link" to="/admin-dashboard">
                                    Admin Dashboard
                                </Link>
                            </li>
                        )}
                        {role === 'employee' && (
                            <li className="nav-item">
                                <Link className="nav-link" to="/employee-dashboard">
                                    Employee Dashboard
                                </Link>
                            </li>
                        )}

                        {token && (isAdmin || role === 'employee') && (
                            <li className="nav-item">
                                <Link className="nav-link" to="/issues">
                                    {isAdmin ? 'Project Issues' : 'My Issues'}
                                </Link>
                            </li>
                        )}
                    </ul>

                    <div className="d-flex align-items-center gap-2">
                        {token ? (
                            <>
                                {user && (
                                    <span className="text-white me-3 mb-0 navbar-text">
                                        Welcome, <strong>{user.name}</strong>
                                    </span>
                                )}
                                <button className="btn btn-outline-danger btn-sm" onClick={handleLogout}>
                                    Logout
                                </button>
                            </>
                        ) : (
                            <>
                                <Link className="btn btn-outline-light btn-sm" to="/login">
                                    Login
                                </Link>
                                <Link className="btn btn-nalco btn-sm" to="/register">
                                    Register
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;