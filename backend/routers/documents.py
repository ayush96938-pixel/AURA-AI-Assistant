from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from core.security import get_current_user
from database import get_db
from models.user import User
from models.document import Document
from services.vector_store import add_document_chunks, search_documents
from services.gemini import get_response, get_embeddings
import os
import io
import uuid
import json
from pathlib import Path

router = APIRouter()

UPLOAD_DIR = Path("./uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> list[str]:
    """Split text into overlapping chunks."""
    if len(text) <= chunk_size:
        return [text]
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        chunks.append(chunk)
        start += chunk_size - overlap
    return chunks


async def extract_text(file: UploadFile) -> str:
    """Extract text from various file types."""
    content = await file.read()
    filename = file.filename.lower()

    if filename.endswith(".txt") or filename.endswith(".md"):
        return content.decode("utf-8", errors="ignore")

    elif filename.endswith(".pdf"):
        try:
            import PyPDF2
            reader = PyPDF2.PdfReader(io.BytesIO(content))
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            return text
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error reading PDF: {e}")

    elif filename.endswith(".docx"):
        try:
            from docx import Document as DocxDocument
            doc = DocxDocument(io.BytesIO(content))
            return "\n".join([para.text for para in doc.paragraphs])
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error reading DOCX: {e}")

    else:
        raise HTTPException(status_code=400, detail="Unsupported file type")


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    # Extract text
    text = await extract_text(file)
    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from file")

    # Save file info to DB
    unique_name = f"{uuid.uuid4()}_{file.filename}"
    collection_name = f"doc_{current_user.id}_{unique_name[:20].replace('.', '_')}"

    doc = Document(
        user_id=current_user.id,
        filename=unique_name,
        original_name=file.filename,
        file_type=file.filename.rsplit(".", 1)[-1].lower(),
        file_size=len(text.encode()),
        content_text=text[:5000],  # Store first 5000 chars
        chroma_collection=collection_name,
    )
    db.add(doc)
    await db.flush()

    # Chunk and embed
    chunks = chunk_text(text)
    try:
        await add_document_chunks(
            user_id=current_user.id,
            doc_id=doc.id,
            chunks=chunks,
            collection_name=collection_name,
        )
        doc.is_indexed = True
        doc.chunk_count = len(chunks)
    except Exception as e:
        pass

    # Generate AI summary
    try:
        summary_prompt = f"Summarize this document in 3-5 sentences:\n\n{text[:3000]}"
        doc.summary = await get_response(summary_prompt)
    except Exception:
        pass

    await db.commit()
    await db.refresh(doc)

    return {
        "id": doc.id,
        "filename": doc.original_name,
        "chunk_count": doc.chunk_count,
        "summary": doc.summary,
    }


@router.get("/")
async def list_documents(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Document).where(Document.user_id == current_user.id)
        .order_by(Document.created_at.desc())
    )
    docs = result.scalars().all()
    return [
        {
            "id": d.id,
            "original_name": d.original_name,
            "file_type": d.file_type,
            "file_size": d.file_size,
            "summary": d.summary,
            "chunk_count": d.chunk_count,
            "is_indexed": d.is_indexed,
            "created_at": d.created_at.isoformat(),
        }
        for d in docs
    ]


@router.post("/{doc_id}/ask")
async def ask_document(
    doc_id: int,
    question: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Document).where(Document.id == doc_id, Document.user_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if not doc.is_indexed:
        raise HTTPException(status_code=400, detail="Document not yet indexed")

    # RAG: retrieve relevant chunks
    relevant_chunks = await search_documents(doc.chroma_collection, question, n_results=5)
    context = "\n\n---\n\n".join(relevant_chunks)

    prompt = f"""You are answering questions about the document "{doc.original_name}".

Based on the following relevant passages from the document, answer the question accurately. 
If the answer is not in the passages, say so clearly.

Document passages:
{context}

Question: {question}

Provide a comprehensive answer with references to the document content."""

    response = await get_response(prompt)
    return {"answer": response, "document": doc.original_name}


@router.delete("/{doc_id}")
async def delete_document(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Document).where(Document.id == doc_id, Document.user_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    await db.delete(doc)
    await db.commit()
    return {"message": "Deleted"}
