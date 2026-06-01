import React from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';

const NALCO_MAROON = '#992211';

const Landing = () => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    const navigate = useNavigate();

    const isLoggedIn = Boolean(token);
    const isAdmin = role === 'admin' || role === 'manager';

    const handlePrimaryAction = () => {
        if (isLoggedIn) {
            navigate(isAdmin ? '/admin-dashboard' : '/employee-dashboard');
        } else {
            navigate('/login');
        }
    };

    return (
        <div className="bg-light d-flex flex-column min-vh-100">
            <Navbar />

            <header className="text-white d-flex align-items-center" style={{ minHeight: '77vh', background: `linear-gradient(135deg, ${NALCO_MAROON} 0%, #5c1410 100%)` }}>
                <div className="container py-5 text-center">
                    <img
                        src="/nalco logo.png"
                        alt="NALCO"
                        height="72"
                        className="d-block mx-auto mb-4"
                    />
                    <h1 className="display-5 fw-bold mb-4">
                        Project Management Software
                    </h1>
                    <button
                        className="btn btn-light btn-lg px-4 fw-semibold"
                        onClick={handlePrimaryAction}
                    >
                        {isLoggedIn ? 'Go to Dashboard' : 'Employee / Manager Login'}
                    </button>
                </div>
            </header>

            <footer className="mt-auto text-white py-4" style={{ backgroundColor: '#1a1a1a' }}>
                <div className="container text-center">
                    <p className="fw-semibold mb-1">National Aluminium Company Limited (NALCO)</p>
                    <p className="small opacity-75 mb-0">
                        P&amp;T Division, Bhubaneswar — Internal Employee Portal
                    </p>
                </div>
            </footer>
        </div>
    );
};

export default Landing;
