from fastapi import APIRouter, HTTPException

from ..schemas import CostEstimateInput, PlanInput, PlotInput
from ..services.estimator import estimate_cost
from ..services.planner import calculate_buildable, generate_plan

router = APIRouter(prefix="/api", tags=["design"])


@router.post("/plot/calculate")
def plot_calculation(plot: PlotInput):
    try:
        return calculate_buildable(plot)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/blueprint/generate")
@router.post("/plan/generate")
def plan_generation(request: PlanInput):
    try:
        buildable = calculate_buildable(request.plot)
        rooms = generate_plan(request.plot, request.house, request.alternative)
        return {"buildable": buildable, "rooms": rooms, "alternative": request.alternative}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/cost/estimate")
def cost_estimation(request: CostEstimateInput):
    try:
        rooms = generate_plan(request.plot, request.house)
        return estimate_cost(rooms, [], request.rates.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
