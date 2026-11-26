from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import Service
from app.schemas.service import (
    ServiceCreate,
    ServiceResponse
)

router = APIRouter()


@router.post("/", response_model=ServiceResponse)
def create_service(
    payload: ServiceCreate,
    db: Session = Depends(get_db)
):

    existing = db.query(Service).filter(
        Service.name == payload.name
    ).first()

    if existing:

        raise HTTPException(
            status_code=409,
            detail="Service already exists"
        )

    service = Service(
        name=payload.name,
        description=payload.description,
        criticality=payload.criticality
    )

    db.add(service)
    db.commit()
    db.refresh(service)

    return service


@router.get("/", response_model=list[ServiceResponse])
def get_services(
    db: Session = Depends(get_db)
):

    return db.query(Service).all()


@router.get("/{service_id}", response_model=ServiceResponse)
def get_service(
    service_id: int,
    db: Session = Depends(get_db)
):

    service = db.query(Service).filter(
        Service.id == service_id
    ).first()

    if not service:

        raise HTTPException(
            status_code=404,
            detail="Service not found"
        )

    return service