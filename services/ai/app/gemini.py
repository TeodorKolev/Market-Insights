import json
from datetime import datetime, timezone
import google.generativeai as genai
import google.api_core.exceptions as google_exceptions
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception
from .models import AssetSnapshot, AIPrediction
from .settings import settings

genai.configure(api_key=settings.gemini_api_key)

_model = genai.GenerativeModel(settings.gemini_model)

_PROMPT_TEMPLATE = """
You are a financial analysis assistant. Based on the following market data, provide a brief outlook.

Asset: {name} ({symbol})
Current price: ${current_price:,.2f}
24h change: {price_change_pct_24h:+.2f}%
Market cap: ${market_cap:,.0f}
24h volume: ${volume_24h:,.0f}
24h high: ${high_24h:,.2f}
24h low: ${low_24h:,.2f}

Respond with valid JSON only (no markdown), using this exact structure:
{{
  "sentiment": "bullish" | "bearish" | "neutral",
  "summary": "2-3 sentence analysis explaining the outlook based on the data above"
}}
"""


def _is_retryable(exc: BaseException) -> bool:
    return isinstance(exc, (
        google_exceptions.ResourceExhausted,   # 429 rate limit
        google_exceptions.ServiceUnavailable,  # 503
        google_exceptions.DeadlineExceeded,    # timeout
        google_exceptions.InternalServerError, # 500
    ))


@retry(
    retry=retry_if_exception(_is_retryable),
    wait=wait_exponential(multiplier=1, min=2, max=30),
    stop=stop_after_attempt(3),
    reraise=True,
)
async def _call_gemini(prompt: str):
    return await _model.generate_content_async(prompt)


async def generate_prediction(asset: AssetSnapshot) -> AIPrediction:
    prompt = _PROMPT_TEMPLATE.format(
        name=asset.name,
        symbol=asset.symbol,
        current_price=asset.current_price,
        price_change_pct_24h=asset.price_change_pct_24h,
        market_cap=asset.market_cap,
        volume_24h=asset.volume_24h,
        high_24h=asset.high_24h,
        low_24h=asset.low_24h,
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
