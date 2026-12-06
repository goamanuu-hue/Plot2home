import { useEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";

const FLOOR_HEIGHT = 3;

function CameraPreset({ view, width, length, floorCount }) {
  const { camera } = useThree();
  const span = Math.max(width, length);
  const targetHeight = (floorCount * FLOOR_HEIGHT) / 2;

  useEffect(() => {
    if (view === "interior") {
      camera.position.set(span * 0.85, targetHeight + span * 0.28, span * 0.95);
    } else {
      camera.position.set(span * 1.55, targetHeight + span * 0.85, span * 1.75);
    }
    camera.lookAt(0, targetHeight, 0);
    camera.updateProjectionMatrix();
  }, [camera, floorCount, span, targetHeight, view]);

  return null;
}

function Box({ size, position, color, roughness = 0.72, metalness = 0, ...props }) {
  return (
    <mesh position={position} castShadow receiveShadow {...props}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
    </mesh>
  );
}

function Glass({ size, position, opacity = 0.28 }) {
  return (
    <mesh position={position} castShadow>
      <boxGeometry args={size} />
      <meshPhysicalMaterial
        color="#9fcbd1"
        roughness={0.12}
        metalness={0.12}
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </mesh>
  );
}

function FurnitureModel({ item, room }) {
  const rotated = [90, 270].includes(item.rotation || 0);
  const footprintWidth = rotated ? item.length : item.width;
  const footprintLength = rotated ? item.width : item.length;
  const x = item.x - room.x + footprintWidth / 2;
  const z = item.y - room.y + footprintLength / 2;
  const rotation = (-(item.rotation || 0) * Math.PI) / 180;
  const kind = item.kind;
  const wood = kind === "cabinet" || kind === "wardrobe" || kind === "table" ? "#a87950" : "#b98d6a";
  const fabric = kind === "bed" ? "#d9e3ed" : "#b9a184";

  return (
    <group position={[x, 0.08, z]} rotation={[0, rotation, 0]} castShadow>
      {kind === "bed" ? (
        <>
          <Box size={[item.width, 0.18, item.length]} position={[0, 0.18, 0]} color="#795d48" />
          <Box size={[item.width * 0.94, 0.16, item.length * 0.92]} position={[0, 0.34, 0.02]} color={fabric} />
          <Box size={[item.width * 0.34, 0.08, item.length * 0.17]} position={[-item.width * 0.23, 0.46, -item.length * 0.31]} color="#f4f1e8" />
          <Box size={[item.width * 0.34, 0.08, item.length * 0.17]} position={[item.width * 0.23, 0.46, -item.length * 0.31]} color="#f4f1e8" />
        </>
      ) : kind === "sofa" ? (
        <>
          <Box size={[item.width, 0.24, item.length]} position={[0, 0.2, 0]} color={fabric} />
          <Box size={[item.width, 0.52, 0.16]} position={[0, 0.48, -item.length * 0.42]} color="#9b8064" />
          <Box size={[0.14, 0.42, item.length]} position={[-item.width * 0.43, 0.38, 0]} color="#9b8064" />
          <Box size={[0.14, 0.42, item.length]} position={[item.width * 0.43, 0.38, 0]} color="#9b8064" />
        </>
      ) : kind === "table" ? (
        <>
          <Box size={[item.width, 0.12, item.length]} position={[0, 0.68, 0]} color={wood} />
          {[-1, 1].flatMap((side) => [-1, 1].map((end) => (
            <Box key={`${side}-${end}`} size={[0.07, 0.64, 0.07]}
              position={[side * item.width * 0.4, 0.34, end * item.length * 0.38]} color="#73543d" />
          )))}
        </>
      ) : kind === "chair" ? (
        <>
          <Box size={[item.width, 0.1, item.length]} position={[0, 0.48, 0]} color={wood} />
          <Box size={[item.width, 0.4, 0.07]} position={[0, 0.7, -item.length * 0.42]} color="#8c694d" />
        </>
      ) : kind === "cabinet" || kind === "wardrobe" ? (
        <>
          <Box size={[item.width, kind === "wardrobe" ? 1.85 : 0.8, item.length]}
            position={[0, kind === "wardrobe" ? 0.95 : 0.45, 0]} color={wood} />
          <Box size={[0.035, 0.09, 0.035]}
            position={[item.width * 0.28, kind === "wardrobe" ? 0.98 : 0.55, item.length * 0.52]} color="#e2c48e" />
        </>
      ) : (
        <>
          <Box size={[item.width, 0.34, item.length]} position={[0, 0.22, 0]} color="#d5d0c4" />
          <Box size={[item.width * 0.72, 0.06, item.length * 0.72]} position={[0, 0.42, 0]} color="#f3f0e9" />
        </>
      )}
    </group>
  );
}

function RoomModel({ room, floorHeight, selected, onSelect }) {
  const width = room.width;
  const length = room.length;
  const garden = room.kind === "garden";
  const balcony = room.kind === "balcony";
  const floorColor = selected ? "#c5ddfa" : garden ? "#78996c" : balcony ? "#a87b50" : "#c8b99f";
  const partitionColor = selected ? "#d8eaff" : "#e8e4dc";
  const wallHeight = Math.min(1.25, floorHeight * 0.43);
  const wallThickness = 0.09;

  return (
    <group
      position={[room.x + width / 2, 0, room.y + length / 2]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(room);
      }}
    >
      <Box size={[width, 0.09, length]} position={[0, 0.035, 0]} color={floorColor} />
      {!garden && !balcony && (
        <>
          <Box size={[width, wallHeight, wallThickness]} position={[0, wallHeight / 2, -length / 2]} color={partitionColor} />
          <Box size={[wallThickness, wallHeight, length]} position={[-width / 2, wallHeight / 2, 0]} color={partitionColor} />
          <Box size={[wallThickness, wallHeight, length]} position={[width / 2, wallHeight / 2, 0]} color={partitionColor} />
        </>
      )}
      {room.kind === "stairs" && Array.from({ length: 8 }, (_, index) => (
        <Box key={index} size={[Math.min(0.9, width * 0.8), 0.12, length / 8]}
          position={[0, 0.15 + index * 0.13, -length / 2 + (index + 0.5) * length / 8]} color="#987554" />
      ))}
      {room.furniture?.map((item, index) => (
        <FurnitureModel key={item.id ?? `${item.kind}-${index}`} item={item} room={room} />
      ))}
      {balcony && (
        <BalconyRail width={width} length={length} height={1.0} />
      )}
      {garden && (
        <group position={[0, 0.12, 0]}>
          {[-0.28, 0.12, 0.38].map((offset, index) => (
            <mesh key={index} position={[offset * width, 0.3, (index - 1) * length * 0.18]} castShadow>
              <sphereGeometry args={[0.28, 10, 8]} />
              <meshStandardMaterial color={index === 1 ? "#547e4c" : "#70945d"} roughness={0.9} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

function BalconyRail({ width, length, height = 1.05 }) {
  const glassHeight = height * 0.72;
  const railColor = "#424b4d";
  return (
    <group position={[0, 0.08, 0]}>
      <Glass size={[width, glassHeight, 0.035]} position={[0, glassHeight / 2, length / 2 - 0.025]} opacity={0.2} />
      <Glass size={[0.035, glassHeight, length]} position={[-width / 2 + 0.02, glassHeight / 2, 0]} opacity={0.2} />
      <Glass size={[0.035, glassHeight, length]} position={[width / 2 - 0.02, glassHeight / 2, 0]} opacity={0.2} />
      <Box size={[width, 0.045, 0.07]} position={[0, height * 0.78, length / 2]} color={railColor} metalness={0.65} />
      <Box size={[0.055, 0.045, length]} position={[-width / 2, height * 0.78, 0]} color={railColor} metalness={0.65} />
      <Box size={[0.055, 0.045, length]} position={[width / 2, height * 0.78, 0]} color={railColor} metalness={0.65} />
      {[-0.48, 0, 0.48].map((offset) => (
        <Box key={offset} size={[0.045, height * 0.8, 0.045]}
          position={[offset * width, height * 0.4, length / 2]} color={railColor} metalness={0.65} />
      ))}
    </group>
  );
}

function StoreyEnvelope({ width, length, height, style }) {
  const wall = 0.16;
  const windowColor = "#26383d";
  const wood = style === "traditional" ? "#76523b" : "#795c43";
  const panes = Math.max(3, Math.min(7, Math.floor(width / 1.7)));
  const paneWidth = (width - 0.5) / panes;

  return (
    <group>
      <Box size={[width, height, wall]} position={[0, height / 2, -length / 2]} color="#e9e7df" />
      <Box size={[wall, height, length]} position={[-width / 2, height / 2, 0]} color="#e6e5df" />
      <Box size={[wall, height, length * 0.42]} position={[width / 2, height / 2, -length * 0.29]} color="#dfded7" />
      <Box size={[width, 0.16, 0.12]} position={[0, 0.15, length / 2]} color={windowColor} metalness={0.45} />
      <Box size={[width, 0.12, 0.12]} position={[0, height - 0.12, length / 2]} color={windowColor} metalness={0.45} />
      {Array.from({ length: panes }, (_, index) => {
        const x = -width / 2 + 0.25 + paneWidth * (index + 0.5);
        return (
          <group key={index}>
            <Glass size={[paneWidth - 0.035, height - 0.43, 0.045]}
              position={[x, height / 2 + 0.03, length / 2]} opacity={0.2} />
            <Box size={[0.055, height - 0.28, 0.09]}
              position={[x - paneWidth / 2, height / 2, length / 2]} color={windowColor} metalness={0.5} />
          </group>
        );
      })}
      <Box size={[width, 0.16, 0.2]} position={[0, height - 0.1, -length / 2 - 0.04]} color="#f5f3ed" />
      {Array.from({ length: Math.min(18, Math.floor(length / 0.28)) }, (_, index) => (
        <Box key={index} size={[0.075, height - 0.32, 0.035]}
          position={[width / 2 + 0.09, height / 2, -length * 0.49 + index * (length * 0.42 / Math.max(1, Math.floor(length / 0.28) - 1))]}
          color={wood} />
      ))}
    </group>
  );
}

function Terrace({ width, length, floorY }) {
  const terraceWidth = Math.max(2.2, width * 0.62);
  const depth = Math.max(0.9, Math.min(1.4, length * 0.16));
  const x = width * 0.15;
  const z = length / 2 + depth / 2 - 0.08;

  return (
    <group position={[x, floorY, z]}>
      <Box size={[terraceWidth, 0.16, depth]} position={[0, -0.02, 0]} color="#f4f2eb" />
      <Box size={[terraceWidth - 0.12, 0.035, depth - 0.12]} position={[0, 0.075, 0]} color="#9b7653" />
      <BalconyRail width={terraceWidth} length={depth} />
      {[-0.28, 0.28].map((offset) => (
        <group key={offset} position={[offset * terraceWidth, 0.12, -depth * 0.18]}>
          <Box size={[0.28, 0.35, 0.28]} position={[0, 0.18, 0]} color="#d7d0c4" />
          <mesh position={[0, 0.55, 0]} castShadow>
            <sphereGeometry args={[0.24, 10, 8]} />
            <meshStandardMaterial color="#5f8052" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Roof({ width, length, y }) {
  return (
    <group position={[0, y, 0]}>
      <Box size={[width + 0.5, 0.22, length + 0.5]} position={[0, 0, 0]} color="#f4f3ee" />
      <Box size={[width + 0.5, 0.3, 0.16]} position={[0, 0.24, -length / 2 - 0.17]} color="#eeece5" />
      <Box size={[0.16, 0.3, length + 0.5]} position={[-width / 2 - 0.17, 0.24, 0]} color="#eeece5" />
      <Glass size={[1.5, 0.09, 1.05]} position={[width * 0.2, 0.17, -length * 0.18]} opacity={0.35} />
      <Box size={[1.62, 0.07, 0.06]} position={[width * 0.2, 0.24, -length * 0.18 - 0.52]} color="#424c50" metalness={0.55} />
      <Box size={[1.62, 0.07, 0.06]} position={[width * 0.2, 0.24, -length * 0.18 + 0.52]} color="#424c50" metalness={0.55} />
      <Box size={[0.06, 0.07, 1.05]} position={[width * 0.2 - 0.78, 0.24, -length * 0.18]} color="#424c50" metalness={0.55} />
      <Box size={[0.06, 0.07, 1.05]} position={[width * 0.2 + 0.78, 0.24, -length * 0.18]} color="#424c50" metalness={0.55} />
      <group position={[-width * 0.22, 0.17, length * 0.12]}>
        {[-0.8, -0.4, 0, 0.4, 0.8].map((offset) => (
          <Box key={offset} size={[0.07, 0.08, 2.0]} position={[offset, 0.65, 0]} color="#72543b" />
        ))}
        {[-0.9, 0.9].map((offset) => (
          <Box key={offset} size={[1.9, 0.08, 0.07]} position={[0, 0.65, offset]} color="#72543b" />
        ))}
        {[-0.85, 0.85].flatMap((x) => [-0.85, 0.85].map((z) => (
          <Box key={`${x}-${z}`} size={[0.075, 0.65, 0.075]} position={[x, 0.32, z]} color="#72543b" />
        )))}
      </group>
    </group>
  );
}

function Tree({ position, scale = 1, color = "#56784c" }) {
  return (
    <group position={position} scale={scale}>
      <Box size={[0.16, 1.05, 0.16]} position={[0, 0.53, 0]} color="#72543c" />
      <mesh position={[0, 1.42, 0]} castShadow>
        <icosahedronGeometry args={[0.72, 1]} />
        <meshStandardMaterial color={color} roughness={0.92} />
      </mesh>
      <mesh position={[0.3, 1.22, 0.12]} castShadow>
        <icosahedronGeometry args={[0.48, 1]} />
        <meshStandardMaterial color="#708e5a" roughness={0.92} />
      </mesh>
    </group>
  );
}

function Landscape({ plotWidth, plotLength, plotCenterX, plotCenterZ }) {
  const padWidth = plotWidth + 3.2;
  const padLength = plotLength + 3.2;
  const trees = [
    [-1, -1, "#526f48"], [1, -1, "#688653"], [-1, 1, "#5d794d"], [1, 1, "#718d5b"],
  ];

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.58, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#aebba4" roughness={1} />
      </mesh>
      <Box size={[padWidth, 0.34, padLength]}
        position={[plotCenterX, -0.38, plotCenterZ]} color="#505c5d" />
      <Box size={[plotWidth + 1.5, 0.08, plotLength + 1.5]}
        position={[plotCenterX, -0.17, plotCenterZ]} color="#889783" />
      {trees.map(([sideX, sideZ, color], index) => (
        <Tree
          key={index}
          position={[
            plotCenterX + sideX * (plotWidth / 2 + 0.86),
            -0.13,
            plotCenterZ + sideZ * (plotLength / 2 + 0.86),
          ]}
          scale={0.62 + (index % 2) * 0.15}
          color={color}
        />
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[plotCenterX + side * (plotWidth / 2 + 0.57), -0.1, plotCenterZ]}>
          {[-0.32, 0, 0.32].map((offset, index) => (
            <mesh key={offset} position={[0, 0.28, offset * plotLength * 0.45]} castShadow>
              <sphereGeometry args={[0.2, 9, 7]} />
              <meshStandardMaterial color={index === 1 ? "#718e5c" : "#829b6b"} roughness={0.95} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export default function ThreeViewer({ project, selectedRoom, onSelectRoom }) {
  const [visibleFloors, setVisibleFloors] = useState(project.floors.map((floor) => floor.index));
  const [roofVisible, setRoofVisible] = useState(true);
  const [view, setView] = useState("exterior");
  useEffect(() => {
    setVisibleFloors(project.floors.map((floor) => floor.index));
  }, [project.id, project.floors.length]);
  const bounds = project.buildable;
  const centerX = bounds.origin_m[0] + bounds.width_m / 2;
  const centerZ = bounds.origin_m[1] + bounds.length_m / 2;
  const rooms = project.floors
    .filter((floor) => visibleFloors.includes(floor.index))
    .flatMap((floor) => floor.rooms.map((room) => ({ ...room, floorIndex: floor.index })));
  const floorCount = project.floors.length;
  const houseColor = project.house.style === "traditional" ? "#875e43" : "#806247";

  return (
    <div className="viewer-shell">
      <div className="viewer-toolbar">
        <div className="floor-toggles">
          {project.floors.map((floor) => (
            <label key={floor.index} className="floor-toggle">
              <input
                type="checkbox"
                checked={visibleFloors.includes(floor.index)}
                onChange={() => setVisibleFloors((current) => current.includes(floor.index)
                  ? current.filter((value) => value !== floor.index) : [...current, floor.index])}
              />
              Floor {floor.index + 1}
            </label>
          ))}
        </div>
        <div className="viewer-actions">
          <button className={view === "exterior" ? "view-active" : ""} onClick={() => setView("exterior")}>Exterior</button>
          <button className={view === "interior" ? "view-active" : ""} onClick={() => setView("interior")}>Interior</button>
          <button onClick={() => setRoofVisible((value) => !value)}>{roofVisible ? "Hide roof" : "Show roof"}</button>
        </div>
      </div>
      <div className="three-canvas">
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ position: [28, 19, 32], fov: 34, near: 0.1, far: 250 }}
          onPointerMissed={() => onSelectRoom(null)}
        >
          <CameraPreset view={view} width={bounds.width_m} length={bounds.length_m} floorCount={floorCount} />
          <color attach="background" args={["#d7e0e3"]} />
          <fog attach="fog" args={["#d7e0e3", 35, 95]} />
          <ambientLight intensity={0.72} />
          <hemisphereLight args={["#f2f6f7", "#7d806e", 0.82]} />
          <directionalLight
            position={[-14, 25, 16]}
            intensity={2.2}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-far={100}
          />
          <directionalLight position={[12, 11, -13]} intensity={0.75} color="#c6d9e2" />
          <group position={[-centerX, 0, -centerZ]}>
            <Landscape
              plotWidth={bounds.plot_width_m}
              plotLength={bounds.plot_length_m}
              plotCenterX={bounds.plot_width_m / 2 - centerX}
              plotCenterZ={bounds.plot_length_m / 2 - centerZ}
            />
            {project.floors.filter((floor) => visibleFloors.includes(floor.index)).map((floor) => {
              const floorY = floor.index * FLOOR_HEIGHT;
              return (
                <group key={`structure-${floor.index}`} position={[0, floorY, 0]}>
                  <Box
                    size={[bounds.width_m + 0.34, 0.2, bounds.length_m + 0.34]}
                    position={[0, -0.08, 0]}
                    color="#f0eee8"
                  />
                  <StoreyEnvelope
                    width={bounds.width_m}
                    length={bounds.length_m}
                    height={FLOOR_HEIGHT}
                    style={project.house.style}
                  />
                </group>
              );
            })}
            {rooms.map((room) => (
              <group
                key={`${room.floorIndex}-${room.id ?? room.name}`}
                position={[0, room.floorIndex * FLOOR_HEIGHT, 0]}
              >
                <RoomModel
                  room={room}
                  floorHeight={FLOOR_HEIGHT}
                  selected={room.id === selectedRoom?.id}
                  onSelect={onSelectRoom}
                />
              </group>
            ))}
            {project.floors.filter((floor) => floor.index > 0).map((floor) => (
              <Terrace
                key={`terrace-${floor.index}`}
                width={bounds.width_m}
                length={bounds.length_m}
                floorY={floor.index * FLOOR_HEIGHT}
              />
            ))}
            {roofVisible && <Roof width={bounds.width_m} length={bounds.length_m} y={floorCount * FLOOR_HEIGHT} />}
          </group>
          <ContactShadows
            position={[0, -0.15, 0]}
            opacity={0.3}
            scale={Math.max(bounds.plot_width_m, bounds.plot_length_m) * 1.8}
            blur={2.4}
            far={Math.max(bounds.plot_width_m, bounds.plot_length_m) * 1.1}
          />
          <OrbitControls
            makeDefault
            target={[0, (floorCount * FLOOR_HEIGHT) / 2, 0]}
            minDistance={Math.max(4, Math.max(bounds.width_m, bounds.length_m) * 0.45)}
            maxDistance={Math.max(60, Math.max(bounds.width_m, bounds.length_m) * 4)}
            maxPolarAngle={Math.PI * 0.49}
          />
        </Canvas>
        <div className="render-badge"><span /> Architectural 3D concept</div>
      </div>
      <div className="viewer-caption">Drag to orbit · Scroll to zoom · Right-drag to pan · Select a room to inspect</div>
    </div>
  );
}
