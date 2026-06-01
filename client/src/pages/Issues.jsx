import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';

const API_BASE = 'https://project-management-final-backend.onrender.com';

const Issues = () => {
    const role = localStorage.getItem('role') || 'user';
    const isAdmin = role === 'admin' || role === 'manager';

    const [issues, setIssues] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [projects, setProjects] = useState([]);
    const [projectsLoading, setProjectsLoading] = useState(true);
    const [projectsError, setProjectsError] = useState(null);
    const [newIssue, setNewIssue] = useState({
        title: '',
        description: '',
        severity: 'Low',
        project_id: ''
    });

    const getAuthHeaders = () => {
        const token = localStorage.getItem('token');
        return { Authorization: `Bearer ${token}` };
    };

    const fetchIssues = async () => {
        try {
            setError(null);
            const response = await axios.get(`${API_BASE}/issues/`, {
                headers: getAuthHeaders()
            });
            setIssues(response.data);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to load issues');
        } finally {
            setIsLoading(false);
        }
    };

    const fetchProjects = async () => {
        try {
            setProjectsError(null);
            setProjectsLoading(true);
            const endpoint = isAdmin ? `${API_BASE}/projects/` : `${API_BASE}/projects/my`;
            const response = await axios.get(endpoint, {
                headers: getAuthHeaders()
            });
            setProjects(response.data.map((project) => ({
                id: project.id,
                title: project.title || project.name || `Project ${project.id}`
            })));
        } catch (err) {
            setProjectsError(err.response?.data?.detail || 'Failed to load projects');
        } finally {
            setProjectsLoading(false);
        }
    };

    useEffect(() => {
        fetchIssues();
        fetchProjects();
    }, []);

    useEffect(() => {
        if (!isAdmin && projects.length > 0 && !newIssue.project_id) {
            setNewIssue((prev) => ({ ...prev, project_id: projects[0].id }));
        }
    }, [isAdmin, projects, newIssue.project_id]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setNewIssue({ ...newIssue, [name]: value });
    };

    const handleCreateIssue = async (e) => {
        e.preventDefault();
        if (!newIssue.title || !newIssue.description || !newIssue.project_id) return;

        try {
            await axios.post(`${API_BASE}/issues/`, newIssue, {
                headers: getAuthHeaders()
            });
            setNewIssue({ title: '', description: '', severity: 'Low', project_id: '' });
            setShowModal(false);
            await fetchIssues();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to create issue');
        }
    };

    const handleResolve = async (id) => {
        try {
            await axios.patch(`${API_BASE}/issues/${id}/resolve`, null, {
                headers: getAuthHeaders()
            });
            await fetchIssues();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to resolve issue');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this resolved issue permanently?')) return;

        try {
            await axios.delete(`${API_BASE}/issues/${id}`, {
                headers: getAuthHeaders()
            });
            await fetchIssues();
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to delete issue');
        }
    };

    const getSeverityBadge = (severity) => {
        switch (severity) {
            case 'High': return 'bg-danger';
            case 'Medium': return 'bg-warning text-dark';
            case 'Low': return 'bg-info text-dark';
            default: return 'bg-secondary';
        }
    };

    const formatStatus = (status) => {
        return status === 'resolved' ? 'Resolved' : 'Open';
    };

    const isResolved = (issue) => issue.status === 'resolved';

    return (
        <div className="bg-light min-vh-100">
            <Navbar />

            <div className="container py-5">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h2 className="fw-bold mb-0">{isAdmin ? 'Project Issues' : 'My Issues'}</h2>
                    <button className="btn btn-primary" style={{backgroundColor:'brown'}} onClick={() => setShowModal(true)}>
                        + Create Issue
                    </button>
                </div>

                {isLoading && (
                    <p className="text-muted">Loading issues...</p>
                )}

                {error && (
                    <div className="alert alert-danger">{error}</div>
                )}

                {!isLoading && !error && (
                    <div className="row">
                        {issues.length === 0 ? (
                            <p className="text-muted">No issues found. Create an issue to broadcast others!</p>
                        ) : (
                            issues.map((issue) => (
                                <div key={issue.id} className="col-md-6 col-lg-4 mb-4">
                                    <div className="card h-100 shadow-sm border-0">
                                        <div className="card-body">
                                            <div className="d-flex justify-content-between mb-2">
                                                <span className={`badge ${getSeverityBadge(issue.severity)}`}>
                                                    {issue.severity} Severity
                                                </span>
                                                <span className={`badge ${!isResolved(issue) ? 'bg-secondary' : 'bg-success'}`}>
                                                    {formatStatus(issue.status)}
                                                </span>
                                            </div>
                                            <h5 className="card-title">{issue.title}</h5>
                                            {issue.project?.title || issue.project_title ? (
                                                <p className="text-muted mb-2">
                                                    <strong>Project:</strong> {issue.project?.title || issue.project_title}
                                                </p>
                                            ) : null}
                                            <p className="card-text text-muted">{issue.description}</p>
                                            <small className="text-muted">
                                                Reported by: {issue.created_by_name}
                                            </small>
                                        </div>

                                        {isAdmin && (
                                            <div className="card-footer bg-white border-top-0 d-flex gap-2">
                                                {!isResolved(issue) && (
                                                    <button
                                                        className="btn btn-sm btn-outline-success w-50"
                                                        onClick={() => handleResolve(issue.id)}
                                                    >
                                                        Mark Resolved
                                                    </button>
                                                )}
                                                {isResolved(issue) && (
                                                    <button
                                                        className="btn btn-sm btn-outline-danger flex-grow-1"
                                                        onClick={() => handleDelete(issue.id)}
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {showModal && (
                    <div className="modal d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                        <div className="modal-dialog modal-dialog-centered">
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5 className="modal-title">Create New Issue</h5>
                                    <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
                                </div>
                                <form onSubmit={handleCreateIssue}>
                                    <div className="modal-body">
                                        <div className="mb-3">
                                            <label className="form-label fw-bold">Title</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                name="title"
                                                value={newIssue.title}
                                                onChange={handleInputChange}
                                                required
                                            />
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label fw-bold">Project</label>
                                            <select
                                                className="form-select"
                                                name="project_id"
                                                value={newIssue.project_id}
                                                onChange={handleInputChange}
                                                required
                                                disabled={projectsLoading || projects.length === 0}
                                            >
                                                <option value="">
                                                    {projectsLoading ? 'Loading projects...' : projects.length === 0 ? 'No projects available' : 'Select a project'}
                                                </option>
                                                {projects.map((project) => (
                                                    <option key={project.id} value={project.id}>
                                                        {project.title}
                                                    </option>
                                                ))}
                                            </select>
                                            {projectsError && <div className="form-text text-danger">{projectsError}</div>}
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label fw-bold">Description</label>
                                            <textarea
                                                className="form-control"
                                                rows="3"
                                                name="description"
                                                value={newIssue.description}
                                                onChange={handleInputChange}
                                                required
                                            ></textarea>
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label fw-bold">Severity</label>
                                            <select
                                                className="form-select"
                                                name="severity"
                                                value={newIssue.severity}
                                                onChange={handleInputChange}
                                            >
                                                <option value="Low">Low</option>
                                                <option value="Medium">Medium</option>
                                                <option value="High">High</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="modal-footer">
                                        <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                            Cancel
                                        </button>
                                        <button type="submit" className="btn btn-primary">Submit Issue</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Issues;
