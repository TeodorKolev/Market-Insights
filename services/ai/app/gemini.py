import json
from datetime import datetime, timezone
from google import genai
from google.genai import types, errors as genai_errors
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception
from .models import AssetSnapshot, AIPrediction
from .settings import settings

_client = genai.Client(api_key=settings.gemini_api_key)

_GENERATION_CONFIG = types.GenerateContentConfig(
    temperature=0.2,
    max_output_tokens=256,
    thinking_config=types.ThinkingConfig(thinking_level="minimal"),
)

_PROMPT_TEMPLATE = """You are a financial analysis assistant. Given this market snapshot, respond with valid JSON only (no markdown):
{{"sentiment":"bullish"|"bearish"|"neutral","summary":"2-3 sentence outlook"}}

{symbol} | ${current_price:,.2f} | {price_change_pct_24h:+.2f}% 24h | cap ${market_cap:,.0f} | vol ${volume_24h:,.0f}"""


def _is_retryable(exc: BaseException) -> bool:
    if isinstance(exc, genai_errors.ServerError):  # 5xx
        return True
    if isinstance(exc, genai_errors.ClientError) and exc.code == 429:  # rate limit
        return True
    return False


@retry(
    retry=retry_if_exception(_is_retryable),
    wait=wait_exponential(multiplier=1, min=2, max=30),
    stop=stop_after_attempt(3),
    reraise=True,
)
async def _call_gemini(prompt: str):
    return await _client.aio.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
        config=_GENERATION_CONFIG,
    )


async def generate_prediction(asset: AssetSnapshot) -> AIPrediction:
    prompt = _PROMPT_TEMPLATE.format(
        symbol=asset.symbol,
        current_price=asset.current_price,
        price_change_pct_24h=asset.price_change_pct_24h,
        market_cap=asset.market_cap,
        volume_24h=asset.volume_24h,
    )

    response = await _call_gemini(prompt)
    text = response.text.strip()

    if text.startswith("```"):
        text = text.split("```")[1]
        if text.startswith("json"):
            text = text[4:]
        text = text.strip()

    try:
        data = json.loads(text)
        sentiment = data.get("sentiment", "neutral")
        if sentiment not in ("bullish", "bearish", "neutral"):
            sentiment = "neutral"
        summary = data.get("summary", "No summary available.")
    except (json.JSONDecodeError, KeyError):
        sentiment = "neutral"
        summary = "Unable to generate analysis at this time."

    return AIPrediction(
        symbol=asset.symbol,
        sentiment=sentiment,
        summary=summary,
        disclaimer="AI-generated analysis. Not financial advice.",
        generated_at=datetime.now(timezone.utc),
        model_used=settings.gemini_model,
    )
