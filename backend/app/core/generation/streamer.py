from collections.abc import AsyncGenerator


async def sse_format(tokens: AsyncGenerator[str, None]) -> AsyncGenerator[str, None]:
    """Convert token generator into SSE wire format."""
    async for token in tokens:
        yield f"data: {token}\n\n"
    yield "event: done\ndata: [DONE]\n\n"
