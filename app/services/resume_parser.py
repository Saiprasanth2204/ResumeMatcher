"""Resume PDF text extraction and cleaning."""
import re
import io

import pdfplumber

try:
    from pypdf import PdfReader
except ModuleNotFoundError:
    from PyPDF2 import PdfReader

MAX_SIZE_MB = 3
MAX_BYTES = MAX_SIZE_MB * 1024 * 1024


def extract_text_from_pdf(content: bytes) -> str:
    if len(content) > MAX_BYTES:
        raise ValueError(f"Resume must be under {MAX_SIZE_MB}MB")
    try:
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            text_parts = []
            for page in pdf.pages:
                t = page.extract_text()
                if t:
                    text_parts.append(t)
            raw = "\n".join(text_parts) if text_parts else _fallback_extract(content)
    except Exception:
        raw = _fallback_extract(content)
    return clean_resume_text(raw)


def _fallback_extract(content: bytes) -> str:
    reader = PdfReader(io.BytesIO(content))
    parts = []
    for page in reader.pages:
        t = page.extract_text()
        if t:
            parts.append(t)
    return "\n".join(parts) if parts else ""


def clean_resume_text(text: str) -> str:
    if not text or not text.strip():
        raise ValueError("No text could be extracted from the PDF (possibly image-only).")
    # Normalize line endings and collapse repeated newlines
    text = re.sub(r"\r\n?", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    # Collapse multiple spaces
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r" \n", "\n", text)
    text = re.sub(r"\n ", "\n", text)
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    # Remove duplicate consecutive lines
    seen = set()
    unique = []
    for ln in lines:
        key = ln.lower()[:100]
        if key not in seen:
            seen.add(key)
            unique.append(ln)
    return "\n".join(unique).strip()
