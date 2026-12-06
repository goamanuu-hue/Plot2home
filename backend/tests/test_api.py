import os

from fastapi.testclient import TestClient

os.environ["PLOT2HOME_DATABASE_URL"] = "sqlite://"

from app.main import app

client = TestClient(app)


def test_calculate_plot_endpoint():
    response = client.post("/api/plot/calculate", json={
        "width": 12, "length": 16, "unit": "m",
        "setbacks": {"front": 1, "rear": 1, "left": 1, "right": 1},
    })
    assert response.status_code == 200
    assert response.json()["area"] == 140


def test_blueprint_cost_and_3d_model_endpoints():
    payload = {
        "plot": {"width": 14, "length": 18, "unit": "m",
                 "setbacks": {"front": 1, "rear": 1, "left": 1, "right": 1}},
        "house": {"bedrooms": 1, "bathrooms": 1},
    }
    blueprint = client.post("/api/blueprint/generate", json=payload)
    assert blueprint.status_code == 200
    assert blueprint.json()["rooms"]
    alternate = client.post("/api/plan/generate", json={**payload, "alternative": 1})
    assert alternate.status_code == 200
    assert alternate.json()["rooms"][0]["x"] != blueprint.json()["rooms"][0]["x"]
    estimate = client.post("/api/cost/estimate", json=payload)
    assert estimate.status_code == 200
    assert estimate.json()["total"] > 0
    created = client.post("/api/projects", json={**payload, "title": "Model API home"}).json()
    model = client.get(f"/api/projects/{created['id']}/model")
    assert model.status_code == 200
    assert model.json()["units"] == "m"
    assert model.json()["floors"]
    assert client.delete(f"/api/projects/{created['id']}").status_code == 204


def test_project_crud_duplicate_export_and_validation():
    payload = {
        "title": "API test home",
        "plot": {"width": 13, "length": 17, "unit": "m",
                 "setbacks": {"front": 1, "rear": 1, "left": 1, "right": 1}},
        "house": {"bedrooms": 2, "bathrooms": 1, "floors": 2},
    }
    created = client.post("/api/projects", json=payload)
    assert created.status_code == 201
    project_id = created.json()["id"]
    assert len(created.json()["floors"]) == 2
    assert len(created.json()["floors"][1]["rooms"]) > 0
    assert client.get(f"/api/projects/{project_id}").status_code == 200
    update = client.put(f"/api/projects/{project_id}", json={**payload, "title": "Updated API home"})
    assert update.status_code == 200
    assert update.json()["title"] == "Updated API home"
    pdf_response = client.get(f"/api/projects/{project_id}/export.pdf")
    assert pdf_response.headers["content-type"] == "application/pdf"
    assert pdf_response.content.count(b"/Type /Page\n") == 2
    duplicate = client.post(f"/api/projects/{project_id}/duplicate")
    assert duplicate.status_code == 201
    assert duplicate.json()["title"].endswith("(copy)")
    assert client.delete(f"/api/projects/{duplicate.json()['id']}").status_code == 204
    assert client.delete(f"/api/projects/{project_id}").status_code == 204


def test_room_edits_preserve_furniture_and_furniture_collision_is_rejected():
    payload = {
        "title": "Editable home",
        "plot": {"width": 14, "length": 18, "unit": "m",
                 "setbacks": {"front": 1, "rear": 1, "left": 1, "right": 1}},
        "house": {"bedrooms": 1, "bathrooms": 1, "dining_room": False},
    }
    created = client.post("/api/projects", json=payload).json()
    project_id = created["id"]
    rooms = [room for floor in created["floors"] for room in floor["rooms"]]
    too_small = [{key: room[key] for key in ("id", "name", "kind", "x", "y", "width", "length", "floor")} for room in rooms]
    bedroom = next(room for room in too_small if room["kind"] == "bedroom")
    bedroom["width"] = 1
    invalid_edit = client.put(f"/api/projects/{project_id}/rooms", json={"rooms": too_small})
    assert invalid_edit.status_code == 422
    assert "minimum planned dimensions" in invalid_edit.json()["detail"]
    original_area = created["estimate"]["quantities"]["floor_area_m2"]
    living_room = next(room for room in rooms if room["kind"] == "living_room")
    living_room["width"] += 0.1
    edited = client.put(f"/api/projects/{project_id}/rooms", json={
        "rooms": [{key: room[key] for key in ("id", "name", "kind", "x", "y", "width", "length", "floor")} for room in rooms],
    })
    assert edited.status_code == 200
    assert edited.json()["estimate"]["quantities"]["floor_area_m2"] > original_area
    updated_estimate = client.put(f"/api/projects/{project_id}/estimate", json={
        "construction_per_sqm": 1000, "wall_finish_per_sqm": 18,
        "flooring_per_sqm": 30, "currency": "USD",
    })
    assert updated_estimate.status_code == 200
    assert updated_estimate.json()["estimate"]["rates"]["construction_per_sqm"] == 1000
    assert updated_estimate.json()["estimate"]["quantities"]["floor_area_m2"] == edited.json()["estimate"]["quantities"]["floor_area_m2"]
    sofa_room = next(room for floor in edited.json()["floors"] for room in floor["rooms"] if room["kind"] == "living_room")
    assert sofa_room["furniture"]
    furniture = [
        {"room_id": room["id"], "kind": item["kind"], "x": item["x"], "y": item["y"],
         "width": item["width"], "length": item["length"], "rotation": item["rotation"]}
        for floor in edited.json()["floors"] for room in floor["rooms"] for item in room["furniture"]
    ]
    sofa = next(item for item in furniture if item["room_id"] == sofa_room["id"])
    collision = {**sofa, "kind": "chair"}
    response = client.put(f"/api/projects/{project_id}/furniture", json={"furniture": furniture + [collision]})
    assert response.status_code == 422
    assert "overlaps" in response.json()["detail"]
    rotated = {**sofa, "x": sofa_room["x"] + 0.3, "y": sofa_room["y"] + 0.3, "rotation": 90}
    saved_furniture = client.put(f"/api/projects/{project_id}/furniture", json={"furniture": [rotated]})
    assert saved_furniture.status_code == 200
    saved_room = next(room for floor in saved_furniture.json()["floors"] for room in floor["rooms"] if room["id"] == sofa_room["id"])
    assert saved_room["furniture"][0]["rotation"] == 90
    assert client.delete(f"/api/projects/{project_id}").status_code == 204


def test_plan_endpoint_returns_actionable_fit_error():
    response = client.post("/api/plan/generate", json={
        "plot": {"width": 4, "length": 5, "unit": "m",
                 "setbacks": {"front": 3, "rear": 3, "left": 3, "right": 3}},
        "house": {"bedrooms": 4, "bathrooms": 3},
    })
    assert response.status_code == 422
    assert "Setbacks leave no buildable area" in response.json()["detail"]
