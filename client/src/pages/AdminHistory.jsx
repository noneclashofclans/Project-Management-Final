import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';


const AdminHistory = () => {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const data = JSON.parse(localStorage.getItem('projectHistory') || '[]');
    setHistory(data);
  }, []);

  return (
    <div> <Navbar></Navbar>
      <div className="container py-5">
        <h2 className="mb-4 fw-bold">Project History</h2>

        {history.length === 0 ? (
          <div className="text-center py-5">
            <p className="text-muted">No projects published yet.</p>
          </div>
        ) : (
          history.map((p) => (
            <div key={p.id} className="card border-0 shadow-sm rounded-3 p-4 mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="fw-bold mb-0">{p.title}</h4>
                <span className="badge bg-secondary-subtle text-dark rounded-pill">
                  {p.priority.toUpperCase()}
                </span>
              </div>

              <p className="text-muted">{p.desc}</p>

              <div className="d-flex gap-3 text-muted small mb-3">
                <span><strong>Start:</strong> {p.start || 'N/A'}</span>
                <span><strong>End:</strong> {p.end || 'N/A'}</span>
              </div>

              <hr className="border-secondary-subtle" />

              <p className="fw-bold mb-2 small text-uppercase">Subtasks</p>
              <ul className="list-unstyled mb-0">
                {p.subtasks.map((st, i) => (
                  <li key={i} className="mb-1">
                    <span className="badge bg-light text-dark border border-secondary-subtle rounded-pill me-2">
                      {st.leader}
                    </span>
                    {st.title}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AdminHistory;