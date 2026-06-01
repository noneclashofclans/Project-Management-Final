import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';

const API = 'https://project-management-final-backend.onrender.com';

const getPriorityBadge = (priority) => {
    switch ((priority || '').toLowerCase()) {
        case 'high': return 'bg-danger';
        case 'medium': return 'bg-warning text-dark';
        default: return 'bg-info text-dark';
    }
};

const getStatusBadge = (status) => {
    return (status || '').toLowerCase() === 'completed' ? 'bg-success' : 'bg-secondary';
};

const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const ProjectDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [project, setProject] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchProject = async () => {
            try {
                setError(null);
                const token = localStorage.getItem('token');
                const response = await axios.get(`${API}/projects/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setProject(response.data);
            } catch (err) {
                setError(err.response?.data?.detail || 'Failed to load project details');
            } finally {
                setIsLoading(false);
            }
        };

        fetchProject();
    }, [id]);

    return (
        <div className="bg-light min-vh-100">
            <Navbar />

            <div className="container py-4">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h2 className="fw-bold text-dark mb-0">Project Details</h2>
                    <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate(-1)}>
                        &larr; Go Back
                    </button>
                </div>

                {isLoading && (
                    <div className="card shadow-sm border-0 p-5 text-center">
                        <p className="text-muted mb-0">Loading project details...</p>
                    </div>
                )}

                {error && (
                    <div className="alert alert-danger">{error}</div>
                )}

                {!isLoading && !error && project && (
                    <>
                        <div className="card shadow-sm border-0 mb-4">
                            <div className="card-body p-4">
                                <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-3">
                                    <div>
                                        <p className="text-muted small mb-1">Project #{project.id}</p>
                                        <h3 className="fw-bold mb-2">{project.title}</h3>
                                        <p className="text-muted mb-0">{project.description || 'No description provided.'}</p>
                                    </div>
                                    <div className="d-flex gap-2 flex-wrap">
                                        <span className={`badge ${getPriorityBadge(project.priority)} rounded-pill px-3 py-2`}>
                                            {(project.priority || 'low').toUpperCase()} PRIORITY
                                        </span>
                                        <span className={`badge ${getStatusBadge(project.status)} rounded-pill px-3 py-2`}>
                                            {(project.status || 'pending').toUpperCase()}
                                        </span>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <div className="d-flex justify-content-between mb-2">
                                        <span className="small fw-semibold text-muted">Progress</span>
                                        <span className="small fw-bold">{project.progress ?? 0}%</span>
                                    </div>
                                    <div className="progress" style={{ height: '12px' }}>
                                        <div
                                            className="progress-bar bg-primary"
                                            role="progressbar"
                                            style={{ width: `${project.progress ?? 0}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="row g-3">
                                    <div className="col-md-4">
                                        <div className="p-3 bg-light rounded-3 h-100">
                                            <p className="small text-muted mb-1">Start Date</p>
                                            <p className="fw-semibold mb-0">{formatDate(project.start_date)}</p>
                                        </div>
                                    </div>
                                    <div className="col-md-4">
                                        <div className="p-3 bg-light rounded-3 h-100">
                                            <p className="small text-muted mb-1">End Date</p>
                                            <p className="fw-semibold mb-0">{formatDate(project.end_date)}</p>
                                        </div>
                                    </div>
                                    <div className="col-md-4">
                                        <div className="p-3 bg-light rounded-3 h-100">
                                            <p className="small text-muted mb-1">Subtasks</p>
                                            <p className="fw-semibold mb-0">{project.subtasks?.length ?? 0}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="row g-4">
                            <div className="col-lg-5">
                                <div className="card shadow-sm border-0 h-100">
                                    <div className="card-body p-4">
                                        <h5 className="fw-bold mb-3">Team</h5>
                                        {project.team ? (
                                            <>
                                                <p className="mb-2">
                                                    <span className="text-muted">Team Name:</span>{' '}
                                                    <strong>{project.team.name}</strong>
                                                </p>
                                                <p className="mb-3">
                                                    <span className="text-muted">Leader:</span>{' '}
                                                    <strong>{project.team.leader_name}</strong>
                                                </p>
                                                <p className="small text-uppercase fw-bold text-muted mb-2">Members</p>
                                                {project.team.members?.length > 0 ? (
                                                    <ul className="list-group list-group-flush">
                                                        {project.team.members.map((member) => (
                                                            <li
                                                                key={member.id}
                                                                className="list-group-item px-0 d-flex justify-content-between align-items-center"
                                                            >
                                                                <span>{member.name}</span>
                                                                <small className="text-muted">{member.email}</small>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <p className="text-muted small mb-0">No team members listed.</p>
                                                )}
                                            </>
                                        ) : (
                                            <p className="text-muted mb-0">No team assigned to this project.</p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="col-lg-7">
                                <div className="card shadow-sm border-0 h-100">
                                    <div className="card-body p-4">
                                        <h5 className="fw-bold mb-3">Subtasks</h5>
                                        {project.subtasks?.length > 0 ? (
                                            <div className="list-group list-group-flush">
                                                {project.subtasks.map((subtask) => (
                                                    <div key={subtask.id} className="list-group-item px-0 py-3">
                                                        <div className="d-flex justify-content-between align-items-start gap-3">
                                                            <div>
                                                                <p className="fw-semibold mb-1">{subtask.title}</p>
                                                                <p className="text-muted small mb-1">
                                                                    {subtask.description || 'No description'}
                                                                </p>
                                                                <small className="text-muted">
                                                                    Assigned to: <strong>{subtask.assignee_name || 'Unassigned'}</strong>
                                                                </small>
                                                            </div>
                                                            <span className={`badge ${getStatusBadge(subtask.status)} rounded-pill`}>
                                                                {(subtask.status || 'pending').toUpperCase()}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-muted mb-0">No subtasks for this project.</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default ProjectDetails;
