from pydantic import BaseModel, Field
from typing import Optional


class ServiceCreate(BaseModel):

    name: str = Field(min_length=2, max_length=100)

    description: Optional[str] = None

    criticality: str = "medium"


class ServiceResponse(BaseModel):

    id: int

    name: str

    description: Optional[str]

    criticality: str

    status: str

    model_config = {
        "from_attributes": True
    }


class DependencyCreate(BaseModel):

    source_service_id: int

    target_service_id: int


class FlagMappingCreate(BaseModel):

    flag_key: str

    flagsmith_project_id: str

    service_id: int

    description: Optional[str] = None