import { useMemo, useState } from "react";

const colors = {
  living_room: "#dcecff",
  bedroom: "#e5e9ff",
  bathroom: "#d9f3f5",
  kitchen: "#ffeedc",
  dining_room: "#f8e7d5",
  study_room: "#e9e3f7",
  parking: "#e5e9ed",
  balcony: "#e1f1e2",
};

function display(value, unit) {
  return `${(unit === "ft" ? value / 0.3048 : value).toFixed(1)} ${unit}`;
}

export default function Blueprint({ project, onSelectRoom, selectedRoom, activeFloor }) {
  const [zoom, setZoom] = useState(1);
  const bounds = project.buildable;
  const rooms = project.floors.find((floor) => floor.index === activeFloor)?.rooms || [];
  const viewBox = useMemo(() => {
    const width = bounds.plot_width_m + 1.5;
    const length = bounds.plot_length_m + 1.3;
    const padX = -0.45 + width * (1 - zoom) / 2;
    const padY = -0.3 + length * (1 - zoom) / 2;
    return `${padX} ${padY} ${width * zoom} ${length * zoom}`;
  }, [bounds.plot_width_m, bounds.plot_length_m, zoom]);

  return (
    <div className="blueprint-wrap">
      <div className="blueprint-toolbar">
        <div><span className="live-dot" /> Floor {activeFloor + 1} plan <span className="muted">· Concept layout</span></div>
        <div className="zoom-controls">
          <button className="icon-button" aria-label="Zoom out" onClick={() => setZoom(Math.min(1.7, zoom + 0.15))}>−</button>
          <span>{Math.round(100 / zoom)}%</span>
          <button className="icon-button" aria-label="Zoom in" onClick={() => setZoom(Math.max(0.55, zoom - 0.15))}>+</button>
        </div>
      </div>
      <div className="blueprint-canvas">
        <svg viewBox={viewBox} role="img" aria-label={`Floor ${activeFloor + 1} blueprint`}>
          <defs>
            <pattern id="grid" width="0.5" height="0.5" patternUnits="userSpaceOnUse">
              <path d="M .5 0 L 0 0 0 .5" fill="none" stroke="#e8eef5" strokeWidth="0.012" />
            </pattern>
          </defs>
          <rect x="0" y="0" width={bounds.plot_width_m} height={bounds.plot_length_m} fill="url(#grid)" />
          <rect x="0" y="0" width={bounds.plot_width_m} height={bounds.plot_length_m} fill="none" stroke="#475569" strokeWidth="0.08" />
          <rect x={bounds.origin_m[0]} y={bounds.origin_m[1]} width={bounds.width_m} height={bounds.length_m}
            fill="#f7fbff" stroke="#2563eb" strokeWidth="0.055" strokeDasharray="0.18 0.11" />
          {rooms.map((room) => {
            const selected = room.id === selectedRoom?.id;
            return (
              <g key={room.id || room.name} onClick={() => onSelectRoom(room)} className="room-shape">
                <rect x={room.x} y={room.y} width={room.width} height={room.length}
                  fill={selected ? "#c5dcff" : (colors[room.kind] || "#e8eef5")}
                  stroke={selected ? "#155eef" : "#334155"} strokeWidth={selected ? "0.09" : "0.055"} />
                <line x1={room.x + room.width * 0.25} y1={room.y + 0.025} x2={room.x + room.width * 0.75} y2={room.y + 0.025}
                  stroke="#31a6c8" strokeWidth="0.09" />
                <path d={`M ${room.x + 0.08} ${room.y + room.length - 0.08} l 0.42 0 m -0.42 0 a 0.42 0.42 0 0 1 0.42 -0.42`}
                  fill="none" stroke="#64748b" strokeWidth="0.035" />
                <text x={room.x + room.width / 2} y={room.y + room.length / 2 - 0.10} textAnchor="middle" className="room-label">
                  {room.name}
                </text>
                <text x={room.x + room.width / 2} y={room.y + room.length / 2 + 0.25} textAnchor="middle" className="room-dim">
                  {display(room.width, project.plot.unit)} × {display(room.length, project.plot.unit)}
                </text>
                {room.furniture?.map((item) => (
                  <g key={item.id} transform={`translate(${item.x + ((item.rotation || 0) % 180 ? item.length : item.width) / 2},${item.y + ((item.rotation || 0) % 180 ? item.width : item.length) / 2}) rotate(${item.rotation || 0}) translate(${-item.width / 2},${-item.length / 2})`}>
                    <rect width={item.width} height={item.length} rx="0.06" fill="#ffffffaa" stroke="#8794a5" strokeWidth="0.035" />
                  </g>
                ))}
              </g>
            );
          })}
          <text x={bounds.plot_width_m / 2} y={bounds.plot_length_m + 0.45} textAnchor="middle" className="dimension-label">
            {display(bounds.plot_width_m, project.plot.unit)} PLOT WIDTH
          </text>
          <text transform={`translate(${bounds.plot_width_m + 0.5} ${bounds.plot_length_m / 2}) rotate(90)`} textAnchor="middle" className="dimension-label">
            {display(bounds.plot_length_m, project.plot.unit)} PLOT LENGTH
          </text>
        </svg>
      </div>
      <div className="blueprint-legend">
        <span><i className="legend-wall" /> Walls</span><span><i className="legend-window" /> Window</span>
        <span><i className="legend-setback" /> Buildable boundary</span><span>Dimensions shown in {project.plot.unit}</span>
      </div>
    </div>
  );
}
