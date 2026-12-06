def estimate_cost(rooms: list[dict], floors: list[dict], rates: dict) -> dict:
    floor_area_m2 = sum(room["area"] for room in rooms if room["kind"] != "garden")
    perimeter_m = sum(2 * (room["width"] + room["length"]) for room in rooms if room["kind"] != "garden")
    wall_area_m2 = perimeter_m * 3.0 * 0.55
    quantities = {
        "floor_area_m2": round(floor_area_m2, 2),
        "wall_area_m2": round(wall_area_m2, 2),
        "flooring_area_m2": round(floor_area_m2, 2),
        "paint_area_m2": round(wall_area_m2, 2),
        "concrete_m3": round(floor_area_m2 * 0.12, 2),
        "masonry_m3": round(wall_area_m2 * 0.15, 2),
        "assumptions": "Preliminary allowance: 3 m wall height, 55% net wall coverage, 120 mm floor slab, 150 mm wall thickness. Not a bill of quantities.",
    }
    construction = floor_area_m2 * rates["construction_per_sqm"]
    finish = wall_area_m2 * rates["wall_finish_per_sqm"]
    flooring = floor_area_m2 * rates["flooring_per_sqm"]
    breakdown = {
        "construction": round(construction, 2),
        "wall_finish": round(finish, 2),
        "flooring": round(flooring, 2),
    }
    return {
        "currency": rates["currency"],
        "quantities": quantities,
        "breakdown": breakdown,
        "total": round(sum(breakdown.values()), 2),
        "disclaimer": "Preliminary planning estimate only. Rates, structure, site conditions, taxes, and local labour costs are not verified.",
    }
