import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';

const API = 'https://project-management-final-backend.onrender.com';

const isCompleted = (status) => (status || '').toLowerCase() === 'completed';

const getLoggedInUserId = () => {
    try {
        const stored = JSON.parse(localStorage.getItem('user') || '{}');
        if (stored.id != null) return Number(stored.id);
    } catch {
        /* ignore */
    }
    try {
        const token = localStorage.getItem('token');
        if (token) return Number(JSON.parse(atob(token.split('.')[1])).id);
    } catch {
        /* ignore */
    }
    return null;
};

const isMySubtask = (assignedTo, userId) =>
    userId != null && Number(assignedTo) === Number(userId);

const EmployeeDashboard = () => {
    const [projects, setProjects] = useState([]);
    const [activeTask, setActiveTask] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [completingId, setCompletingId] = useState(null);
    const [userId] = useState(() => getLoggedInUserId());

    const getHeaders = () => ({
        Authorization: `Bearer ${localStorage.getItem('token')}`
    });

    const fetchProjects = useCallback(async () => {
        try {
            setError(null);
            const response = await axios.get(`${API}/projects/my`, { headers: getHeaders() });

            const formatted = response.data.map((project) => ({
                id: project.id,
                title: project.title,
                desc: project.description,
                priority: project.priority || 'medium',
                progress: project.progress || 0,
                status: project.status,
                start: project.start_date
                    ? new Date(project.start_date).toLocaleDateString()
                    : 'N/A',
                end: project.end_date
                    ? new Date(project.end_date).toLocaleDateString()
                    : 'N/A',
                teamName: project.team?.name || 'Unassigned',
                leaderName: project.team?.leader_name || 'N/A',
                subtasks: (project.subtasks || []).map((st) => ({
                    id: st.id,
                    title: st.title,
                    description: st.description || '',
                    assigneeName: st.assignee_name || `User ${st.assigned_to}`,
                    assignedTo: st.assigned_to,
                    status: st.status
                }))
            }));

            setProjects(formatted);
        } catch (err) {
            setError(err.response?.data?.detail || err.message);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProjects();
        const interval = setInterval(fetchProjects, 10000);
        return () => clearInterval(interval);
    }, [fetchProjects]);

    const handleCompleteSubtask = async (subtaskId) => {
        setCompletingId(subtaskId);
        try {
            const res = await axios.patch(
                `${API}/subtasks/${subtaskId}/complete`,
                null,
                { headers: getHeaders() }
            );

            const toggledStatus = res.data.status || 'completed';

            if (res.data.project_completed) {
                alert('All subtasks are done! The admin has been notified.');
            }

            setProjects((currentProjects) => currentProjects.map((project) => {
                const newSubtasks = project.subtasks.map((st) =>
                    st.id === subtaskId ? { ...st, status: toggledStatus } : st
                );
                const total = newSubtasks.length;
                const completedCount = newSubtasks.filter((st) => isCompleted(st.status)).length;
                const progress = total ? Math.round((completedCount / total) * 100) : project.progress;
                return {
                    ...project,
                    subtasks: newSubtasks,
                    progress
                };
            }));

            await fetchProjects();
            setActiveTask(null);
        } catch (err) {
            alert(err.response?.data?.detail || 'Failed to update subtask');
        } finally {
            setCompletingId(null);
        }
    };

    const getPriorityColor = (priority) => {
        switch (priority?.toLowerCase()) {
            case 'high': return 'bg-danger';
            case 'medium': return 'bg-warning text-dark';
            default: return 'bg-info text-dark';
        }
    };

    const getProgressBarClass = (progress) => {
        if (progress >= 100) return 'bg-success';
        if (progress >= 50) return 'bg-primary';
        return 'bg-warning';
    };

    return (
        <div className="bg-light min-vh-100">
            <Navbar />
            <div className="container py-5">
                <div className="d-flex justify-content-between align-items-center mb-5">
                    <h1 className="fw-bold m-0">My Assigned Tasks</h1>
                    <span className="text-muted">{projects.length} Active Projects</span>
                </div>

                {isLoading && (
                    <div className="p-5 text-center bg-white rounded-3 shadow-sm">
                        <h4 className="text-muted">Loading your tasks...</h4>
                    </div>
                )}

                {error && (
                    <div className="p-5 text-center bg-white rounded-3 shadow-sm">
                        <h4 className="text-danger">{error}</h4>
                    </div>
                )}

                {!userId && !isLoading && (
                    <div className="alert alert-warning">
                        Session expired or user not found. Please log out and log in again to update subtasks.
                    </div>
                )}

                {!isLoading && !error && projects.length === 0 && (
                    <div className="p-5 text-center bg-white rounded-3 shadow-sm">
                        <h4 className="text-muted">No projects assigned to your team yet.</h4>
                    </div>
                )}

                {!isLoading && !error && projects.map((project) => (
                    <div key={project.id} className="border-0 shadow-sm rounded-3 p-4 mb-5 bg-white">
                        <div className="d-flex justify-content-between align-items-start mb-3">
                            <div>
                                <h2 className="fw-bold mb-1">{project.title}</h2>
                                <p className="text-muted mb-1">{project.desc}</p>
                                <small className="text-muted">
                                    Team: <strong>{project.teamName}</strong> · Leader: {project.leaderName}
                                </small>
                            </div>
                            <span className={`badge ${getPriorityColor(project.priority)} rounded-pill px-3 py-2`}>
                                {project.priority?.toUpperCase()} PRIORITY
                            </span>
                        </div>

                        <div className="mb-4">
                            <div className="d-flex justify-content-between mb-2">
                                <span className="small fw-semibold text-muted">Project Progress</span>
                                <span className="small fw-bold">{project.progress}%</span>
                            </div>
                            <div className="progress" style={{ height: '14px' }}>
                                <div
                                    className={`progress-bar progress-bar-striped ${getProgressBarClass(project.progress)}`}
                                    role="progressbar"
                                    style={{ width: `${project.progress}%` }}
                                    aria-valuenow={project.progress}
                                    aria-valuemin="0"
                                    aria-valuemax="100"
                                />
                            </div>
                            {project.progress >= 100 && (
                                <p className="text-success small fw-semibold mt-2 mb-0">
                                    Project complete — admin has been notified.
                                </p>
                            )}
                        </div>

                        <div className="d-flex gap-4 p-3 bg-light rounded-3 mb-4">
                            <div className="small"><strong>Start:</strong> {project.start}</div>
                            <div className="small"><strong>Deadline:</strong> {project.end}</div>
                        </div>

                        <h5 className="mb-3 text-uppercase small fw-bold text-muted">Subtasks</h5>
                        <div className="list-group list-group-flush">
                            {project.subtasks.map((st) => {
                                const mine = isMySubtask(st.assignedTo, userId);
                                const done = isCompleted(st.status);
                                const isSaving = completingId === st.id;
                                const canToggle = !isSaving;

                                return (
                                    <div
                                        key={st.id}
                                        className="list-group-item d-flex align-items-center gap-3 bg-transparent px-0 py-3"
                                    >
                                        <div className="form-check mb-0 flex-shrink-0" style={{ minWidth: '1.5rem' }}>
                                            <input
                                                type="checkbox"
                                                className="form-check-input"
                                                id={`subtask-${st.id}`}
                                                style={{ width: '1.25rem', height: '1.25rem', cursor: canToggle ? 'pointer' : 'not-allowed' }}
                                                checked={done}
                                                disabled={!canToggle}
                                                onChange={() => handleCompleteSubtask(st.id)}
                                            />
                                        </div>
                                        <label
                                            htmlFor={canToggle ? `subtask-${st.id}` : undefined}
                                            className={`flex-grow-1 min-w-0 mb-0 ${canToggle ? 'cursor-pointer' : ''}`}
                                        >
                                            <span
                                                className={`fw-medium d-block ${done ? 'text-decoration-line-through text-muted' : ''}`}
                                            >
                                                {st.title}
                                            </span>
                                            <small className="text-muted">
                                                {st.assigneeName}
                                                {mine && ' (You)'}
                                                {!mine && ' — assigned to teammate'}
                                            </small>
                                        </label>
                                        <div className="d-flex align-items-center gap-2 flex-shrink-0">
                                            {isSaving && (
                                                <span className="small text-muted">Saving...</span>
                                            )}
                                            <span className={`badge rounded-pill ${done ? 'bg-success' : 'bg-secondary'}`}>
                                                {done ? 'Completed' : 'Pending'}
                                            </span>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-dark"
                                                onClick={() => setActiveTask({ ...st, projectTitle: project.title, projectDesc: project.desc })}
                                            >
                                                Details
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                            {project.subtasks.length === 0 && (
                                <p className="text-muted small">No subtasks for this project.</p>
                            )}
                        </div>
                    </div>
                ))}

                {activeTask && (
                    <div
                        className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
                        style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', zIndex: 1050 }}
                        onClick={() => setActiveTask(null)}
                    >
                        <div
                            className="bg-white p-4 rounded-4 shadow-lg border-0"
                            style={{ width: '480px', maxWidth: '90%' }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="d-flex justify-content-between align-items-start mb-3">
                                <div>
                                    <h3 className="fw-bold mb-1 text-dark">Task Details</h3>
                                    <p className="text-muted small mb-0">Project: <strong>{activeTask.projectTitle}</strong></p>
                                </div>
                                <button 
                                    type="button" 
                                    className="btn-close shadow-none" 
                                    aria-label="Close"
                                    onClick={() => setActiveTask(null)}
                                ></button>
                            </div>

                            <hr className="my-3 text-muted" />

                            <div className="mb-3">
                                <h6 className="text-uppercase small fw-bold text-muted mb-1">Task Title</h6>
                                <p className="fw-semibold text-dark fs-5 mb-0">{activeTask.title}</p>
                            </div>

                            <div className="mb-3">
                                <h6 className="text-uppercase small fw-bold text-muted mb-1">Description</h6>
                                <p className="text-secondary mb-0 bg-light p-3 rounded-3 border border-light-subtle" style={{ whiteSpace: 'pre-wrap', fontSize: '0.95rem' }}>
                                    {activeTask.projectDesc || "No description provided for this project."}
                                </p>
                            </div>

                            {activeTask.description && activeTask.description !== 'Assigned via admin dashboard' && (
                                <div className="mb-3">
                                    <h6 className="text-uppercase small fw-bold text-muted mb-1">Subtask Notes</h6>
                                    <p className="text-secondary mb-0 bg-light p-3 rounded-3 border border-light-subtle" style={{ whiteSpace: 'pre-wrap', fontSize: '0.95rem' }}>
                                        {activeTask.description}
                                    </p>
                                </div>
                            )}

                            <div className="row g-3 mb-4">
                                <div className="col-6">
                                    <h6 className="text-uppercase small fw-bold text-muted mb-1">Assignee</h6>
                                    <div className="d-flex align-items-center gap-2">
                                        <div className="bg-primary-subtle text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold text-uppercase" style={{ width: '32px', height: '32px', fontSize: '0.85rem' }}>
                                            {activeTask.assigneeName ? activeTask.assigneeName.substring(0, 2) : 'U'}
                                        </div>
                                        <span className="text-dark fw-medium">{activeTask.assigneeName}</span>
                                    </div>
                                </div>
                                <div className="col-6">
                                    <h6 className="text-uppercase small fw-bold text-muted mb-1">Status</h6>
                                    <div>
                                        <span className={`badge rounded-pill px-3 py-2 ${isCompleted(activeTask.status) ? 'bg-success' : 'bg-secondary'}`} style={{ fontSize: '0.85rem' }}>
                                            {isCompleted(activeTask.status) ? 'Completed' : 'Pending'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <button className="btn btn-dark w-100 py-2 rounded-3 fw-semibold shadow-sm" onClick={() => setActiveTask(null)}>
                                Close
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default EmployeeDashboard;
