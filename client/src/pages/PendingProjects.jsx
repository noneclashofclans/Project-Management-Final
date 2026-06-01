import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';

const PendingProjects = () => {
    const navigate = useNavigate();

    const [pendingProjects, setPendingProjects] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchPendingProjects = async () => {
            try {
                const token = localStorage.getItem('token');

                const response = await axios.get('https://project-management-final-backend.onrender.com/projects/', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                const filteredProjects = response.data.filter(
                    (project) => project.status === 'pending'
                );

                const formattedProjects = filteredProjects.map((project) => ({
                    id: project.id,
                    title: project.title,
                    snippet: project.description,
                    leader: `User ${project.created_by}`,
                    date: new Date(project.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                }));

                setPendingProjects(formattedProjects);
            } catch (err) {
                setError(err.response?.data?.detail || err.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchPendingProjects();
    }, []);

    return (
        <div className="bg-light min-vh-100">
            <Navbar />
            
            <div className="container py-4">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h2 className="fw-bold text-dark">Pending Projects</h2>
                    <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate(-1)}>
                        &larr; Back to Dashboard
                    </button>
                </div>

                <div className="card shadow-sm border-0">
                    <div className="card-header bg-white border-bottom-0 py-3">
                        <div className="d-flex text-muted small fw-bold px-2">
                            <div style={{ width: '15%' }}>Leader</div>
                            <div className="flex-grow-1">Project Details</div>
                            <div style={{ width: '10%', textAlign: 'right' }}>Date</div>
                        </div>
                    </div>
                    
                    <div className="list-group list-group-flush rounded-bottom">
                        {isLoading && (
                            <div className="p-5 text-center text-muted">
                                <h5>Loading projects...</h5>
                            </div>
                        )}

                        {error && (
                            <div className="p-5 text-center text-danger">
                                <h5>{error}</h5>
                            </div>
                        )}

                        {!isLoading && !error && pendingProjects.length === 0 ? (
                            <div className="p-5 text-center text-muted">
                                <h5>No pending projects. Great job!</h5>
                            </div>
                        ) : (
                            !isLoading && pendingProjects.map((project) => (
                                <button 
                                    key={project.id} 
                                    className="list-group-item list-group-item-action py-3 px-4 border-bottom border-light"
                                    onClick={() => navigate(`/project/${project.id}`)}
                                >
                                    <div className="d-flex align-items-center">
                                        <div className="me-3">
                                            <span className="p-2 rounded-circle bg-warning d-inline-block"></span>
                                        </div>
                                        <div style={{ width: '15%' }} className="fw-semibold text-dark text-truncate pe-3">
                                            {project.leader}
                                        </div>
                                        <div className="flex-grow-1 text-truncate pe-3">
                                            <span className="fw-bold text-dark me-2">{project.title}</span>
                                            <span className="text-muted small">- {project.snippet}</span>
                                        </div>
                                        <div style={{ width: '10%', textAlign: 'right' }} className="text-muted small fw-semibold text-nowrap">
                                            {project.date}
                                        </div>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PendingProjects; 