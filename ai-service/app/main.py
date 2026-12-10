from __future__ import annotations

from typing import Any
from fastapi import FastAPI
from pydantic import BaseModel, Field
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

app = FastAPI(
    title="SpaceMatch Recommendation Service",
    version="1.0.0",
    description="Multi-criteria commercial-space ranking with TF-IDF semantic similarity.",
)


class Preferences(BaseModel):
    location: str = ""
    maxBudget: float | None = None
    requiredSize: float | None = None
    businessType: str = ""
    facilities: list[str] = Field(default_factory=list)
    durationMonths: int | None = None
    query: str = ""


class SpaceInput(BaseModel):
    id: str
    name: str = ""
    location: str = ""
    rent: float
    size: float
    businessType: str = ""
    facilities: list[str] = Field(default_factory=list)
    description: str = ""
    minDurationMonths: int = 1
    maxDurationMonths: int = 12


class RecommendationRequest(BaseModel):
    preferences: Preferences
    spaces: list[SpaceInput]


def normalise(value: str) -> str:
    return " ".join((value or "").lower().strip().split())


def safe_ratio(numerator: float, denominator: float) -> float:
    if denominator <= 0:
        return 1.0
    return max(0.0, min(1.0, numerator / denominator))


def score_spaces(payload: RecommendationRequest) -> list[dict[str, Any]]:
    spaces = payload.spaces
    preferences = payload.preferences
    if not spaces:
        return []

    # TF-IDF gives a lightweight semantic signal from the renter's intended use
    # and each listing's business type, name and description. It is not a trained
    # predictive model and does not require a labelled dataset.
    query_text = " ".join(part for part in [preferences.businessType, preferences.query] if part).strip()
    documents = [" ".join([space.businessType, space.name, space.description]) for space in spaces]
    semantic_scores = [0.0] * len(spaces)
    if query_text and any(documents):
        try:
            matrix = TfidfVectorizer(ngram_range=(1, 2), stop_words="english").fit_transform([query_text, *documents])
            semantic_scores = cosine_similarity(matrix[0:1], matrix[1:]).flatten().tolist()
        except ValueError:
            semantic_scores = [0.0] * len(spaces)

    results: list[dict[str, Any]] = []
    for index, space in enumerate(spaces):
        if not preferences.location:
            location = 1.0
        elif normalise(space.location) == normalise(preferences.location):
            location = 1.0
        elif normalise(preferences.location) in normalise(space.location) or normalise(space.location) in normalise(preferences.location):
            location = 0.75
        else:
            location = 0.30

        if preferences.maxBudget is None or preferences.maxBudget <= 0:
            budget = 1.0
        elif space.rent <= preferences.maxBudget:
            budget = 1.0
        else:
            budget = safe_ratio(preferences.maxBudget, space.rent)

        exact_business = 1.0 if not preferences.businessType or normalise(space.businessType) == normalise(preferences.businessType) else 0.0
        semantic = max(0.0, min(1.0, semantic_scores[index]))
        business = 1.0 if not preferences.businessType and not preferences.query else (0.65 * exact_business + 0.35 * semantic)

        if preferences.requiredSize is None or preferences.requiredSize <= 0:
            size = 1.0
        elif space.size >= preferences.requiredSize:
            size = 1.0
        else:
            size = safe_ratio(space.size, preferences.requiredSize)

        if not preferences.facilities:
            facilities = 1.0
        else:
            available = {normalise(item) for item in space.facilities}
            requested = {normalise(item) for item in preferences.facilities}
            facilities = len(available.intersection(requested)) / max(len(requested), 1)

        if preferences.durationMonths is None:
            duration = 1.0
        elif space.minDurationMonths <= preferences.durationMonths <= space.maxDurationMonths:
            duration = 1.0
        else:
            duration = 0.35

        breakdown = {
            "location": round(location, 3),
            "budget": round(budget, 3),
            "business": round(business, 3),
            "size": round(size, 3),
            "facilities": round(facilities, 3),
            "duration": round(duration, 3),
            "semanticSimilarity": round(semantic, 3),
        }
        total = location * 20 + budget * 25 + business * 20 + size * 15 + facilities * 15 + duration * 5

        reasons = []
        if location >= 0.75: reasons.append("location preference aligned")
        if budget == 1.0: reasons.append("within budget")
        if exact_business or semantic >= 0.20: reasons.append("business use appears relevant")
        if facilities == 1.0 and preferences.facilities: reasons.append("all requested facilities available")
        elif facilities > 0: reasons.append("some requested facilities available")
        if size == 1.0: reasons.append("meets required size")
        explanation = "; ".join(reasons) if reasons else "Ranked using the available listing details and your preferences."

        results.append({
            "id": space.id,
            "matchScore": round(total),
            "breakdown": breakdown,
            "explanation": explanation,
        })

    return sorted(results, key=lambda item: item["matchScore"], reverse=True)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "SpaceMatch AI Recommendation"}


@app.post("/recommend")
def recommend(payload: RecommendationRequest) -> dict[str, Any]:
    return {
        "method": "weighted multi-criteria scoring + TF-IDF cosine similarity",
        "weights": {"location": 20, "budget": 25, "business": 20, "size": 15, "facilities": 15, "duration": 5},
        "results": score_spaces(payload),
    }
