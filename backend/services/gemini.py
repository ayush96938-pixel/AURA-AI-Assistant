import google.generativeai as genai
import httpx
from core.config import settings
import json
import re
from typing import Optional, AsyncGenerator

genai.configure(api_key=settings.GEMINI_API_KEY, transport="rest")

SYSTEM_PROMPT = """You are AURA (Autonomous Understanding & Responsive Assistant), an advanced AI personal life assistant created for Ayush Singh.

You are intelligent, context-aware, and highly capable. Your personality is:
- Professional yet warm and personable
- Proactive and solution-oriented
- Precise and efficient
- Empathetic to the user's needs

Your capabilities include:
- Task management and planning
- Calendar scheduling
- Memory retention and recall
- Research and information synthesis
- Productivity analysis
- Document analysis
- Voice interaction support

Always respond in a helpful, structured manner. When creating tasks or events, respond with structured JSON in a markdown code block when appropriate.

Current user: Ayush Singh
"""


DEFAULT_MODEL = "gemini-flash-lite-latest"


def get_model(model_name: str = DEFAULT_MODEL) -> genai.GenerativeModel:
    return genai.GenerativeModel(
        model_name=model_name,
        system_instruction=SYSTEM_PROMPT,
        generation_config=genai.GenerationConfig(
            temperature=0.7,
            max_output_tokens=4096,
        ),
    )


async def stream_response(
    prompt: str,
    history: list = None,
    model_name: str = DEFAULT_MODEL,
) -> AsyncGenerator[str, None]:
    model = get_model(model_name)
    chat = model.start_chat(history=history or [])

    async for chunk in await chat.send_message_async(prompt, stream=True):
        if chunk.text:
            yield chunk.text


async def get_response(
    prompt: str,
    history: list = None,
    model_name: str = DEFAULT_MODEL,
) -> str:
    try:
        model = get_model(model_name)
        chat = model.start_chat(history=history or [])
        response = await chat.send_message_async(prompt)
        return response.text
    except Exception:
        # Direct REST fallback for maximum reliability
        contents = []
        for item in (history or []):
            role = "model" if item.get("role") == "model" else "user"
            parts = [{"text": p} if isinstance(p, str) else p for p in item.get("parts", [])]
            if parts:
                contents.append({"role": role, "parts": parts})
        contents.append({"role": "user", "parts": [{"text": prompt}]})

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={settings.GEMINI_API_KEY}"
        payload = {
            "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": contents,
            "generationConfig": {"temperature": 0.7, "maxOutputTokens": 4096},
        }
        async with httpx.AsyncClient(timeout=60.0) as client:
            r = await client.post(url, json=payload)
            r.raise_for_status()
            data = r.json()
            return data["candidates"][0]["content"]["parts"][0]["text"]


async def get_embeddings(text: str) -> list[float]:
    try:
        result = genai.embed_content(
            model="models/gemini-embedding-001",
            content=text,
            task_type="retrieval_document",
        )
        return result["embedding"]
    except Exception:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key={settings.GEMINI_API_KEY}"
        payload = {
            "model": "models/gemini-embedding-001",
            "content": {"parts": [{"text": text}]},
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            r = await client.post(url, json=payload)
            r.raise_for_status()
            return r.json()["embedding"]["values"]


def extract_json_from_response(text: str) -> Optional[dict]:
    """Extract JSON from AI response if present."""
    patterns = [
        r'```json\n(.*?)\n```',
        r'```\n(.*?)\n```',
        r'\{.*?\}',
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(1) if '```' in pattern else match.group())
            except json.JSONDecodeError:
                continue
    return None
