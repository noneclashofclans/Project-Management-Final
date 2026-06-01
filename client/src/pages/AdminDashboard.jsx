import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import axios from 'axios';

const API = 'https://project-management-final-backend.onrender.com';

const getRoleFromToken = () => {
    try {
        const token = localStorage.getItem('token');
        if (!token) return localStorage.getItem('role');
        return JSON.parse(atob(token.split('.')[1])).role;
    } catch {
        return localStorage.getItem('role');
    }
};

const isAdminRole = (role) => role === 'admin' || role === 'manager';

const getInitials = (name) =>
    (name || '?')
        .split(' ')
        .filter(Boolean)
        .map((part) => part[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

const avatarColors = [
    '#4f46e5', '#0891b2', '#059669', '#d97706', '#dc2626', '#7c3aed', '#db2777',
];

const getAvatarColor = (id) => avatarColors[Number(id) % avatarColors.length];

const AdminDashboard = () => {
    const [project, setProject] = useState({
        title: '',
        desc: '',
        start: '',
        end: '',
        priority: 'low'
    });

    const [team, setTeam] = useState({
        name: '',
        leaderId: '',
        memberIds: []
    });

    const [employees, setEmployees] = useState([]);
    const [employeesLoading, setEmployeesLoading] = useState(true);
    const [subtasks, setSubtasks] = useState([{ title: '', assigned_to: '' }]);
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0 });
    const [notifications, setNotifications] = useState([]);
    const [employeeSearch, setEmployeeSearch] = useState('');

    const navigate = useNavigate();
    const tokenRole = useMemo(() => getRoleFromToken(), []);

    const getHeaders = () => ({
        Authorization: `Bearer ${localStorage.getItem('token')}`
    });

    const fetchEmployees = useCallback(async () => {
        try {
            setEmployeesLoading(true);
            const res = await axios.get(`${API}/users/employees`, { headers: getHeaders() });
            setEmployees(res.data);
        } catch (error) {
            console.error('Error loading employees:', error);
        } finally {
            setEmployeesLoading(false);
        }
    }, []);

    const fetchNotifications = useCallback(async () => {
        if (!isAdminRole(tokenRole)) return;

        try {
            const res = await axios.get(`${API}/notifications/`, { headers: getHeaders() });
            setNotifications(res.data);
        } catch (err) {
            if (err.response?.status !== 403) {
                console.error('Failed to load notifications', err);
            }
        }
    }, [tokenRole]);

    useEffect(() => {

        const fetchStats = async () => {
            try {
                const statsRes = await axios.get(`${API}/projects/stats`, { headers: getHeaders() });
                setStats(statsRes.data);
            } catch (error) {
                console.error('Error loading stats:', error);
            }
        };

        fetchStats();
        fetchEmployees();
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 15000);
        return () => clearInterval(interval);
    }, [navigate, tokenRole, fetchEmployees, fetchNotifications]);

    const toggleMember = (employeeId) => {
        const id = Number(employeeId);
        setTeam((prev) => {
            const exists = prev.memberIds.includes(id);
            const memberIds = exists
                ? prev.memberIds.filter((m) => m !== id)
                : [...prev.memberIds, id];

            const leaderStillValid = memberIds.includes(Number(prev.leaderId));
            return {
                ...prev,
                memberIds,
                leaderId: leaderStillValid ? prev.leaderId : ''
            };
        });
    };

    const selectedMembers = employees.filter((emp) => team.memberIds.includes(emp.id));

    const filteredEmployees = employees.filter((emp) => {
        const query = employeeSearch.trim().toLowerCase();
        if (!query) return true;
        return (
            emp.name.toLowerCase().includes(query) ||
            emp.email.toLowerCase().includes(query)
        );
    });

    const selectAllFiltered = () => {
        const ids = filteredEmployees.map((emp) => emp.id);
        setTeam((prev) => {
            const merged = [...new Set([...prev.memberIds, ...ids])];
            const leaderStillValid = merged.includes(Number(prev.leaderId));
            return {
                ...prev,
                memberIds: merged,
                leaderId: leaderStillValid ? prev.leaderId : '',
            };
        });
    };

    const clearSelection = () => {
        setTeam((prev) => ({ ...prev, memberIds: [], leaderId: '' }));
    };

    const membersPicked = team.memberIds.length > 0;
    const leaderSelected = Boolean(team.leaderId);
    const teamReady = Boolean(team.name.trim()) && membersPicked && leaderSelected;

    const addSubtask = () => {
        setSubtasks([...subtasks, { title: '', assigned_to: '' }]);
    };

    const handleSubtaskChange = (index, field, value) => {
        const updated = [...subtasks];
        updated[index][field] = value;
        setSubtasks(updated);
    };

    const handlePublish = async () => {
        if (!project.title || !project.start || !project.end) {
            alert('Please fill out the Project Title, Start Date, and End Date.');
            return;
        }
        if (!teamReady) {
            alert('Complete team setup: name, members, and leader before publishing.');
            return;
        }

        const memberIds = [...new Set([...team.memberIds, Number(team.leaderId)])];
        const validSubtasks = subtasks
            .filter((t) => t.title.trim() !== '')
            .map((t) => ({
                title: t.title,
                description: 'Assigned via admin dashboard',
                assigned_to: parseInt(t.assigned_to, 10)
            }));

        if (validSubtasks.length === 0) {
            alert('Add at least one subtask assigned to a team member.');
            return;
        }

        if (validSubtasks.some((t) => !memberIds.includes(t.assigned_to))) {
            alert('Each subtask must be assigned to a team member.');
            return;
        }

        try {
            const payload = {
                title: project.title,
                description: project.desc,
                start_date: project.start,
                end_date: project.end,
                priority: project.priority,
                team: {
                    name: team.name,
                    leader_id: Number(team.leaderId),
                    member_ids: memberIds
                },
                subtasks: validSubtasks
            };

            await axios.post(`${API}/projects/`, payload, { headers: getHeaders() });
            setShowConfirmation(true);
            setTimeout(() => navigate('/admin-history'), 2000);
        } catch (error) {
            alert(error.response?.data?.detail || 'Failed to publish project');
        }
    };

    const unreadNotifications = notifications.filter((n) => !n.is_read);

    const markNotificationRead = async (id) => {
        try {
            await axios.patch(`${API}/notifications/${id}/read`, null, { headers: getHeaders() });
            fetchNotifications();
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div>
            <Navbar />

            <div className="container py-5">
                {unreadNotifications.length > 0 && (
                    <div className="alert alert-success border-0 shadow-sm rounded-3 mb-4">
                        <h5 className="alert-heading fw-bold mb-2">Project completed</h5>
                        {unreadNotifications.map((n) => (
                            <div key={n.id} className="d-flex justify-content-between align-items-center mb-2">
                                <span>{n.message}</span>
                                <button
                                    className="btn btn-sm btn-outline-success"
                                    onClick={() => markNotificationRead(n.id)}
                                >
                                    Dismiss
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {showConfirmation ? (
                    <div className="alert alert-success border-0 shadow-sm rounded-3 text-center py-5">
                        <h4 className="alert-heading fw-bold">Project Published Successfully!</h4>
                        <p className="mb-0">Team created and subtasks assigned. Redirecting...</p>
                    </div>
                ) : (
                    <>
                        <h1 className="mb-4 fw-bold">Admin Dashboard</h1>

                        <section className="mb-5">
                            <h4 className="mb-3 fw-bold text-secondary">Project Overview</h4>
                            <div className="row g-4">
                                <div className="col-md-4">
                                    <div
                                        className="card border-0 shadow-sm rounded-3 bg-primary text-white h-100 p-4 d-flex justify-content-center"
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => navigate('/total-projects')}
                                    >
                                        <h6 className="text-uppercase fw-semibold mb-2 opacity-75">Total Projects</h6>
                                        <h2 className="display-4 fw-bold mb-0">{stats.total}</h2>
                                    </div>
                                </div>
                                <div className="col-md-4">
                                    <div
                                        className="card border-0 shadow-sm rounded-3 bg-success text-white h-100 p-4 d-flex justify-content-center"
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => navigate('/completed')}
                                    >
                                        <h6 className="text-uppercase fw-semibold mb-2 opacity-75">Completed</h6>
                                        <h2 className="display-4 fw-bold mb-0">{stats.completed}</h2>
                                    </div>
                                </div>
                                <div className="col-md-4">
                                    <div
                                        className="card border-0 shadow-sm rounded-3 bg-warning text-dark h-100 p-4 d-flex justify-content-center"
                                        style={{ cursor: 'pointer' }}
                                        onClick={() => navigate('/pending')}
                                    >
                                        <h6 className="text-uppercase fw-semibold mb-2 opacity-75">Pending</h6>
                                        <h2 className="display-4 fw-bold mb-0">{stats.pending}</h2>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="card border-0 shadow-sm rounded-3 p-4 mb-4">
                            <h4 className="mb-4 fw-bold">Create New Project</h4>
                            <div className="row g-3">
                                <div className="col-12">
                                    <label className="form-label text-muted">Project Title</label>
                                    <input
                                        type="text"
                                        className="form-control form-control-lg"
                                        placeholder="Enter title"
                                        onChange={(e) => setProject({ ...project, title: e.target.value })}
                                    />
                                </div>
                                <div className="col-12">
                                    <label className="form-label text-muted">Description</label>
                                    <textarea
                                        className="form-control form-control-lg"
                                        placeholder="Describe the project goals"
                                        onChange={(e) => setProject({ ...project, desc: e.target.value })}
                                    />
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label text-muted">Start Date</label>
                                    <input
                                        type="date"
                                        className="form-control form-control-lg"
                                        onChange={(e) => setProject({ ...project, start: e.target.value })}
                                    />
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label text-muted">End Date</label>
                                    <input
                                        type="date"
                                        className="form-control form-control-lg"
                                        onChange={(e) => setProject({ ...project, end: e.target.value })}
                                    />
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label text-muted">Priority</label>
                                    <select
                                        className="form-select form-select-lg"
                                        onChange={(e) => setProject({ ...project, priority: e.target.value })}
                                    >
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                </div>
                            </div>
                        </section>

                        <section className="card border-0 shadow-sm rounded-4 overflow-hidden mb-4">
                            <div className="bg-dark text-white px-4 py-4">
                                <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                                    <div>
                                        <h4 className="mb-1 fw-bold">Build Team</h4>
                                        <p className="mb-0 opacity-75 small">
                                            Add registered employees, assign a leader, and prepare your project team.
                                        </p>
                                    </div>
                                    <span className="badge bg-light text-dark px-3 py-2 rounded-pill">
                                        {employees.length} registered {employees.length === 1 ? 'employee' : 'employees'}
                                    </span>
                                </div>
                            </div>

                            <div className="p-4">
                                <div className="row g-2 mb-4">
                                    {[
                                        { step: 1, label: 'Name team', done: Boolean(team.name.trim()) },
                                        { step: 2, label: 'Select members', done: membersPicked },
                                        { step: 3, label: 'Choose leader', done: leaderSelected },
                                    ].map(({ step, label, done }) => (
                                        <div key={step} className="col-md-4">
                                            <div className={`d-flex align-items-center gap-2 p-3 rounded-3 border ${done ? 'border-success bg-success-subtle' : 'border-light bg-light'}`}>
                                                <span className={`rounded-circle d-inline-flex align-items-center justify-content-center fw-bold small ${done ? 'bg-success text-white' : 'bg-white border text-muted'}`} style={{ width: 28, height: 28 }}>
                                                    {done ? '✓' : step}
                                                </span>
                                                <span className={`small fw-semibold ${done ? 'text-success' : 'text-muted'}`}>{label}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="mb-4">
                                    <label className="form-label text-muted fw-semibold">Team Name</label>
                                    <input
                                        type="text"
                                        className="form-control form-control-lg"
                                        placeholder="e.g. Product Launch Squad"
                                        value={team.name}
                                        onChange={(e) => setTeam({ ...team, name: e.target.value })}
                                    />
                                </div>

                                <div className="border rounded-4 p-3 p-md-4 bg-light-subtle" style={{ backgroundColor: '#f8f9fb' }}>
                                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                                        <div>
                                            <h5 className="fw-bold mb-1">Registered Employees</h5>
                                            <p className="text-muted small mb-0">
                                                {team.memberIds.length} of {employees.length} selected
                                            </p>
                                        </div>
                                        {employees.length > 0 && (
                                            <div className="d-flex gap-2">
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-primary"
                                                    onClick={selectAllFiltered}
                                                    disabled={filteredEmployees.length === 0}
                                                >
                                                    Select {employeeSearch ? 'filtered' : 'all'}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-secondary"
                                                    onClick={clearSelection}
                                                    disabled={!membersPicked}
                                                >
                                                    Clear
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {employees.length > 0 && (
                                        <div className="input-group mb-3">
                                            <span className="input-group-text bg-white border-end-0">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                                                    <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85zm-5.242 1.1a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11z" />
                                                </svg>
                                            </span>
                                            <input
                                                type="search"
                                                className="form-control border-start-0"
                                                placeholder="Search by name or email..."
                                                value={employeeSearch}
                                                onChange={(e) => setEmployeeSearch(e.target.value)}
                                            />
                                        </div>
                                    )}

                                    {employeesLoading ? (
                                        <div className="text-center py-5">
                                            <div className="spinner-border text-primary mb-3" role="status">
                                                <span className="visually-hidden">Loading...</span>
                                            </div>
                                            <p className="text-muted mb-0">Loading registered employees...</p>
                                        </div>
                                    ) : employees.length === 0 ? (
                                        <div className="text-center py-5 px-3 bg-white rounded-4 border border-dashed">
                                            <div className="display-6 mb-2">👥</div>
                                            <h6 className="fw-bold">No employees registered yet</h6>
                                            <p className="text-muted small mb-0 mx-auto" style={{ maxWidth: 420 }}>
                                                Ask team members to register with an Employee account. Once they log in, they will appear here for team assignment.
                                            </p>
                                        </div>
                                    ) : filteredEmployees.length === 0 ? (
                                        <div className="text-center py-4 bg-white rounded-4 border">
                                            <p className="text-muted mb-0">No employees match &ldquo;{employeeSearch}&rdquo;</p>
                                        </div>
                                    ) : (
                                        <div className="row g-3">
                                            {filteredEmployees.map((emp) => {
                                                const isSelected = team.memberIds.includes(emp.id);
                                                const isLeader = Number(team.leaderId) === emp.id;

                                                return (
                                                    <div key={emp.id} className="col-md-6 col-xl-4">
                                                        <button
                                                            type="button"
                                                            className={`w-100 text-start border-0 rounded-4 p-3 h-100 shadow-sm ${isSelected ? 'bg-primary text-white' : 'bg-white'}`}
                                                            style={{
                                                                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                                                                outline: isSelected ? '2px solid #0d6efd' : '1px solid #dee2e6',
                                                            }}
                                                            onClick={() => toggleMember(emp.id)}
                                                        >
                                                            <div className="d-flex align-items-center gap-3">
                                                                <div
                                                                    className="rounded-circle d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                                                                    style={{
                                                                        width: 48,
                                                                        height: 48,
                                                                        backgroundColor: isSelected ? 'rgba(255,255,255,0.2)' : getAvatarColor(emp.id),
                                                                        color: '#fff',
                                                                        fontSize: '0.95rem',
                                                                    }}
                                                                >
                                                                    {getInitials(emp.name)}
                                                                </div>
                                                                <div className="min-w-0 flex-grow-1">
                                                                    <div className="d-flex align-items-center gap-2 mb-1">
                                                                        <span className="fw-semibold text-truncate">{emp.name}</span>
                                                                        {isLeader && (
                                                                            <span className={`badge rounded-pill ${isSelected ? 'bg-warning text-dark' : 'bg-warning text-dark'}`}>
                                                                                Leader
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <div className={`small text-truncate ${isSelected ? 'opacity-75' : 'text-muted'}`}>
                                                                        {emp.email}
                                                                    </div>
                                                                </div>
                                                                <div className="flex-shrink-0">
                                                                    <span
                                                                        className={`d-inline-flex align-items-center justify-content-center rounded-circle border ${isSelected ? 'bg-white text-primary border-white' : 'bg-light text-muted border-secondary-subtle'}`}
                                                                        style={{ width: 24, height: 24, fontSize: '0.75rem' }}
                                                                    >
                                                                        {isSelected ? '✓' : ''}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                {membersPicked && (
                                    <div className="mt-4 pt-4 border-top">
                                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                            <div>
                                                <h5 className="fw-bold mb-1">Selected Team</h5>
                                                <p className="text-muted small mb-0">Tap a member below to set them as team leader</p>
                                            </div>
                                            <span className="badge bg-primary-subtle text-primary px-3 py-2 rounded-pill">
                                                {selectedMembers.length} member{selectedMembers.length !== 1 ? 's' : ''}
                                            </span>
                                        </div>

                                        <div className="d-flex flex-wrap gap-2 mb-4">
                                            {selectedMembers.map((emp) => (
                                                <button
                                                    key={emp.id}
                                                    type="button"
                                                    className={`btn rounded-pill d-inline-flex align-items-center gap-2 ${Number(team.leaderId) === emp.id ? 'btn-warning' : 'btn-outline-dark'}`}
                                                    onClick={() => setTeam({ ...team, leaderId: String(emp.id) })}
                                                >
                                                    <span
                                                        className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold"
                                                        style={{
                                                            width: 26,
                                                            height: 26,
                                                            backgroundColor: getAvatarColor(emp.id),
                                                            color: '#fff',
                                                            fontSize: '0.65rem',
                                                        }}
                                                    >
                                                        {getInitials(emp.name)}
                                                    </span>
                                                    {emp.name}
                                                    {Number(team.leaderId) === emp.id && (
                                                        <span className="badge bg-dark ms-1">Leader</span>
                                                    )}
                                                </button>
                                            ))}
                                        </div>

                                        {leaderSelected ? (
                                            <div className="alert alert-success border-0 rounded-3 mb-0 d-flex align-items-center gap-2">
                                                <span className="fw-bold">Team ready</span>
                                                <span className="text-muted">— assign subtasks below to publish your project.</span>
                                            </div>
                                        ) : (
                                            <div className="alert alert-warning border-0 rounded-3 mb-0">
                                                Select a team leader from the members above to continue.
                                            </div>
                                        )}
                                    </div>
                                )}

                                {!membersPicked && employees.length > 0 && (
                                    <p className="text-muted small mt-3 mb-0">
                                        Select at least one employee to build your team and choose a leader.
                                    </p>
                                )}
                            </div>
                        </section>

                       <section className="card border-0 shadow-sm rounded-3 p-4 border-start border-4 border-primary">

    <h4 className="mb-2 fw-bold">Assign Subtasks</h4>

    {!teamReady ? (
        <div className="alert alert-warning">
            Complete Team Setup First:
            <ul className="mb-0 mt-2">
                <li>Enter Team Name</li>
                <li>Select Team Members</li>
                <li>Select Team Leader</li>
            </ul>
        </div>
    ) : (
        <>
            <p className="text-muted small mb-4">
                Team <strong>{team.name}</strong> · Leader{" "}
                <strong>
                    {
                        selectedMembers.find(
                            (e) => e.id === Number(team.leaderId)
                        )?.name
                    }
                </strong>
            </p>

            {subtasks.map((task, index) => (
                <div key={index} className="row g-2 mb-3">

                    <div className="col-md-7">
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Subtask Name"
                            value={task.title}
                            onChange={(e) =>
                                handleSubtaskChange(
                                    index,
                                    "title",
                                    e.target.value
                                )
                            }
                        />
                    </div>

                    <div className="col-md-5">
                        <select
                            className="form-select"
                            value={task.assigned_to}
                            onChange={(e) =>
                                handleSubtaskChange(
                                    index,
                                    "assigned_to",
                                    e.target.value
                                )
                            }
                        >
                            <option value="">
                                Assign To
                            </option>

                            {selectedMembers.map((emp) => (
                                <option
                                    key={emp.id}
                                    value={emp.id}
                                >
                                    {emp.name}
                                </option>
                            ))}
                        </select>
                    </div>

                </div>
            ))}

            <button
                className="btn btn-outline-secondary mt-2 w-100"
                onClick={addSubtask}
            >
                + Add Subtask
            </button>
        </>
    )}
</section>


                        <button
                            className="btn btn-dark btn-lg w-100 mt-4 py-3 fw-bold shadow-sm"
                            onClick={handlePublish}
                            disabled={!teamReady}
                        >
                            {teamReady ? 'Publish Project' : 'Complete team setup to publish'}
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default AdminDashboard;
