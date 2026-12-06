const API_URL = import.meta.env.VITE_API_URL || "";

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      message = body.detail || message;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response;
}

export async function getProjects() {
  return (await request("/api/projects")).json();
}

export async function getProject(id) {
  return (await request(`/api/projects/${id}`)).json();
}

export async function createProject(payload) {
  return (await request("/api/projects", { method: "POST", body: JSON.stringify(payload) })).json();
}

export async function updateProject(id, payload) {
  return (await request(`/api/projects/${id}`, { method: "PUT", body: JSON.stringify(payload) })).json();
}

export async function duplicateProject(id) {
  return (await request(`/api/projects/${id}/duplicate`, { method: "POST" })).json();
}

export async function deleteProject(id) {
  return request(`/api/projects/${id}`, { method: "DELETE" });
}

export async function saveRooms(id, rooms) {
  return (await request(`/api/projects/${id}/rooms`, {
    method: "PUT",
    body: JSON.stringify({ rooms }),
  })).json();
}

export async function saveFurniture(id, furniture) {
  return (await request(`/api/projects/${id}/furniture`, {
    method: "PUT",
    body: JSON.stringify({ furniture }),
  })).json();
}

export async function generatePlan(plot, house, alternative = 0) {
  return (await request("/api/plan/generate", {
    method: "POST",
    body: JSON.stringify({ plot, house, alternative }),
  })).json();
}

export async function updateProjectRates(id, rates) {
  return (await request(`/api/projects/${id}/estimate`, {
    method: "PUT",
    body: JSON.stringify(rates),
  })).json();
}

export async function calculatePlot(plot) {
  return (await request("/api/plot/calculate", { method: "POST", body: JSON.stringify(plot) })).json();
}

export async function downloadPdf(id) {
  const response = await request(`/api/projects/${id}/export.pdf`);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `plot2home-${id}.pdf`;
  anchor.click();
  URL.revokeObjectURL(url);
}
