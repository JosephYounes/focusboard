const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function getToken() {
  return localStorage.getItem("focusboard_token");
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { "Content-Type": "application/json", ...options.headers };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(data.error || "An error occurred");
    error.status = res.status;
    throw error;
  }
  return data;
}

// Auth
export const auth = {
  signup: (body) => request("/auth/signup", { method: "POST", body: JSON.stringify(body) }),
  login: (body) => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  me: () => request("/auth/me"),
};

// Projects
export const projects = {
  list: () => request("/projects/"),
  get: (id) => request(`/projects/${id}`),
  create: (body) => request("/projects/", { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) => request(`/projects/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (id) => request(`/projects/${id}`, { method: "DELETE" }),
};

// Tasks
export const tasks = {
  list: (projectId) => request(`/tasks/project/${projectId}`),
  create: (projectId, body) => request(`/tasks/project/${projectId}`, { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) => request(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (id) => request(`/tasks/${id}`, { method: "DELETE" }),
};

// Notes
export const notes = {
  list: (projectId, taskId) =>
    request(`/notes/project/${projectId}${taskId ? `?task_id=${taskId}` : ""}`),
  create: (projectId, body) =>
    request(`/notes/project/${projectId}`, { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) => request(`/notes/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (id) => request(`/notes/${id}`, { method: "DELETE" }),
};

// Reports
export const reports = {
  generate: (projectId, body = {}) =>
    request(`/reports/project/${projectId}/generate`, { method: "POST", body: JSON.stringify(body) }),
  list: (projectId) => request(`/reports/project/${projectId}`),
  delete: (id) => request(`/reports/${id}`, { method: "DELETE" }),
};
