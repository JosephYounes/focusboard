import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { tasks as tasksApi, notes as notesApi, reports as reportsApi, projects as projectsApi } from "../api/client";

const STATUS_COLUMNS = ["todo", "in_progress", "done"];
const STATUS_LABELS = { todo: "To Do", in_progress: "In Progress", done: "Done" };
const PRIORITY_COLORS = { high: "#ef4444", medium: "#f59e0b", low: "#6b7280" };

export default function ProjectView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [taskList, setTaskList] = useState([]);
  const [noteList, setNoteList] = useState([]);
  const [savedReports, setSavedReports] = useState([]);
  const [activeReport, setActiveReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("board"); // board | notes | reports
  const [taskForm, setTaskForm] = useState({ title: "", description: "", status: "todo", priority: "medium", due_date: "" });
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [editingTask, setEditingTask] = useState(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  useEffect(() => {
    Promise.all([
      projectsApi.get(id),
      tasksApi.list(id),
      notesApi.list(id),
      reportsApi.list(id),
    ])
      .then(([proj, t, n, r]) => {
        setProject(proj);
        setTaskList(t);
        setNoteList(n);
        setSavedReports(r);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  // Tasks
  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      const task = await tasksApi.create(id, taskForm);
      setTaskList([task, ...taskList]);
      setTaskForm({ title: "", description: "", status: "todo", priority: "medium", due_date: "" });
      setShowTaskForm(false);
    } catch (e) { setError(e.message); }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const updated = await tasksApi.update(taskId, { status: newStatus });
      setTaskList(taskList.map((t) => (t.id === taskId ? updated : t)));
    } catch (e) { setError(e.message); }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await tasksApi.delete(taskId);
      setTaskList(taskList.filter((t) => t.id !== taskId));
    } catch (e) { setError(e.message); }
  };

  // Notes
  const handleCreateNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    try {
      const note = await notesApi.create(id, { content: noteContent });
      setNoteList([note, ...noteList]);
      setNoteContent("");
    } catch (e) { setError(e.message); }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await notesApi.delete(noteId);
      setNoteList(noteList.filter((n) => n.id !== noteId));
    } catch (e) { setError(e.message); }
  };

  // Reports
  const handleGenerateReport = async () => {
    setGeneratingReport(true);
    try {
      const report = await reportsApi.generate(id);
      setSavedReports([report, ...savedReports]);
      setActiveReport(report);
      setActiveTab("reports");
    } catch (e) { setError(e.message); }
    finally { setGeneratingReport(false); }
  };

  if (loading) return <div className="loading-screen">Loading project…</div>;
  if (!project) return <div className="loading-screen">Project not found.</div>;

  return (
    <div className="page">
      <header className="top-bar">
        <button className="btn-ghost" onClick={() => navigate("/")}>← Dashboard</button>
        <h2 className="project-title">{project.title}</h2>
        <button
          className="btn-primary"
          onClick={handleGenerateReport}
          disabled={generatingReport}
        >
          {generatingReport ? "Generating…" : "📋 Generate Snapshot"}
        </button>
      </header>

      {error && <div className="error-banner" onClick={() => setError("")}>{error} ✕</div>}

      <div className="tabs">
        {["board", "notes", "reports"].map((tab) => (
          <button
            key={tab}
            className={`tab ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === "board" ? "📌 Board" : tab === "notes" ? "📝 Notes" : `📊 Reports (${savedReports.length})`}
          </button>
        ))}
      </div>

      {/* BOARD TAB */}
      {activeTab === "board" && (
        <div className="board-area">
          <div className="board-actions">
            <button className="btn-primary" onClick={() => setShowTaskForm(!showTaskForm)}>
              {showTaskForm ? "Cancel" : "+ Add Task"}
            </button>
          </div>
          {showTaskForm && (
            <form className="task-form" onSubmit={handleCreateTask}>
              <input placeholder="Task title *" value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
              <input placeholder="Description" value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
              <div className="form-row">
                <select value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}>
                  {STATUS_COLUMNS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
                <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
                <input type="date" value={taskForm.due_date}
                  onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} />
              </div>
              <button type="submit">Create Task</button>
            </form>
          )}
          <div className="kanban">
            {STATUS_COLUMNS.map((col) => (
              <div key={col} className="kanban-col">
                <h3 className="col-header">{STATUS_LABELS[col]}
                  <span className="col-count">{taskList.filter((t) => t.status === col).length}</span>
                </h3>
                {taskList.filter((t) => t.status === col).map((task) => (
                  <div key={task.id} className="task-card">
                    <div className="task-card-header">
                      <span className="priority-dot" style={{ background: PRIORITY_COLORS[task.priority] }} />
                      <strong>{task.title}</strong>
                    </div>
                    {task.description && <p className="task-desc">{task.description}</p>}
                    {task.due_date && <p className="task-due">Due {new Date(task.due_date).toLocaleDateString()}</p>}
                    <div className="task-actions">
                      <select value={task.status} onChange={(e) => handleStatusChange(task.id, e.target.value)}>
                        {STATUS_COLUMNS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                      </select>
                      <button className="btn-danger-sm" onClick={() => handleDeleteTask(task.id)}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* NOTES TAB */}
      {activeTab === "notes" && (
        <div className="notes-area">
          <form className="note-form" onSubmit={handleCreateNote}>
            <textarea
              placeholder="Add a note…"
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              rows={4}
            />
            <button type="submit" disabled={!noteContent.trim()}>Save Note</button>
          </form>
          <div className="note-list">
            {noteList.length === 0 && <p className="muted">No notes yet.</p>}
            {noteList.map((note) => (
              <div key={note.id} className="note-card">
                <p>{note.content}</p>
                <div className="note-meta">
                  <span>{new Date(note.created_at).toLocaleString()}</span>
                  <button className="btn-danger-sm" onClick={() => handleDeleteNote(note.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REPORTS TAB */}
      {activeTab === "reports" && (
        <div className="reports-area">
          {savedReports.length === 0 && (
            <div className="empty-state">
              <p>No snapshots yet. Click <strong>Generate Snapshot</strong> to create one.</p>
            </div>
          )}
          <div className="reports-list">
            {savedReports.map((r) => (
              <div key={r.id} className={`report-card ${activeReport?.id === r.id ? "active" : ""}`}
                onClick={() => setActiveReport(activeReport?.id === r.id ? null : r)}>
                <div className="report-header">
                  <strong>Snapshot — {new Date(r.created_at).toLocaleString()}</strong>
                  <div>
                    <span className="badge">{r.content.tasks?.done}/{r.content.tasks?.total} done</span>
                  </div>
                </div>
                {activeReport?.id === r.id && (
                  <pre className="report-summary">{r.summary_text}</pre>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
