def build_prompt(question: str, chunks: list[dict[str, str]]) -> str:
    """Build grounded prompt using retrieved context."""
    context = "\n\n".join([f"[{idx + 1}] {chunk['text']}" for idx, chunk in enumerate(chunks)])
    return (
        "You are a precise assistant. Answer using only the context.\n"
        f"Question: {question}\n\n"
        f"Context:\n{context}\n\n"
        "Provide citations as bracket numbers like [1], [2]."
    )
