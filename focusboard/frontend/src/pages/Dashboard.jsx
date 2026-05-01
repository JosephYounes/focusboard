import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { projects as projectsApi } from "../api/client";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [projectList, setProjectList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    projectsApi.list()
      .then(setProjectList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSubmitting(true);
    try {
      const project = await projectsApi.create(form);
      setProjectList([project, ...projectList]);
      setForm({ title: "", description: "" });
      setShowForm(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this project and all its data?")) return;
    try {
      await projectsApi.delete(id);
      setProjectList(projectList.filter((p) => p.id !== id));
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="page">
      <header className="top-bar">
        <h1 className="brand">FocusBoard</h1>
        <div className="top-bar-right">
          <span>{user?.name}</span>
          <button className="btn-ghost" onClick={logout}>Sign out</button>
        </div>
      </header>

      <main className="dashboard">
        <div className="dashboard-header">
          <h2>Your Projects</h2>
          <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "+ New Project"}
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        {showForm && (
          <form className="project-form" onSubmit={handleCreate}>
            <input
              placeholder="Project title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <input
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <button type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create Project"}
            </button>
          </form>
        )}

        {loading ? (
          <p className="muted">Loading projects…</p>
        ) : projectList.length === 0 ? (
          <div className="empty-state">
            <p>No projects yet. Create your first one above!</p>
          </div>
        ) : (
          <div className="project-grid">
            {projectList.map((p) => (
              <div key={p.id} className="project-card" onClick={() => navigate(`/project/${p.id}`)}>
                <div className="project-card-body">
                  <h3>{p.title}</h3>
                  {p.description && <p className="muted">{p.description}</p>}
                  <span className="task-badge">{p.task_count} task{p.task_count !== 1 ? "s" : ""}</span>
                </div>
                <button
                  className="btn-danger-sm"
                  onClick={(e) => { e.stopPropagation(); handleDelete(p.id); }}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
