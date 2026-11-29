import httpx
from app.core.config import settings


class FlagStateError(Exception):
    pass


class FlagStateClient:

    def __init__(self):
        self.base_url = settings.FLAGSMITH_MANAGEMENT_BASE_URL.rstrip("/")
        self.environment_id = settings.FLAGSMITH_ENVIRONMENT_ID
        self.featurestate_id = settings.FLAGSMITH_FEATURESTATE_ID

        token = settings.FLAGSMITH_MANAGEMENT_TOKEN or settings.FLAGSMITH_API_TOKEN
        self.headers = {
            "Authorization": f"Api-Key {token}",
            "Accept": "application/json",
            "Content-Type": "application/json",
        }

    def state_url(self) -> str:
        return (
            f"{self.base_url}/environments/{self.environment_id}/"
            f"featurestates/{self.featurestate_id}/"
        )

    async def get_state(self):
        async with httpx.AsyncClient(timeout=10.0, headers=self.headers) as client:
            response = await client.get(self.state_url())
            response.raise_for_status()
            data = response.json()

            if not isinstance(data, dict):
                raise FlagStateError("Unexpected feature state response")

            if str(data.get("id")) != str(settings.FLAGSMITH_FEATURESTATE_ID):
                raise FlagStateError("Unexpected feature state identifier")

            return data

    async def restore_enabled(
        self,
        expected_current: bool,
        previous_enabled: bool,
    ):
        if not settings.ENABLE_ROLLBACK:
            raise FlagStateError("Rollback is disabled")

        current = await self.get_state()

        if current["enabled"] == previous_enabled:
            return current

        if current["enabled"] != expected_current:
            raise FlagStateError(
                "Feature state changed after incident detection. "
                "Rollback proposal is stale."
            )

        async with httpx.AsyncClient(
            timeout=10.0,
            headers=self.headers,
        ) as client:
            response = await client.patch(
                self.state_url(),
                json={"enabled": previous_enabled},
            )
            response.raise_for_status()

        verified = await self.get_state()

        if verified["enabled"] != previous_enabled:
            raise FlagStateError("Rollback could not be verified")

        return verified
