from fastapi import APIRouter, HTTPException

from app.integrations.flagsmith_client import (
    FlagsmithClient,
    FlagsmithClientError
)

router = APIRouter()


@router.get("/connection")
async def check_flagsmith_connection():

    try:

        client = FlagsmithClient()

        projects = await client.list_projects()

        return {
            "connected": True,
            "message": "Successfully connected to Flagsmith",
            "projects_count": len(projects),
        }

    except FlagsmithClientError as exc:
        return {
            "connected": False,
            "message": str(exc),
            "projects_count": 0,
        }


@router.get("/projects")
async def get_projects():

    try:

        client = FlagsmithClient()

        return await client.list_projects()

    except FlagsmithClientError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc)
        )


@router.get("/projects/{project_id}/environments")
async def get_environments(project_id: str):

    try:

        client = FlagsmithClient()

        return await client.list_environments(project_id)

    except FlagsmithClientError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc)
        )


@router.get("/projects/{project_id}/features")
async def get_features(project_id: str):

    try:

        client = FlagsmithClient()

        return await client.list_project_features(project_id)

    except FlagsmithClientError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc)
        )