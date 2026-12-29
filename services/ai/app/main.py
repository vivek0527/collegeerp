"""Private Campus Intelligence inference service. No ERP database credentials."""
import asyncio
import os
import secrets
from typing import Annotated, Literal

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, ConfigDict, Field, ValidationError


def authorize(authorization: Annotated[str | None, Header()] = None):
    token = os.getenv("AI_INTERNAL_SERVICE_TOKEN", "")
    if len(token) < 32:
        raise HTTPException(503, "Service is unconfigured")
    expected = f"Bearer {token}".encode()
    if not secrets.compare_digest((authorization or "").encode(), expected):
        raise HTTPException(401, "Unauthorized")


app = FastAPI(title="Campus Intelligence", docs_url=None, redoc_url=None,
              openapi_url=None, dependencies=[Depends(authorize)])


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=1500)


class Prompt(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    question: str = Field(min_length=1, max_length=4000)
    history: list[Turn] = Field(default_factory=list, max_length=6)
    records: list[Annotated[str, Field(max_length=1000)]] = Field(default_factory=list, max_length=2)


class Message(BaseModel):
    content: str = Field(min_length=1, max_length=32000)


class Choice(BaseModel):
    message: Message


class Completion(BaseModel):
    choices: list[Choice] = Field(min_length=1)


class Model(BaseModel):
    id: str


class ModelList(BaseModel):
    data: list[Model]


def model_name():
    return os.getenv("AI_CHAT_MODEL", "qwen3:8b")


async def provider(path: str, payload: dict | None = None):
    kind = os.getenv("AI_PROVIDER", "ollama")
    if kind == "ollama":
        base = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/") + "/v1"
    elif kind == "compatible":
        base = os.getenv("AI_PROVIDER_BASE_URL", "").rstrip("/")
    else:
        raise HTTPException(503, "Unsupported inference provider")
    key = os.getenv("AI_PROVIDER_TOKEN")
    headers = {"Authorization": f"Bearer {key}"} if key else {}
    try:
        seconds = max(1, min(120, int(os.getenv("AI_REQUEST_TIMEOUT_MS", "60000")) / 1000))
        async with asyncio.timeout(seconds), httpx.AsyncClient(timeout=seconds, trust_env=False) as client:
            response = await client.request("POST" if payload else "GET", base + path,
                                            json=payload, headers=headers)
            response.raise_for_status()
            return response.json()
    except (httpx.HTTPError, TimeoutError, ValueError) as error:
        raise HTTPException(503, "Inference provider unavailable") from error


@app.get("/health")
async def health():
    try:
        models = ModelList.model_validate(await provider("/models"))
    except ValidationError as error:
        raise HTTPException(503, "Invalid provider response") from error
    if not any(item.id == model_name() for item in models.data):
        raise HTTPException(503, "Configured model unavailable")
    return {"ready": True}


@app.post("/assist")
async def assist(prompt: Prompt):
    payload = {
        "model": model_name(),
        "messages": [
            {"role": "system", "content": "Answer only the question asked, in the user's language. Match the "
             "requested depth. For simple questions use a short plain answer. Use headings only when the question calls for them.  Never invent personal records."
             + ("\nRequested records:\n" + "\n".join(prompt.records) if prompt.records else "")},
            *[turn.model_dump() for turn in prompt.history],
            {"role": "user", "content": prompt.question},
        ],
        "stream": False,
        "max_tokens": 1024,
    }
    try:
        completion = Completion.model_validate(await provider("/chat/completions", payload))
    except ValidationError as error:
        raise HTTPException(502, "Invalid model response") from error
    return {"answer": completion.choices[0].message.content}
