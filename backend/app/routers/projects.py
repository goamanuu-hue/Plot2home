from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..db import get_db
from ..models import CostEstimate, DesignSettings, Floor, Furniture, PlotDetail, Project, Room
from ..schemas import CostRates, FurnitureEdit, ProjectInput, RoomEdit
from ..services.estimator import estimate_cost
from ..services.pdf_export import create_blueprint_pdf
from ..services.planner import calculate_buildable, generate_plan
from ..services.recommendations import recommend

router = APIRouter(prefix="/api/projects", tags=["projects"])


def load_project(db: Session, project_id: int) -> Project:
    project = db.scalar(
        select(Project)
        .where(Project.id == project_id)
        .options(
            selectinload(Project.plot),
            selectinload(Project.floors).selectinload(Floor.rooms).selectinload(Room.furniture),
            selectinload(Project.settings),
            selectinload(Project.estimate),
        )
    )
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project


def project_dict(project: Project) -> dict:
    plot = {
        "width": project.plot.width,
        "length": project.plot.length,
        "unit": project.plot.unit,
        "shape": project.plot.shape,
        "road_side": project.plot.road_side,
        "setbacks": project.plot.setbacks,
    }
    bounds = calculate_buildable_from_saved(project.plot)
    floors = []
    for floor in sorted(project.floors, key=lambda item: item.index):
        floors.append({
            "index": floor.index,
            "height": floor.height,
            "rooms": [
                {
                    "id": room.id,
                    "name": room.name,
                    "kind": room.kind,
                    "x": room.x,
                    "y": room.y,
                    "width": room.width,
                    "length": room.length,
                    "area": room.area,
                    "floor": floor.index,
                    "furniture": [
                        {"id": item.id, "kind": item.kind, "x": item.x, "y": item.y,
                         "width": item.width, "length": item.length, "rotation": item.rotation}
                        for item in room.furniture
                    ],
                }
                for room in floor.rooms
            ],
        })
    estimate = {
        "currency": project.estimate.rates.get("currency", "USD"),
        "rates": project.estimate.rates,
        "quantities": project.estimate.quantities.get("quantities", {}),
        "breakdown": project.estimate.quantities.get("breakdown", {}),
        "total": project.estimate.total,
        "disclaimer": project.estimate.quantities.get("disclaimer", ""),
    }
    return {
        "id": project.id,
        "title": project.title,
        "created_at": project.created_at.isoformat(),
        "updated_at": project.updated_at.isoformat(),
        "plot": plot,
        "house": project.settings.house,
        "floors": floors,
        "buildable": bounds,
        "estimate": estimate,
        "recommendations": project.settings.recommendations,
    }


def calculate_buildable_from_saved(plot: PlotDetail) -> dict:
    from ..schemas import PlotInput
    return calculate_buildable(PlotInput(
        width=plot.width,
        length=plot.length,
        unit=plot.unit,
        shape=plot.shape,
        road_side=plot.road_side,
        setbacks=plot.setbacks,
    ))


def recalculate_project_estimate(project: Project) -> None:
    rooms = [
        {"kind": room.kind, "width": room.width, "length": room.length, "area": room.area}
        for floor in project.floors for room in floor.rooms
    ]
    estimate = estimate_cost(rooms, project.floors, project.estimate.rates)
    project.estimate.quantities = estimate
    project.estimate.total = estimate["total"]


def write_project(db: Session, payload: ProjectInput, project: Project | None = None) -> Project:
    buildable = calculate_buildable(payload.plot)
    rooms = generate_plan(payload.plot, payload.house)
    rates = payload.rates.model_dump()
    estimate = estimate_cost(rooms, [], rates)
    recommendations = recommend(buildable, payload.house.model_dump(), rooms)
    if project is None:
        project = Project(title=payload.title)
        db.add(project)
        db.flush()
    else:
        project.title = payload.title
        project.floors.clear()
        project.plot = None
        project.settings = None
        project.estimate = None
        db.flush()
    project.plot = PlotDetail(
        width=payload.plot.width,
        length=payload.plot.length,
        unit=payload.plot.unit,
        shape=payload.plot.shape,
        road_side=payload.plot.road_side,
        setbacks=payload.plot.setbacks.model_dump(),
    )
    floor_count = payload.house.floors
    for floor_index in range(floor_count):
        floor = Floor(index=floor_index, height=3.0)
        for room_data in (room for room in rooms if room["floor"] == floor_index):
            room = Room(**{key: room_data[key] for key in ("name", "kind", "x", "y", "width", "length", "area")})
            floor.rooms.append(room)
            if room.kind == "bedroom":
                room.furniture.append(Furniture(kind="bed", x=room.x + 0.35, y=room.y + 0.35, width=1.6, length=2.0))
                room.furniture.append(Furniture(
                    kind="wardrobe", x=room.x + room.width - 0.75, y=room.y + 0.3, width=0.5, length=1.2,
                ))
            elif room.kind == "living_room":
                room.furniture.append(Furniture(kind="sofa", x=room.x + 0.3, y=room.y + 0.3, width=2.0, length=0.9))
            elif room.kind == "dining_room":
                room.furniture.append(Furniture(kind="table", x=room.x + 0.8, y=room.y + 0.8, width=1.0, length=0.7))
                room.furniture.append(Furniture(kind="chair", x=room.x + 0.25, y=room.y + 0.9, width=0.35, length=0.35))
                room.furniture.append(Furniture(kind="chair", x=room.x + room.width - 0.6, y=room.y + 0.9, width=0.35, length=0.35))
            elif room.kind == "kitchen":
                room.furniture.append(Furniture(kind="cabinet", x=room.x + 0.2, y=room.y + 0.2, width=0.6, length=min(2.0, room.length - 0.4)))
            elif room.kind == "bathroom":
                room.furniture.append(Furniture(kind="toilet", x=room.x + 0.2, y=room.y + 0.2, width=0.4, length=0.7))
                room.furniture.append(Furniture(kind="basin", x=room.x + room.width - 0.65, y=room.y + 0.2, width=0.45, length=0.4))
                room.furniture.append(Furniture(kind="shower", x=room.x + room.width - 0.85, y=room.y + room.length - 0.95, width=0.65, length=0.65))
        project.floors.append(floor)
    project.settings = DesignSettings(house=payload.house.model_dump(), recommendations=recommendations)
    project.estimate = CostEstimate(rates=rates, quantities=estimate, total=estimate["total"])
    project.updated_at = datetime.now(timezone.utc)
    db.commit()
    return load_project(db, project.id)


@router.post("", status_code=201)
def create_project(payload: ProjectInput, db: Session = Depends(get_db)):
    try:
        return project_dict(write_project(db, payload))
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("")
def list_projects(db: Session = Depends(get_db)):
    projects = db.scalars(select(Project).options(selectinload(Project.plot), selectinload(Project.floors))).all()
    return [
        {
            "id": item.id,
            "title": item.title,
            "updated_at": item.updated_at.isoformat(),
            "plot_area": round(item.plot.width * item.plot.length, 2),
            "unit": item.plot.unit,
            "floors": len(item.floors),
        }
        for item in sorted(projects, key=lambda project: project.updated_at, reverse=True)
    ]


@router.get("/{project_id}")
def get_project(project_id: int, db: Session = Depends(get_db)):
    return project_dict(load_project(db, project_id))


@router.get("/{project_id}/model")
def get_model_data(project_id: int, db: Session = Depends(get_db)):
    project = project_dict(load_project(db, project_id))
    return {
        "units": "m",
        "style": project["house"]["style"],
        "buildable": project["buildable"],
        "floors": project["floors"],
    }


@router.put("/{project_id}")
def update_project(project_id: int, payload: ProjectInput, db: Session = Depends(get_db)):
    project = load_project(db, project_id)
    try:
        return project_dict(write_project(db, payload, project))
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/{project_id}/duplicate", status_code=201)
def duplicate_project(project_id: int, db: Session = Depends(get_db)):
    source = project_dict(load_project(db, project_id))
    payload = ProjectInput(
        title=f"{source['title']} (copy)",
        plot=source["plot"],
        house=source["house"],
        rates=source["estimate"]["rates"],
    )
    try:
        return project_dict(write_project(db, payload))
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.delete("/{project_id}", status_code=204)
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    db.delete(project)
    db.commit()
    return Response(status_code=204)


@router.put("/{project_id}/rooms")
def edit_rooms(project_id: int, payload: RoomEdit, db: Session = Depends(get_db)):
    project = load_project(db, project_id)
    bounds = calculate_buildable_from_saved(project.plot)
    placements = [room.model_dump() for room in payload.rooms]
    if not placements:
        raise HTTPException(status_code=422, detail="A project must contain at least one room.")
    from ..services.planner import validate_room_geometry
    try:
        validate_room_geometry(placements, bounds)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    floors_by_index = {floor.index: floor for floor in project.floors}
    if any(item["floor"] not in floors_by_index for item in placements):
        raise HTTPException(status_code=422, detail="Room edit references a floor that does not exist.")
    existing = {room.id: room for floor in project.floors for room in floor.rooms}
    seen_ids = set()
    retained_ids = set()
    for item in placements:
        room = existing.get(item["id"]) if item["id"] is not None else None
        if room is not None:
            if room.id in seen_ids:
                raise HTTPException(status_code=422, detail="A room may only appear once in an edit.")
            seen_ids.add(room.id)
            retained_ids.add(room.id)
            room.floor = floors_by_index[item["floor"]]
            room.name, room.kind = item["name"], item["kind"]
            room.x, room.y = item["x"], item["y"]
            room.width, room.length = item["width"], item["length"]
            room.area = item["width"] * item["length"]
        else:
            floors_by_index[item["floor"]].rooms.append(Room(
                name=item["name"], kind=item["kind"], x=item["x"], y=item["y"],
                width=item["width"], length=item["length"], area=item["width"] * item["length"],
            ))
    for room_id, room in existing.items():
        if room_id not in retained_ids:
            db.delete(room)
    recalculate_project_estimate(project)
    project.updated_at = datetime.now(timezone.utc)
    db.commit()
    return project_dict(load_project(db, project.id))


@router.put("/{project_id}/estimate")
def update_project_estimate(project_id: int, rates: CostRates, db: Session = Depends(get_db)):
    project = load_project(db, project_id)
    project.estimate.rates = rates.model_dump()
    recalculate_project_estimate(project)
    project.updated_at = datetime.now(timezone.utc)
    db.commit()
    return project_dict(load_project(db, project.id))


@router.put("/{project_id}/furniture")
def edit_furniture(project_id: int, payload: FurnitureEdit, db: Session = Depends(get_db)):
    project = load_project(db, project_id)
    rooms = {room.id: room for floor in project.floors for room in floor.rooms}
    accepted: dict[int, list[dict]] = {}
    for item_model in payload.furniture:
        item = item_model.model_dump()
        room = rooms.get(item["room_id"])
        if room is None:
            raise HTTPException(status_code=422, detail="Furniture references a room that does not exist.")
        if item["rotation"] in (90, 270):
            footprint_width, footprint_length = item["length"], item["width"]
        else:
            footprint_width, footprint_length = item["width"], item["length"]
        if (
            item["x"] < room.x or item["y"] < room.y
            or item["x"] + footprint_width > room.x + room.width
            or item["y"] + footprint_length > room.y + room.length
        ):
            raise HTTPException(status_code=422, detail=f"{item['kind']} does not fit inside {room.name}.")
        for other in accepted.setdefault(room.id, []):
            overlap_x = min(item["x"] + footprint_width, other["x"] + other["footprint_width"]) - max(item["x"], other["x"])
            overlap_y = min(item["y"] + footprint_length, other["y"] + other["footprint_length"]) - max(item["y"], other["y"])
            if overlap_x > 1e-6 and overlap_y > 1e-6:
                raise HTTPException(status_code=422, detail=f"{item['kind']} overlaps {other['kind']} in {room.name}.")
        item["footprint_width"] = footprint_width
        item["footprint_length"] = footprint_length
        accepted[room.id].append(item)

    for room in rooms.values():
        room.furniture.clear()
    for room_id, items in accepted.items():
        room = rooms[room_id]
        for item in items:
            room.furniture.append(Furniture(
                kind=item["kind"], x=item["x"], y=item["y"], width=item["width"],
                length=item["length"], rotation=item["rotation"],
            ))
    project.updated_at = datetime.now(timezone.utc)
    db.commit()
    return project_dict(load_project(db, project.id))


@router.get("/{project_id}/export.pdf")
def export_project_pdf(project_id: int, db: Session = Depends(get_db)):
    document = create_blueprint_pdf(project_dict(load_project(db, project_id)))
    return Response(
        content=document,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="plot2home-{project_id}.pdf"'},
    )
