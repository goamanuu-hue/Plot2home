from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class Setbacks(BaseModel):
    front: float = Field(default=1.5, ge=0)
    rear: float = Field(default=1.0, ge=0)
    left: float = Field(default=1.0, ge=0)
    right: float = Field(default=1.0, ge=0)


class PlotInput(BaseModel):
    width: float = Field(gt=0, le=10000)
    length: float = Field(gt=0, le=10000)
    unit: Literal["m", "ft"] = "m"
    shape: Literal["rectangle"] = "rectangle"
    road_side: Literal["front", "rear", "left", "right"] = "front"
    setbacks: Setbacks = Field(default_factory=Setbacks)


class HouseInput(BaseModel):
    floors: int = Field(default=1, ge=1, le=4)
    bedrooms: int = Field(default=2, ge=0, le=12)
    bathrooms: int = Field(default=1, ge=0, le=12)
    kitchen: bool = True
    living_room: bool = True
    dining_room: bool = True
    parking: bool = False
    balcony: bool = False
    garden: bool = False
    study_room: bool = False
    style: Literal["modern", "minimalist", "traditional", "luxury"] = "modern"


class CostRates(BaseModel):
    construction_per_sqm: float = Field(default=1100, ge=0)
    wall_finish_per_sqm: float = Field(default=18, ge=0)
    flooring_per_sqm: float = Field(default=30, ge=0)
    currency: str = Field(default="USD", min_length=3, max_length=6)


class CostEstimateInput(BaseModel):
    plot: PlotInput
    house: HouseInput = Field(default_factory=HouseInput)
    rates: CostRates = Field(default_factory=CostRates)


class ProjectInput(BaseModel):
    title: str = Field(default="My Plot2Home design", min_length=1, max_length=160)
    plot: PlotInput
    house: HouseInput = Field(default_factory=HouseInput)
    rates: CostRates = Field(default_factory=CostRates)


class RoomPlacement(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int | None = None
    name: str
    kind: Literal[
        "living_room", "bedroom", "bathroom", "kitchen", "dining_room",
        "study_room", "parking", "balcony", "garden", "stairs",
    ]
    x: float = Field(ge=0)
    y: float = Field(ge=0)
    width: float = Field(gt=0)
    length: float = Field(gt=0)
    floor: int = Field(default=0, ge=0)


class PlanInput(BaseModel):
    plot: PlotInput
    house: HouseInput = Field(default_factory=HouseInput)
    alternative: int = Field(default=0, ge=0, le=2)


class RoomEdit(BaseModel):
    rooms: list[RoomPlacement]


class FurniturePlacement(BaseModel):
    id: int | None = None
    room_id: int = Field(gt=0)
    kind: str = Field(min_length=1, max_length=40)
    x: float = Field(ge=0)
    y: float = Field(ge=0)
    width: float = Field(gt=0)
    length: float = Field(gt=0)
    rotation: Literal[0, 90, 180, 270] = 0


class FurnitureEdit(BaseModel):
    furniture: list[FurniturePlacement]


class ProjectUpdate(ProjectInput):
    pass


class ProjectResponse(BaseModel):
    id: int
    title: str
    created_at: str
    updated_at: str
    plot: dict
    house: dict
    floors: list[dict]
    buildable: dict
    estimate: dict
    recommendations: list[str]
