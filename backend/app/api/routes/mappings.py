from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import Service, FlagMapping
from app.schemas.service import FlagMappingCreate

router = APIRouter()


@router.post("/")
def create_mapping(
    payload: FlagMappingCreate,
    db: Session = Depends(get_db)
):

    service = db.query(Service).filter(
        Service.id == payload.service_id
    ).first()

    if not service:
        raise HTTPException(
            status_code=404,
            detail="Service not found"
        )

    mapping = FlagMapping(
        flag_key=payload.flag_key,
        flagsmith_project_id=payload.flagsmith_project_id,
        service_id=payload.service_id,
        description=payload.description
    )

    db.add(mapping)

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Mapping already exists or is invalid"
        )

    db.refresh(mapping)

    return {
        "id": mapping.id,
        "flag_key": mapping.flag_key,
        "service_id": mapping.service_id
    }


@router.get("/")
def get_mappings(db: Session = Depends(get_db)):

    mappings = db.query(FlagMapping).all()

    return [
        {
            "id": item.id,
            "flag_key": item.flag_key,
            "project_id": item.flagsmith_project_id,
            "service_id": item.service_id,
            "description": item.description
        }
        for item in mappings
    ]