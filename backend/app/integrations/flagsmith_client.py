import httpx

from app.core.config import settings


class FlagsmithClientError(Exception):
    pass


class FlagsmithClient:

    def __init__(self):
        self.base_url = settings.FLAGSMITH_BASE_URL.rstrip("/")
        self.api_token = settings.FLAGSMITH_API_TOKEN

        if not self.api_token:
            raise FlagsmithClientError(
                "FLAGSMITH_API_TOKEN is not configured"
            )

        self.headers = {
            "Authorization": f"Api-Key {self.api_token}",
            "Accept": "application/json",
            "Content-Type": "application/json",
        }

    async def get(self, path: str, params=None):
        url = f"{self.base_url}/{path.lstrip('/')}"

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:

                response = await client.get(
                    url,
                    headers=self.headers,
                    params=params
                )

                response.raise_for_status()

                return response.json()

        except httpx.HTTPStatusError as exc:
            raise FlagsmithClientError(
                f"Flagsmith returned HTTP {exc.response.status_code}"
            ) from exc

        except httpx.RequestError as exc:
            raise FlagsmithClientError(
                f"Could not connect to Flagsmith: {exc}"
            ) from exc

    async def list_projects(self):
        return await self.get("projects/")

    async def list_environments(self, project_id: str):
        return await self.get(
            "environments/",
            params={"project": project_id}
        )

    async def list_project_features(self, project_id: str):
        return await self.get(
            f"projects/{project_id}/features/"
        )