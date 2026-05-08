import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport

from app.main import app
from app.auth import verify_token

_FAKE_TOKEN_PAYLOAD = {"sub": "test-user", "preferred_username": "testuser"}


@pytest_asyncio.fixture
async def client():
    """Authenticated client — verify_token bypassed."""
    app.dependency_overrides[verify_token] = lambda: _FAKE_TOKEN_PAYLOAD
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def client_no_auth():
    """Client with no auth override — real HTTPBearer enforced."""
    app.dependency_overrides.clear()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac


def parse_sse(text: str) -> list[dict]:
    """Parse SSE text into a list of {event, data} dicts."""
    events, current = [], {}
    for line in text.splitlines():
        if line.startswith("event: "):
            current["event"] = line[7:]
        elif line.startswith("data: "):
            current["data"] = line[6:]
        elif line == "" and current:
            events.append(current)
            current = {}
    return events
