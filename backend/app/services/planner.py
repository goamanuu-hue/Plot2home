import math

import numpy as np

from ..schemas import HouseInput, PlotInput

METER_PER_FOOT = 0.3048

ROOM_SIZES = {
    "living_room": ("Living room", 3.4, 3.5),
    "bedroom": ("Bedroom", 3.0, 3.2),
    "bathroom": ("Bathroom", 1.5, 2.0),
    "kitchen": ("Kitchen", 2.4, 2.8),
    "dining_room": ("Dining room", 2.4, 2.5),
    "study_room": ("Study", 2.0, 2.2),
    "parking": ("Parking", 2.8, 5.0),
    "balcony": ("Balcony", 1.2, 2.4),
    "garden": ("Garden", 2.5, 3.0),
    "stairs": ("Staircase", 1.0, 3.0),
}


def to_meters(value: float, unit: str) -> float:
    return value * METER_PER_FOOT if unit == "ft" else value


def from_meters(value: float, unit: str) -> float:
    return value / METER_PER_FOOT if unit == "ft" else value


def calculate_buildable(plot: PlotInput) -> dict:
    width_m = to_meters(plot.width, plot.unit)
    length_m = to_meters(plot.length, plot.unit)
    setbacks = {key: to_meters(value, plot.unit) for key, value in plot.setbacks.model_dump().items()}
    build_width = width_m - setbacks["left"] - setbacks["right"]
    build_length = length_m - setbacks["front"] - setbacks["rear"]
    if build_width <= 0 or build_length <= 0:
        raise ValueError("Setbacks leave no buildable area. Reduce the setbacks or increase the plot dimensions.")
    plot_area = width_m * length_m
    buildable_area = build_width * build_length
    factor = 1 / (METER_PER_FOOT**2) if plot.unit == "ft" else 1
    return {
        "width": from_meters(build_width, plot.unit),
        "length": from_meters(build_length, plot.unit),
        "area": buildable_area * factor,
        "plot_area": plot_area * factor,
        "unit": plot.unit,
        "area_unit": "ft²" if plot.unit == "ft" else "m²",
        "origin_m": [setbacks["left"], setbacks["front"]],
        "width_m": build_width,
        "length_m": build_length,
        "plot_width_m": width_m,
        "plot_length_m": length_m,
        "setbacks_m": setbacks,
    }


def requested_rooms(house: HouseInput) -> list[tuple[str, str, float, float]]:
    requested: list[tuple[str, str, float, float]] = []
    if house.living_room:
        requested.append(("living_room", *ROOM_SIZES["living_room"]))
    requested.extend(("bedroom", f"Bedroom {i + 1}", 3.0, 3.2) for i in range(house.bedrooms))
    requested.extend(("bathroom", f"Bathroom {i + 1}", 1.5, 2.0) for i in range(house.bathrooms))
    for kind, enabled in (
        ("kitchen", house.kitchen),
        ("dining_room", house.dining_room),
        ("study_room", house.study_room),
        ("parking", house.parking),
        ("balcony", house.balcony),
        ("garden", house.garden),
    ):
        if enabled:
            name, width, length = ROOM_SIZES[kind]
            requested.append((kind, name, width, length))
    if house.floors > 1:
        requested.append(("stairs", *ROOM_SIZES["stairs"]))
    return requested


def generate_plan(plot: PlotInput, house: HouseInput, alternative: int = 0) -> list[dict]:
    bounds = calculate_buildable(plot)
    width = bounds["width_m"]
    length = bounds["length_m"]
    rooms = requested_rooms(house)
    if not rooms:
        raise ValueError("Select at least one room to generate a floor plan.")
    room_count = len(rooms)
    candidate_columns = range(1, room_count + 1)
    candidates = []
    for columns in candidate_columns:
        rows = math.ceil(room_count / columns)
        cell_width, cell_length = width / columns, length / rows
        scale = min(
            1.0,
            min(cell_width / room[2] for room in rooms),
            min(cell_length / room[3] for room in rooms),
        )
        candidates.append((scale, -abs(cell_width / cell_length - 1), columns, rows))
    candidates.sort(reverse=True)
    if alternative >= len(candidates):
        alternative = alternative % len(candidates)
    _, _, columns, rows = candidates[alternative]
    cell_width, cell_length = width / columns, length / rows
    min_scale = min(
        cell_width / room[2] for room in rooms
    )
    min_scale = min(min_scale, min(cell_length / room[3] for room in rooms))
    if min_scale < 1.0 - 1e-6:
        needed = sum(room[2] * room[3] for room in rooms)
        available = width * length
        raise ValueError(
            f"The requested rooms do not fit the minimum room dimensions in the buildable area "
            f"({available:.1f} m² available; approximately {needed:.1f} m² of minimum room area requested). "
            "Increase the plot/buildable area or reduce the room count."
        )

    placements = []
    for index, (kind, name, min_width, min_length) in enumerate(rooms):
        row, column = divmod(index, columns)
        room_width = min(cell_width, min_width * 1.25)
        room_length = min(cell_length, min_length * 1.25)
        x = bounds["origin_m"][0] + column * cell_width + (cell_width - room_width) / 2
        y = bounds["origin_m"][1] + row * cell_length + (cell_length - room_length) / 2
        placements.append({
            "name": name,
            "kind": kind,
            "x": round(x, 6),
            "y": round(y, 6),
            "width": round(room_width, 6),
            "length": round(room_length, 6),
            "area": round(float(np.float64(room_width) * np.float64(room_length)), 2),
            "floor": 0,
        })

    upper_rooms = [
        room.copy() for room in placements
        if room["kind"] not in {"parking", "garden"}
    ]
    for floor_index in range(1, house.floors):
        placements.extend({**room, "floor": floor_index} for room in upper_rooms)
    validate_room_geometry(placements, bounds)
    return placements


def validate_room_geometry(rooms: list[dict], bounds: dict, tolerance: float = 1e-5) -> None:
    x_min, y_min = bounds["origin_m"]
    x_max, y_max = x_min + bounds["width_m"], y_min + bounds["length_m"]
    for room in rooms:
        if room["kind"] in ROOM_SIZES:
            _, minimum_width, minimum_length = ROOM_SIZES[room["kind"]]
            if room["width"] < minimum_width - tolerance or room["length"] < minimum_length - tolerance:
                raise ValueError(
                    f"{room['name']} is below its minimum planned dimensions "
                    f"({minimum_width:.1f} x {minimum_length:.1f} m)."
                )
        if (
            room["x"] < x_min - tolerance
            or room["y"] < y_min - tolerance
            or room["x"] + room["width"] > x_max + tolerance
            or room["y"] + room["length"] > y_max + tolerance
        ):
            raise ValueError(f"{room['name']} extends beyond the buildable boundary.")
    for index, room in enumerate(rooms):
        for other in rooms[index + 1 :]:
            if room["floor"] != other["floor"]:
                continue
            overlap_x = min(room["x"] + room["width"], other["x"] + other["width"]) - max(room["x"], other["x"])
            overlap_y = min(room["y"] + room["length"], other["y"] + other["length"]) - max(room["y"], other["y"])
            if overlap_x > tolerance and overlap_y > tolerance:
                raise ValueError(f"{room['name']} overlaps {other['name']}.")
