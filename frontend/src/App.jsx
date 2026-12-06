import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine, ArrowRight, Box, Building2, Check, ChevronDown, CircleHelp,
  ClipboardList, Compass, LayoutDashboard, Menu, Pencil, Plus, Ruler, Settings2, Sofa,
  Shuffle, Sparkles, Trash2, TriangleAlert, X,
} from "lucide-react";
import Blueprint from "./components/Blueprint.jsx";
import {
  calculatePlot, createProject, deleteProject, downloadPdf, duplicateProject,
  generatePlan, getProject, getProjects, saveFurniture, saveRooms, updateProject, updateProjectRates,
} from "./api.js";

const ThreeViewer = lazy(() => import("./components/ThreeViewer.jsx"));

const initialForm = {
  title: "My new home",
  plot: {
    width: 16, length: 20, unit: "m", shape: "rectangle", road_side: "front",
    setbacks: { front: 1.5, rear: 1, left: 1, right: 1 },
  },
  house: {
    floors: 1, bedrooms: 3, bathrooms: 2, kitchen: true, living_room: true,
    dining_room: true, parking: false, balcony: false, garden: false, study_room: false, style: "modern",
  },
  rates: { construction_per_sqm: 1100, wall_finish_per_sqm: 18, flooring_per_sqm: 30, currency: "USD" },
};

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "new", label: "New design", icon: Plus },
  { id: "projects", label: "My projects", icon: ClipboardList },
  { id: "blueprint", label: "2D blueprint", icon: Ruler },
  { id: "3d", label: "3D designer", icon: Box },
  { id: "cost", label: "Cost estimator", icon: Sparkles },
];

function formatNumber(number, decimals = 0) {
  return Number(number || 0).toLocaleString(undefined, { maximumFractionDigits: decimals });
}

function PageTitle({ eyebrow, title, subtitle, action }) {
  return <div className="page-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}

function DesignForm({ form, setForm, onSubmit, busy, editing }) {
  const [calculation, setCalculation] = useState(null);
  const [calculating, setCalculating] = useState(false);
  const [localError, setLocalError] = useState("");
  function updatePlot(key, value) {
    setForm((current) => ({ ...current, plot: { ...current.plot, [key]: value } }));
  }
  function updateSetback(key, value) {
    setForm((current) => ({ ...current, plot: { ...current.plot, setbacks: { ...current.plot.setbacks, [key]: value } } }));
  }
  function updateHouse(key, value) {
    setForm((current) => ({ ...current, house: { ...current.house, [key]: value } }));
  }
  async function handleCalculate() {
    setCalculating(true);
    setLocalError("");
    try {
      setCalculation(await calculatePlot(form.plot));
    } catch (error) {
      setLocalError(error.message);
    } finally {
      setCalculating(false);
    }
  }
  const toggles = [
    ["kitchen", "Kitchen"], ["living_room", "Living room"], ["dining_room", "Dining"],
    ["parking", "Parking"], ["balcony", "Balcony"], ["garden", "Garden"], ["study_room", "Study"],
  ];
  return (
    <form className="design-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <section className="panel form-panel">
          <div className="section-heading"><span className="step-number">01</span><div><h2>Your plot</h2><p>Set the plot dimensions and required clearances.</p></div></div>
          <label className="field-label">Project name<input value={form.title} maxLength="160" required onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} /></label>
          <div className="fields-two">
            <label className="field-label">Plot width<input type="number" min="1" step="0.1" required value={form.plot.width} onChange={(event) => updatePlot("width", Number(event.target.value))} /></label>
            <label className="field-label">Plot length<input type="number" min="1" step="0.1" required value={form.plot.length} onChange={(event) => updatePlot("length", Number(event.target.value))} /></label>
          </div>
          <div className="fields-two">
            <label className="field-label">Measurement unit<select value={form.plot.unit} onChange={(event) => updatePlot("unit", event.target.value)}><option value="m">Metres (m)</option><option value="ft">Feet (ft)</option></select></label>
            <label className="field-label">Road-facing side<select value={form.plot.road_side} onChange={(event) => updatePlot("road_side", event.target.value)}>{["front", "rear", "left", "right"].map((side) => <option key={side} value={side}>{side[0].toUpperCase() + side.slice(1)}</option>)}</select></label>
          </div>
          <div className="subsection-title">Setbacks <span>in {form.plot.unit}</span></div>
          <div className="fields-four">
            {Object.entries(form.plot.setbacks).map(([side, value]) => <label className="field-label compact" key={side}>{side}<input type="number" min="0" step="0.1" value={value} onChange={(event) => updateSetback(side, Number(event.target.value))} /></label>)}
          </div>
          <button type="button" className="button button-outline calculate-button" disabled={calculating} onClick={handleCalculate}>
            <Ruler size={16} /> {calculating ? "Calculating…" : "Calculate buildable area"}
          </button>
          {calculation && <div className="calculation-result"><span>Buildable area</span><strong>{formatNumber(calculation.area, 1)} {calculation.area_unit}</strong><small>{formatNumber(calculation.width, 1)} × {formatNumber(calculation.length, 1)} {form.plot.unit}</small></div>}
          {localError && <p className="inline-error">{localError}</p>}
        </section>
        <section className="panel form-panel">
          <div className="section-heading"><span className="step-number">02</span><div><h2>Home preferences</h2><p>Choose rooms, floors, and a design character.</p></div></div>
          <div className="fields-two">
            <label className="field-label">Floors<select value={form.house.floors} onChange={(event) => updateHouse("floors", Number(event.target.value))}>{[1, 2, 3, 4].map((floor) => <option key={floor} value={floor}>{floor} {floor === 1 ? "floor" : "floors"}</option>)}</select></label>
            <label className="field-label">Design style<select value={form.house.style} onChange={(event) => updateHouse("style", event.target.value)}>{["modern", "minimalist", "traditional", "luxury"].map((style) => <option key={style} value={style}>{style[0].toUpperCase() + style.slice(1)}</option>)}</select></label>
            <label className="field-label">Bedrooms<input type="number" min="0" max="12" value={form.house.bedrooms} onChange={(event) => updateHouse("bedrooms", Number(event.target.value))} /></label>
            <label className="field-label">Bathrooms<input type="number" min="0" max="12" value={form.house.bathrooms} onChange={(event) => updateHouse("bathrooms", Number(event.target.value))} /></label>
          </div>
          <div className="subsection-title">Spaces to include</div>
          <div className="toggle-grid">{toggles.map(([key, label]) => (
            <label key={key} className={`check-option ${form.house[key] ? "checked" : ""}`}>
              <input type="checkbox" checked={form.house[key]} onChange={(event) => updateHouse(key, event.target.checked)} />
              <span className="custom-check">{form.house[key] && <Check size={12} />}</span>{label}
            </label>
          ))}</div>
          <div className="hint-box"><Sparkles size={17} /><span>Layouts are generated deterministically and checked against your buildable boundary.</span></div>
        </section>
      </div>
      <div className="form-footer"><span>Concept planning tool · local rules and construction details require professional review.</span>
        <button type="submit" className="button button-primary" disabled={busy}>{busy ? "Generating…" : editing ? "Save design" : "Generate my design"}<ArrowRight size={17} /></button>
      </div>
    </form>
  );
}

function RoomEditor({ room, onChange, onSave, saving }) {
  if (!room) return <div className="empty-selection"><Sofa size={20} /><span>Select a room in the plan to edit its position and size.</span></div>;
  const fields = [["x", "X position"], ["y", "Y position"], ["width", "Width"], ["length", "Length"]];
  return <div className="room-editor">
    <div className="selected-room-heading"><span className={`room-swatch ${room.kind}`} /><div><strong>{room.name}</strong><small>{room.kind.replace("_", " ")}</small></div></div>
    <div className="room-edit-grid">{fields.map(([key, label]) => <label key={key}>{label} (m)<input type="number" step="0.1" min={key === "x" || key === "y" ? "0" : "0.5"} value={Number(room[key]).toFixed(2)} onChange={(event) => onChange(key, Number(event.target.value))} /></label>)}</div>
    <div className="room-area-line">Room area <strong>{formatNumber(room.width * room.length, 1)} m²</strong></div>
    <button className="button button-primary button-full" disabled={saving} onClick={onSave}>{saving ? "Saving…" : "Save room changes"}</button>
  </div>;
}

function App() {
  const [page, setPage] = useState("dashboard");
  const [form, setForm] = useState(initialForm);
  const [projects, setProjects] = useState([]);
  const [project, setProject] = useState(null);
  const [activeFloor, setActiveFloor] = useState(0);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [roomSaving, setRoomSaving] = useState(false);
  const [furnitureSaving, setFurnitureSaving] = useState(false);
  const [layoutAlternative, setLayoutAlternative] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  async function refreshProjects() {
    setProjects(await getProjects());
  }
  useEffect(() => {
    refreshProjects().catch((loadError) => setError(`Could not connect to Plot2Home API: ${loadError.message}`));
  }, []);

  async function openProject(id, destination = "blueprint") {
    setError("");
    try {
      const loaded = await getProject(id);
      setProject(loaded);
      setActiveFloor(0);
      setLayoutAlternative(0);
      setSelectedRoom(loaded.floors[0]?.rooms[0] || null);
      setPage(destination);
    } catch (loadError) {
      setError(loadError.message);
    }
  }

  async function submitDesign(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const saved = editingId ? await updateProject(editingId, form) : await createProject(form);
      setProject(saved);
      setEditingId(null);
      setSelectedRoom(saved.floors[0]?.rooms[0] || null);
      setActiveFloor(0);
      setLayoutAlternative(0);
      await refreshProjects();
      setPage("blueprint");
      setNotice("Your design has been saved.");
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  function editProjectConfig(item) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      plot: item.plot,
      house: item.house,
      rates: item.estimate.rates,
    });
    setPage("new");
  }

  async function handleEditProject(id) {
    setError("");
    try {
      editProjectConfig(await getProject(id));
    } catch (loadError) { setError(loadError.message); }
  }

  async function handleDuplicate(id) {
    setError("");
    try {
      const copy = await duplicateProject(id);
      await refreshProjects();
      setNotice(`${copy.title} created.`);
    } catch (actionError) { setError(actionError.message); }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this saved design? This cannot be undone.")) return;
    setError("");
    try {
      await deleteProject(id);
      if (project?.id === id) { setProject(null); setSelectedRoom(null); }
      await refreshProjects();
      setNotice("Project deleted.");
    } catch (actionError) { setError(actionError.message); }
  }

  async function handleSaveRoom() {
    if (!project) return;
    const rooms = project.floors.flatMap((floor) => floor.rooms.map((room) => ({
      id: room.id, name: room.name, kind: room.kind, x: room.x, y: room.y, width: room.width, length: room.length, floor: floor.index,
    })));
    setRoomSaving(true);
    setError("");
    try {
      const updated = await saveRooms(project.id, rooms);
      setProject(updated);
      setSelectedRoom(updated.floors[activeFloor]?.rooms.find((room) => room.name === selectedRoom?.name) || null);
      setNotice("Room changes saved.");
    } catch (saveError) { setError(saveError.message); }
    finally { setRoomSaving(false); }
  }

  function changeFurniture(index, key, value) {
    if (!selectedRoom) return;
    const furniture = selectedRoom.furniture.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item);
    const updated = { ...selectedRoom, furniture };
    setSelectedRoom(updated);
    setProject((current) => ({
      ...current,
      floors: current.floors.map((floor) => ({
        ...floor,
        rooms: floor.rooms.map((room) => room.id === selectedRoom.id ? updated : room),
      })),
    }));
  }

  async function handleSaveFurniture() {
    if (!project) return;
    const furniture = project.floors.flatMap((floor) => floor.rooms.flatMap((room) =>
      room.furniture.map((item) => ({
        id: item.id, room_id: room.id, kind: item.kind, x: item.x, y: item.y,
        width: item.width, length: item.length, rotation: item.rotation || 0,
      })),
    ));
    setFurnitureSaving(true);
    setError("");
    try {
      const updated = await saveFurniture(project.id, furniture);
      setProject(updated);
      setSelectedRoom(updated.floors[activeFloor]?.rooms.find((room) => room.name === selectedRoom?.name) || null);
      setNotice("Furniture changes saved.");
    } catch (saveError) { setError(saveError.message); }
    finally { setFurnitureSaving(false); }
  }

  async function handleAlternativeLayout() {
    if (!project) return;
    const alternative = (layoutAlternative + 1) % 3;
    setLayoutAlternative(alternative);
    setBusy(true);
    setError("");
    try {
      const generated = await generatePlan(project.plot, project.house, alternative);
      const existingIds = new Map(project.floors.flatMap((floor) => floor.rooms.map((room) => [
        `${floor.index}:${room.name}`, room.id,
      ])));
      const placements = generated.rooms.map((room) => ({
        ...room,
        id: existingIds.get(`${room.floor}:${room.name}`),
      }));
      const updated = await saveRooms(project.id, placements);
      setProject(updated);
      setSelectedRoom(updated.floors[activeFloor]?.rooms.find((room) => room.name === selectedRoom?.name) || null);
      setNotice(`Layout option ${alternative + 1} saved.`);
    } catch (layoutError) { setError(layoutError.message); }
    finally { setBusy(false); }
  }

  function changeSelectedRoom(key, value) {
    const updated = { ...selectedRoom, [key]: value };
    setSelectedRoom(updated);
    setProject((current) => ({
      ...current,
      floors: current.floors.map((floor) => ({
        ...floor,
        rooms: floor.rooms.map((room) => room.id === selectedRoom.id ? updated : room),
      })),
    }));
  }

  async function saveRates(event) {
    event.preventDefault();
    if (!project) return;
    setBusy(true);
    setError("");
    try {
      const rates = {
        ...project.estimate.rates,
        construction_per_sqm: Number(event.currentTarget.construction.value),
        wall_finish_per_sqm: Number(event.currentTarget.wall.value),
        flooring_per_sqm: Number(event.currentTarget.flooring.value),
      };
      const updated = await updateProjectRates(project.id, rates);
      setProject(updated);
      await refreshProjects();
      setNotice("Estimate rates updated.");
    } catch (saveError) { setError(saveError.message); }
    finally { setBusy(false); }
  }

  const totalRooms = useMemo(() => project?.floors.reduce((sum, floor) => sum + floor.rooms.length, 0) || 0, [project]);
  const floorArea = project?.estimate.quantities.floor_area_m2 || 0;
  const title = navigation.find((item) => item.id === page)?.label || "Settings";

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><Building2 size={21} /></div><div><strong>plot<span>2</span>home</strong><small>HOME DESIGN STUDIO</small></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>{navigation.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => { setPage(id); setMenuOpen(false); setError(""); }}
          className={`nav-item ${page === id ? "nav-active" : ""}`}><Icon size={18} /><span>{label}</span>{id === "projects" && projects.length > 0 && <small>{projects.length}</small>}</button>)}</nav>
        <div className="sidebar-bottom">
          <button className={`nav-item ${page === "settings" ? "nav-active" : ""}`} onClick={() => { setPage("settings"); setMenuOpen(false); }}><Settings2 size={18} /><span>Settings</span></button>
          <div className="sidebar-note"><div className="note-icon"><Compass size={16} /></div><strong>Design with clarity</strong><p>Turn your plot into a considered home concept.</p><button onClick={() => setPage("new")}>Start a design <ArrowRight size={13} /></button></div>
          <div className="profile"><div className="profile-avatar">P</div><div><strong>Plot2Home</strong><small>Local workspace</small></div><ChevronDown size={16} /></div>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar"><button className="mobile-menu" onClick={() => setMenuOpen((open) => !open)} aria-label="Toggle navigation">{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
          <div className="breadcrumb">Studio <span>/</span> <strong>{project && !["dashboard", "new", "projects"].includes(page) ? project.title : title}</strong></div>
          <div className="topbar-right"><span className="api-indicator"><i /> Local workspace</span><button className="help-button" title="Concepts are not construction-ready"><CircleHelp size={18} /></button></div>
        </header>
        {(error || notice) && <div className={`toast ${error ? "toast-error" : "toast-success"}`} role={error ? "alert" : "status"}>{error ? <TriangleAlert size={17} /> : <Check size={17} />}{error || notice}<button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss"><X size={16} /></button></div>}
        <div className="page-content">
          {page === "dashboard" && <Dashboard projects={projects} project={project} openProject={openProject} onNew={() => { setEditingId(null); setForm(initialForm); setPage("new"); }} />}
          {page === "new" && <><PageTitle eyebrow={editingId ? "EDIT PROJECT" : "DESIGN STUDIO"} title={editingId ? "Update your concept" : "Let’s design your home"} subtitle="Start with the plot. We’ll shape a clear, editable concept around it." /><DesignForm form={form} setForm={setForm} onSubmit={submitDesign} busy={busy} editing={Boolean(editingId)} /></>}
          {page === "projects" && <ProjectsPage projects={projects} openProject={openProject} onEdit={handleEditProject} onDuplicate={handleDuplicate} onDelete={handleDelete} onNew={() => { setEditingId(null); setForm(initialForm); setPage("new"); }} />}
          {page === "blueprint" && (project ? <BlueprintPage project={project} activeFloor={activeFloor} setActiveFloor={setActiveFloor} selectedRoom={selectedRoom}
            setSelectedRoom={setSelectedRoom} changeSelectedRoom={changeSelectedRoom} onSaveRoom={handleSaveRoom} saving={roomSaving}
            onChangeFurniture={changeFurniture} onSaveFurniture={handleSaveFurniture} furnitureSaving={furnitureSaving}
            alternative={layoutAlternative} onAlternativeLayout={handleAlternativeLayout} busy={busy}
            onOpen3d={() => setPage("3d")} onExport={() => downloadPdf(project.id).catch((downloadError) => setError(downloadError.message))} /> : <EmptyProject onNew={() => setPage("new")} />)}
          {page === "3d" && (project ? <ThreePage project={project} selectedRoom={selectedRoom} setSelectedRoom={setSelectedRoom} /> : <EmptyProject onNew={() => setPage("new")} />)}
          {page === "cost" && (project ? <CostPage project={project} onSave={saveRates} busy={busy} /> : <EmptyProject onNew={() => setPage("new")} />)}
          {page === "settings" && <SettingsPage />}
        </div>
        <footer className="app-footer"><span>Plot2Home <b>·</b> Conceptual design workspace</span><span>Not a substitute for professional architectural or engineering services.</span></footer>
      </main>
    </div>
  );
}

function Dashboard({ projects, project, openProject, onNew }) {
  const recent = projects.slice(0, 3);
  return <div className="dashboard-page">
    <PageTitle eyebrow="YOUR WORKSPACE" title="Good design starts here." subtitle="Turn a blank plot into a home that feels like yours."
      action={<button className="button button-primary" onClick={onNew}><Plus size={17} /> New design</button>} />
    <section className="welcome-card">
      <div className="welcome-copy"><span className="welcome-kicker"><Sparkles size={14} /> YOUR NEXT CHAPTER</span><h2>A better way to imagine<br />what home could be.</h2><p>Explore a thoughtful floor plan, walk through it in 3D, and understand the early cost picture — all from your plot dimensions.</p><button className="button button-white" onClick={onNew}>Start designing <ArrowRight size={16} /></button></div>
      <div className="welcome-art" aria-hidden="true"><div className="art-sun" /><div className="art-building"><div className="art-roof" /><div className="art-house"><i /><i /><i /><i /></div><div className="art-base" /></div><div className="art-ground" /></div>
    </section>
    <div className="stat-grid">
      <div className="stat-card"><div className="stat-icon blue"><ClipboardList size={18} /></div><span>Saved projects</span><strong>{projects.length}</strong><small>in your workspace</small></div>
      <div className="stat-card"><div className="stat-icon teal"><Ruler size={18} /></div><span>Latest plot</span><strong>{projects[0] ? `${formatNumber(projects[0].plot_area, 0)} ${projects[0].unit}²` : "—"}</strong><small>{projects[0]?.title || "Create your first design"}</small></div>
      <div className="stat-card"><div className="stat-icon purple"><Box size={18} /></div><span>Active concept</span><strong>{project ? "Ready" : "Start fresh"}</strong><small>{project?.title || "Your ideas, visualized"}</small></div>
    </div>
    <section className="recent-section">
      <div className="section-header"><div><h2>Recent projects</h2><p>Pick up where you left off.</p></div>{projects.length > 0 && <button className="text-button" onClick={() => openProject(projects[0].id, "projects")}>View all <ArrowRight size={15} /></button>}</div>
      {recent.length ? <div className="recent-grid">{recent.map((item, index) => <button className="project-card" key={item.id} onClick={() => openProject(item.id)}>
        <div className={`project-card-art art-${index % 3}`}><div className="mini-plan"><i /><i /><i /><i /><i /></div><span>{item.floors} {item.floors === 1 ? "FLOOR" : "FLOORS"}</span></div>
        <div className="project-card-info"><strong>{item.title}</strong><small>{formatNumber(item.plot_area, 0)} {item.unit}² plot <b>·</b> Updated {new Date(item.updated_at).toLocaleDateString()}</small></div><ArrowRight className="project-arrow" size={17} />
      </button>)}</div> : <div className="empty-projects"><Building2 size={22} /><span>Your saved designs will appear here.</span><button onClick={onNew}>Create a project <ArrowRight size={14} /></button></div>}
    </section>
    <div className="dashboard-bottom"><div><div className="bottom-icon"><Box size={17} /></div><div><strong>From blueprint to 3D</strong><p>Orbit, inspect, and explore every floor of your design.</p></div></div><button className="text-button" onClick={() => project && openProject(project.id, "3d")}>Explore 3D <ArrowRight size={15} /></button></div>
  </div>;
}

function ProjectsPage({ projects, openProject, onEdit, onDuplicate, onDelete, onNew }) {
  return <><PageTitle eyebrow="YOUR LIBRARY" title="My projects" subtitle="Your home concepts, saved and ready to explore."
    action={<button className="button button-primary" onClick={onNew}><Plus size={17} /> New project</button>} />
    {projects.length === 0 ? <div className="empty-panel"><Building2 size={28} /><h3>No projects yet</h3><p>Create a design to begin planning a home around your plot.</p><button className="button button-primary" onClick={onNew}>Create first design</button></div> :
      <div className="projects-table panel"><div className="table-head"><span>PROJECT</span><span>PLOT</span><span>FLOORS</span><span>LAST UPDATED</span><span>ACTIONS</span></div>
        {projects.map((item) => <div className="table-row" key={item.id}><button className="table-project" onClick={() => openProject(item.id)}><div className="table-thumb"><Ruler size={18} /></div><strong>{item.title}</strong></button>
          <span>{formatNumber(item.plot_area, 0)} {item.unit}²</span><span>{item.floors}</span><span>{new Date(item.updated_at).toLocaleDateString()}</span>
          <div className="table-actions"><button title="Open project" onClick={() => openProject(item.id)}><ArrowRight size={16} /></button><button title="Edit design" onClick={() => onEdit(item.id)}><Pencil size={15} /></button><button title="Duplicate" onClick={() => onDuplicate(item.id)}><ClipboardList size={16} /></button><button title="Delete" onClick={() => onDelete(item.id)}><Trash2 size={16} /></button></div></div>)}
      </div>}
  </>;
}

function BlueprintPage({ project, activeFloor, setActiveFloor, selectedRoom, setSelectedRoom, changeSelectedRoom, onSaveRoom, saving, onChangeFurniture, onSaveFurniture, furnitureSaving, alternative, onAlternativeLayout, busy, onOpen3d, onExport }) {
  return <div className="studio-page">
    <PageTitle eyebrow="2D BLUEPRINT" title={project.title} subtitle="Select a room to inspect or adjust its position and dimensions."
      action={<button className="button button-outline" onClick={onExport}><ArrowDownToLine size={16} /> Export PDF</button>} />
    <div className="studio-meta"><span><Ruler size={14} /> {formatNumber(project.buildable.area, 1)} {project.buildable.area_unit} buildable</span><span><Building2 size={14} /> {project.floors.length} floor(s)</span><span><Sofa size={14} /> {project.floors.flatMap((floor) => floor.rooms).length} rooms</span>
      <button className="text-button" onClick={onAlternativeLayout} disabled={busy}><Shuffle size={13} /> Option {alternative + 1}/3 · Next layout</button>
      <button className="text-button" onClick={onOpen3d}>Open 3D view <ArrowRight size={14} /></button></div>
    <div className="blueprint-layout">
      <section className="panel plan-panel"><div className="floor-tabs">{project.floors.map((floor) => <button key={floor.index} onClick={() => setActiveFloor(floor.index)} className={activeFloor === floor.index ? "floor-tab-active" : ""}>Floor {floor.index + 1}</button>)}</div>
        <Blueprint project={project} activeFloor={activeFloor} selectedRoom={selectedRoom} onSelectRoom={setSelectedRoom} />
      </section>
      <aside className="panel inspector-panel"><div className="inspector-heading"><div><span className="eyebrow">ROOM INSPECTOR</span><h3>Room details</h3></div><span className="edit-chip">EDITABLE</span></div>
        <RoomEditor room={selectedRoom} onChange={changeSelectedRoom} onSave={onSaveRoom} saving={saving} />
        <FurnitureEditor room={selectedRoom} onChange={onChangeFurniture} onSave={onSaveFurniture} saving={furnitureSaving} />
        <div className="inspector-divider" />
        <div className="inspector-info"><h4>Design notes</h4>{project.recommendations.slice(0, 3).map((text) => <p key={text}><i />{text}</p>)}</div>
        <div className="concept-disclaimer"><TriangleAlert size={15} /><span>Concept layout only. Not a construction drawing or code review.</span></div>
      </aside>
    </div>
  </div>;
}

function FurnitureEditor({ room, onChange, onSave, saving }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  useEffect(() => setSelectedIndex(0), [room?.id]);
  const item = room?.furniture?.[selectedIndex];
  if (!room || !item) return null;
  return <div className="furniture-editor">
    <div className="furniture-editor-title"><Sofa size={14} /><strong>Furniture placement</strong></div>
    {room.furniture.length > 1 && <label className="furniture-select-label">Item<select value={selectedIndex} onChange={(event) => setSelectedIndex(Number(event.target.value))}>
      {room.furniture.map((furniture, index) => <option key={furniture.id} value={index}>{furniture.kind[0].toUpperCase() + furniture.kind.slice(1)}</option>)}
    </select></label>}
    <div className="room-edit-grid">
      <label>X position (m)<input type="number" step="0.1" min="0" value={Number(item.x).toFixed(2)} onChange={(event) => onChange(selectedIndex, "x", Number(event.target.value))} /></label>
      <label>Y position (m)<input type="number" step="0.1" min="0" value={Number(item.y).toFixed(2)} onChange={(event) => onChange(selectedIndex, "y", Number(event.target.value))} /></label>
      <label>Rotation<select value={item.rotation || 0} onChange={(event) => onChange(selectedIndex, "rotation", Number(event.target.value))}><option value="0">0°</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label>
    </div>
    <button className="button button-outline button-full" disabled={saving} onClick={onSave}>{saving ? "Saving…" : "Save furniture"}</button>
  </div>;
}

function ThreePage({ project, selectedRoom, setSelectedRoom }) {
  return <div className="studio-page"><PageTitle eyebrow="INTERACTIVE MODEL" title={project.title} subtitle="Explore a detailed architectural cutaway of your saved room layout." />
    <div className="studio-meta"><span><Box size={14} /> {project.house.style} style</span><span><Building2 size={14} /> {project.floors.length} floor(s)</span><span><Sofa size={14} /> {project.floors.reduce((total, floor) => total + floor.rooms.length, 0)} rooms</span></div>
    <div className="panel model-panel"><Suspense fallback={<div className="model-loading">Preparing interactive 3D model…</div>}><ThreeViewer project={project} selectedRoom={selectedRoom} onSelectRoom={setSelectedRoom} /></Suspense></div>
    <div className="model-note"><Sparkles size={16} /><span>Interactive architectural cutaway with glazed facades, terraces, materials, and landscaping. It is a visual concept based on your saved room layout, not a photorealistic construction model.</span></div>
  </div>;
}

function CostPage({ project, onSave, busy }) {
  const estimate = project.estimate;
  const quantities = estimate.quantities;
  return <div className="cost-page"><PageTitle eyebrow="PRELIMINARY ESTIMATE" title="Cost estimator" subtitle="A transparent early-stage estimate based on adjustable unit rates." />
    <div className="cost-summary panel"><div><span>Estimated project total</span><strong>{estimate.currency} {formatNumber(estimate.total, 0)}</strong><small>Conceptual estimate · not a quotation</small></div><div className="cost-summary-icon"><Sparkles size={22} /></div></div>
    <div className="cost-grid">
      <section className="panel cost-panel"><div className="section-header"><div><h2>Estimate breakdown</h2><p>Update rates to reflect your local assumptions.</p></div></div>
        <form onSubmit={onSave} className="rates-form">
          <label>Construction rate <span>per m²</span><div className="rate-input"><b>{estimate.currency}</b><input name="construction" type="number" min="0" step="1" defaultValue={estimate.rates.construction_per_sqm} /></div></label>
          <label>Wall finish rate <span>per m²</span><div className="rate-input"><b>{estimate.currency}</b><input name="wall" type="number" min="0" step="1" defaultValue={estimate.rates.wall_finish_per_sqm} /></div></label>
          <label>Flooring rate <span>per m²</span><div className="rate-input"><b>{estimate.currency}</b><input name="flooring" type="number" min="0" step="1" defaultValue={estimate.rates.flooring_per_sqm} /></div></label>
          <button type="submit" className="button button-primary button-full" disabled={busy}>{busy ? "Updating…" : "Recalculate estimate"}</button>
        </form>
      </section>
      <section className="panel quantity-panel"><h2>Measured quantities</h2><p>Calculated from this floor plan and stated assumptions.</p>
        {[["Floor area", quantities.floor_area_m2, "m²"], ["Approx. wall area", quantities.wall_area_m2, "m²"], ["Flooring area", quantities.flooring_area_m2, "m²"], ["Paint area", quantities.paint_area_m2, "m²"], ["Concrete allowance", quantities.concrete_m3, "m³"], ["Masonry allowance", quantities.masonry_m3, "m³"]].map(([label, value, unit]) => <div className="quantity-row" key={label}><span>{label}</span><strong>{formatNumber(value, 1)} {unit}</strong></div>)}
        <div className="assumption-note"><TriangleAlert size={15} /><span>{quantities.assumptions} Quantities are conceptual, not a bill of quantities.</span></div>
      </section>
    </div>
    <div className="disclaimer-bar"><TriangleAlert size={17} /><span><strong>Planning estimate only.</strong> Actual costs depend on design development, local rates, taxes, site conditions, structural requirements, and material selections.</span></div>
  </div>;
}

function EmptyProject({ onNew }) {
  return <div className="empty-panel"><Box size={30} /><h3>Choose a project to explore</h3><p>Generate a design or select a saved project to see its plan, model, and estimate.</p><button className="button button-primary" onClick={onNew}>Create a design</button></div>;
}

function SettingsPage() {
  return <><PageTitle eyebrow="WORKSPACE" title="Settings" subtitle="Local application setup and design assumptions." />
    <section className="panel settings-panel"><h2>Local workspace</h2><p>Your projects are stored in the local SQLite database. No account or external API key is required.</p><div className="settings-line"><span>API service</span><code>http://127.0.0.1:8000</code></div><div className="settings-line"><span>Project data</span><code>backend/data/plot2home.db</code></div><div className="settings-line"><span>LLM recommendations</span><span>Not connected — rule-based recommendations are active</span></div><div className="settings-warning"><TriangleAlert size={16} /> Plot2Home creates conceptual designs. It does not verify building codes or replace a licensed architect or engineer.</div></section>
  </>;
}

export default App;
