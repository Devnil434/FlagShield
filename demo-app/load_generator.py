import asyncio
import httpx


URL = "http://localhost:8002/payment"

WORKERS = 5

DELAY_SECONDS = 0.25


async def worker(worker_id: int, client):

    while True:

        try:

            response = await client.post(URL)

            print(
                f"Worker {worker_id}: "
                f"HTTP {response.status_code}"
            )

        except httpx.RequestError as exc:

            print(
                f"Worker {worker_id}: "
                f"Connection error: {exc}"
            )

        await asyncio.sleep(DELAY_SECONDS)


async def main():

    async with httpx.AsyncClient(
        timeout=10.0
    ) as client:

        await asyncio.gather(
            *[
                worker(i, client)
                for i in range(WORKERS)
            ]
        )


if __name__ == "__main__":

    try:
        asyncio.run(main())

    except KeyboardInterrupt:
        print("Traffic generator stopped.")