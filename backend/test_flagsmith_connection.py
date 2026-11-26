import asyncio

from app.integrations.flagsmith_client import FlagsmithClient


async def main():

    client = FlagsmithClient()

    print("Connecting to Flagsmith...")

    projects = await client.list_projects()

    print("\nProjects found:")

    print(projects)

    print("\nConnection successful!")


if __name__ == "__main__":
    asyncio.run(main())