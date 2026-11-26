from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
def health_check():

    return {
        "status": "healthy",
        "application": "FlagShield",
        "version": "0.1.0"
    }