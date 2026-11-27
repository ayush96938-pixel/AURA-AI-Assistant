"""
AURA Agent Orchestrator — routes user requests to specialized agents.
"""
import json
import re
from typing import Optional
from services.gemini import get_response, stream_response
from services.vector_store import search_memories


ROUTING_PROMPT = """You are AURA's orchestrator. Analyze the user's message and determine which agent should handle it.

Agents available:
- planning: schedule planning, daily/weekly plans, time management
- productivity: task tracking, deadlines, productivity analysis, task creation
- research: research questions, information lookup, comparisons
- memory: remembering information, recalling past context, preferences
- automation: creating reminders, calendar events, automated actions
- communication: drafting emails, messages, summarizing communication
- general: general conversation, questions that don't fit other categories

Respond ONLY with a JSON object like:
{"agent": "agent_name", "intent": "brief description of what user wants", "needs_confirmation": false}

User message: {message}
"""


async def route_request(message: str, user_context: dict = None) -> dict:
    """Determine which agent should handle this request."""
    prompt = ROUTING_PROMPT.format(message=message)
    response = await get_response(prompt, model_name="gemini-2.0-flash-exp")

    # Extract JSON
    try:
        match = re.search(r'\{.*?\}', response, re.DOTALL)
        if match:
            return json.loads(match.group())
    except Exception:
        pass

    return {"agent": "general", "intent": message, "needs_confirmation": False}


async def orchestrate(
    message: str,
    user_id: int,
    history: list = None,
    stream: bool = False,
):
    """Main orchestration function."""
    routing = await route_request(message)
    agent_name = routing.get("agent", "general")

    # Retrieve relevant memories for context
    try:
        memories = await search_memories(user_id, message, n_results=3)
        memory_context = "\n".join([m["content"] for m in memories]) if memories else ""
    except Exception:
        memory_context = ""

    # Build contextual prompt
    context_prefix = ""
    if memory_context:
        context_prefix = f"[Relevant memories about user: {memory_context}]\n\n"

    agents = {
        "planning": planning_agent,
        "productivity": productivity_agent,
        "research": research_agent,
        "memory": memory_agent,
        "automation": automation_agent,
        "communication": communication_agent,
        "general": general_agent,
    }

    agent_fn = agents.get(agent_name, general_agent)
    return await agent_fn(
        message=message,
        context=context_prefix,
        history=history or [],
        stream=stream,
    )


async def planning_agent(message: str, context: str, history: list, stream: bool):
    prompt = f"""{context}You are AURA's Personal Planning Agent. Help the user with scheduling, planning, and time management.

Analyze the user's request and provide:
1. A concrete, actionable plan
2. Specific time blocks if requested
3. Realistic time estimates
4. Priority ordering

User request: {message}"""
    if stream:
        return stream_response(prompt, history)
    return await get_response(prompt, history)


async def productivity_agent(message: str, context: str, history: list, stream: bool):
    prompt = f"""{context}You are AURA's Productivity Agent. Help with task management, deadline tracking, and productivity optimization.

When the user wants to create a task, respond with a JSON block like:
```json
{{"action": "create_task", "title": "task title", "priority": "high/medium/low", "due_date": "YYYY-MM-DD or null", "category": "work/study/personal"}}
```

User request: {message}"""
    if stream:
        return stream_response(prompt, history)
    return await get_response(prompt, history)


async def research_agent(message: str, context: str, history: list, stream: bool):
    prompt = f"""{context}You are AURA's Research Agent. Provide thorough, well-structured research and information.

Structure your response with:
- Key findings
- Detailed explanation
- Comparisons if relevant
- Recommendations

User request: {message}"""
    if stream:
        return stream_response(prompt, history)
    return await get_response(prompt, history)


async def memory_agent(message: str, context: str, history: list, stream: bool):
    prompt = f"""{context}You are AURA's Memory Agent. Help store and recall user information.

When the user wants to store information, respond with:
```json
{{"action": "store_memory", "content": "what to remember", "category": "preference/goal/note/fact", "importance": 0.8}}
```

User request: {message}"""
    if stream:
        return stream_response(prompt, history)
    return await get_response(prompt, history)


async def automation_agent(message: str, context: str, history: list, stream: bool):
    prompt = f"""{context}You are AURA's Automation Agent. Help create reminders, calendar events, and automate tasks.

When creating events, respond with:
```json
{{"action": "create_event", "title": "event title", "start_time": "ISO datetime", "end_time": "ISO datetime", "description": "optional"}}
```

Always confirm before irreversible actions.

User request: {message}"""
    if stream:
        return stream_response(prompt, history)
    return await get_response(prompt, history)


async def communication_agent(message: str, context: str, history: list, stream: bool):
    prompt = f"""{context}You are AURA's Communication Agent. Help draft professional emails and messages.

Important: NEVER send communications without explicit user confirmation. Only draft and show for review.

User request: {message}"""
    if stream:
        return stream_response(prompt, history)
    return await get_response(prompt, history)


async def general_agent(message: str, context: str, history: list, stream: bool):
    prompt = f"""{context}You are AURA, an advanced personal AI assistant. Respond helpfully and intelligently.

User: {message}"""
    if stream:
        return stream_response(prompt, history)
    return await get_response(prompt, history)
