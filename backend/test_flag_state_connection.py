import asyncio
from app.integrations.flag_state_client import FlagStateClient


async def main():
    state = await FlagStateClient().get_state()
    print({
        "id": state["id"],
        "enabled": state["enabled"],
    })


if __name__ == "__main__":
    asyncio.run(main())
