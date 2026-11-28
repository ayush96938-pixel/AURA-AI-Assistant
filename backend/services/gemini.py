import google.generativeai as genai
from core.config import settings
import json
import re
from typing import Optional, AsyncGenerator

genai.configure(api_key=settings.GEMINI_API_KEY)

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


DEFAULT_MODEL = "gemini-flash-latest"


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
    model = get_model(model_name)
    chat = model.start_chat(history=history or [])
    response = await chat.send_message_async(prompt)
    return response.text


async def get_embeddings(text: str) -> list[float]:
    result = genai.embed_content(
        model="models/gemini-embedding-001",
        content=text,
        task_type="retrieval_document",
    )
    return result["embedding"]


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
