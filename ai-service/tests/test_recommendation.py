from app.main import Preferences, RecommendationRequest, SpaceInput, score_spaces


def make_request():
    return RecommendationRequest(
        preferences=Preferences(
            location="Uttara",
            maxBudget=15000,
            requiredSize=120,
            businessType="Food Stall",
            facilities=["Electricity"],
            durationMonths=12,
            query="small takeaway counter",
        ),
        spaces=[
            SpaceInput(
                id="best-fit", name="Uttara Corner Food Stall", location="Uttara",
                rent=12000, size=120, businessType="Food Stall",
                facilities=["Electricity", "Water"],
                description="A compact takeaway food counter with street access.",
                minDurationMonths=3, maxDurationMonths=24,
            ),
            SpaceInput(
                id="weaker-fit", name="Mirpur Retail Unit", location="Mirpur",
                rent=10000, size=100, businessType="Retail Shop",
                facilities=["Electricity"], description="A small retail shop in a market.",
                minDurationMonths=6, maxDurationMonths=36,
            ),
        ],
    )


def test_best_matching_space_is_ranked_first():
    results = score_spaces(make_request())
    assert results[0]["id"] == "best-fit"


def test_scores_are_bounded_and_explainable():
    results = score_spaces(make_request())
    for result in results:
        assert 0 <= result["matchScore"] <= 100
        assert set(["location", "budget", "business", "size", "facilities", "duration"]).issubset(result["breakdown"])
        assert result["explanation"]


def test_empty_listing_input_returns_empty_results():
    payload = make_request().model_copy(update={"spaces": []})
    assert score_spaces(payload) == []
