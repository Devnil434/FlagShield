from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import Service, ServiceDependency

from app.schemas.service import DependencyCreate

router = APIRouter()


@router.post("/")
def create_dependency(
    payload: DependencyCreate,
    db: Session = Depends(get_db)
):

    if payload.source_service_id == payload.target_service_id:
        raise HTTPException(
            status_code=400,
            detail="A service cannot depend on itself"
        )

    source = db.query(Service).filter(
        Service.id == payload.source_service_id
    ).first()

    target = db.query(Service).filter(
        Service.id == payload.target_service_id
    ).first()

    if not source or not target:
        raise HTTPException(
            status_code=404,
            detail="Source or target service not found"
        )

    existing = db.query(ServiceDependency).filter(
        ServiceDependency.source_service_id
        == payload.source_service_id,
        ServiceDependency.target_service_id
        == payload.target_service_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Dependency already exists"
        )

    dependency = ServiceDependency(
        source_service_id=payload.source_service_id,
        target_service_id=payload.target_service_id
    )

    db.add(dependency)
    db.commit()
    db.refresh(dependency)

    return {
        "id": dependency.id,
        "source_service_id": dependency.source_service_id,
        "target_service_id": dependency.target_service_id
    }


@router.get("/")
def get_dependencies(db: Session = Depends(get_db)):

    dependencies = db.query(
        ServiceDependency
    ).all()

    return [
        {
            "id": item.id,
            "source_service_id": item.source_service_id,
            "target_service_id": item.target_service_id
        }
        for item in dependencies
    ]