from pydantic import BaseModel, Field


class RiskSimulationRequest(BaseModel):

    flag_key: str = Field(
        min_length=1,
        max_length=150,
    )

    project_id: str = Field(
        min_length=1,
        max_length=100,
    )

    rollout_percentage: float = Field(
        ge=0,
        le=100,
    )