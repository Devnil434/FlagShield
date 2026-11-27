import asyncio
import json

from app.integrations.prometheus_client import (
    PrometheusClient
)


async def main():

    client = PrometheusClient()

    metrics = await client.get_service_metrics(
        "Payment Service"
    )

    print(json.dumps(metrics, indent=2))

import asyncio
import json

from app.integrations.prometheus_client import (
    PrometheusClient
)


async def main():

    client = PrometheusClient()

    metrics = await client.get_service_metrics(
        "Payment Service"
    )

    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
if __name__ == "__main__":
    asyncio.run(main())