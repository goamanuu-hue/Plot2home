import pytest

from app.schemas import HouseInput, PlotInput
from app.services.planner import calculate_buildable, generate_plan


def test_plot_calculation_converts_feet_and_applies_setbacks():
    plot = PlotInput(
        width=40,
        length=60,
        unit="ft",
        setbacks={"front": 5, "rear": 5, "left": 4, "right": 4},
    )
    result = calculate_buildable(plot)
    assert result["width"] == pytest.approx(32)
    assert result["length"] == pytest.approx(50)
    assert result["area"] == pytest.approx(1600)


def test_generated_rooms_are_inside_buildable_boundary_and_do_not_overlap():
    plot = PlotInput(width=14, length=18, setbacks={"front": 1, "rear": 1, "left": 1, "right": 1})
    rooms = generate_plan(plot, HouseInput(bedrooms=2, bathrooms=2, study_room=True))
    bounds = calculate_buildable(plot)
    assert len(rooms) == 8
    for room in rooms:
        assert room["x"] >= bounds["origin_m"][0]
        assert room["x"] + room["width"] <= bounds["origin_m"][0] + bounds["width_m"] + 1e-6
        assert room["y"] + room["length"] <= bounds["origin_m"][1] + bounds["length_m"] + 1e-6
    for index, room in enumerate(rooms):
        for other in rooms[index + 1:]:
            assert min(room["x"] + room["width"], other["x"] + other["width"]) <= max(room["x"], other["x"]) + 1e-6 or min(room["y"] + room["length"], other["y"] + other["length"]) <= max(room["y"], other["y"]) + 1e-6


@pytest.mark.parametrize("floor_count", [3, 4])
def test_three_and_four_floor_plans_duplicate_only_ground_floor_rooms(floor_count):
    plot = PlotInput(width=28, length=32, setbacks={"front": 1, "rear": 1, "left": 1, "right": 1})
    house = HouseInput(floors=floor_count, bedrooms=1, bathrooms=1, parking=True, garden=True)

    rooms = generate_plan(plot, house)

    for floor_index in range(floor_count):
        floor_rooms = [room for room in rooms if room["floor"] == floor_index]
        room_names = [room["name"] for room in floor_rooms]
        assert len(room_names) == len(set(room_names))
        if floor_index == 0:
            assert {room["kind"] for room in floor_rooms} >= {"parking", "garden"}
        else:
            assert not {room["kind"] for room in floor_rooms} & {"parking", "garden"}
            assert len(floor_rooms) == 6


def test_setbacks_that_remove_entire_plot_are_rejected():
    with pytest.raises(ValueError, match="leave no buildable area"):
        calculate_buildable(PlotInput(width=5, length=6, setbacks={"front": 3, "rear": 3, "left": 3, "right": 3}))
