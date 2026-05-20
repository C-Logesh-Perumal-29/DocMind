from langchain_text_splitters import RecursiveCharacterTextSplitter


def chunk_text(content: str, chunk_size: int = 800, overlap: int = 120) -> list[str]:
    """Split long text into overlapping retrieval chunks."""
    splitter = RecursiveCharacterTextSplitter(chunk_size=chunk_size, chunk_overlap=overlap)
    return splitter.split_text(content)
