def recommend(plot: dict, house: dict, rooms: list[dict]) -> list[str]:
    notes = [
        "Conceptual planning only: have a locally qualified architect verify dimensions, structure, egress, and building regulations."
    ]
    if plot["width_m"] >= 6:
        notes.append("Place frequently used rooms along the wider exterior edges to improve daylight and cross-ventilation options.")
    else:
        notes.append("Consider high-level windows or a lightwell where permitted to bring daylight into the narrower plan.")
    if house["floors"] > 1:
        notes.append("Keep the stair near the circulation core and align wet rooms between floors to simplify service routing.")
    if house["bedrooms"] >= 3:
        notes.append("Group bedrooms away from the living area to improve privacy and reduce noise transfer.")
    floor_area = sum(room["area"] for room in rooms if room["floor"] == 0)
    if floor_area > plot["area"] * 0.82:
        notes.append("The room layout uses most of the buildable footprint; consider reducing room sizes to allow circulation and wall thickness.")
    notes.append(f"The {house['style']} style can be expressed through facade materials and shading; this concept does not assess local climate data.")
    return notes
