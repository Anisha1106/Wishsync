import re
from typing import List, Dict, Any


def split_text_into_chunks(
    text: str,
    max_chunk_size: int = 500,
    overlap: int = 80
) -> List[str]:
    """
    Split text into meaningful semantically intact chunks based on paragraphs,
    sentences, and punctuation boundaries, avoiding splitting words across chunks.

    Args:
        text: Raw memory text
        max_chunk_size: Target character limit per chunk
        overlap: Character overlap between consecutive chunks for context continuity

    Returns:
        List of non-empty text chunks
    """
    cleaned_text = re.sub(r'\s+', ' ', text).strip()
    if not cleaned_text:
        return []

    # If text is already under chunk limit, return as single chunk
    if len(cleaned_text) <= max_chunk_size:
        return [cleaned_text]

    # Split into sentences using punctuation boundaries
    sentence_endings = re.compile(r'(?<=[.!?])\s+')
    sentences = sentence_endings.split(cleaned_text)

    chunks: List[str] = []
    current_chunk: List[str] = []
    current_length = 0

    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue

        sentence_len = len(sentence)
        if current_length + sentence_len + 1 > max_chunk_size and current_chunk:
            chunk_str = " ".join(current_chunk)
            chunks.append(chunk_str)

            # Keep sentences for overlap
            overlap_chunk: List[str] = []
            overlap_len = 0
            for s in reversed(current_chunk):
                if overlap_len + len(s) + 1 <= overlap:
                    overlap_chunk.insert(0, s)
                    overlap_len += len(s) + 1
                else:
                    break

            current_chunk = overlap_chunk
            current_length = sum(len(s) + 1 for s in current_chunk)

        current_chunk.append(sentence)
        current_length += sentence_len + 1

    if current_chunk:
        chunks.append(" ".join(current_chunk))

    return chunks

