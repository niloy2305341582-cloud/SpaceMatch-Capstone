const AI_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

function fallbackScore(space, preferences) {
  const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
  const location = !preferences.location ? 1 : same(space.location, preferences.location) ? 1 : 0.35;
  const budget = !preferences.maxBudget ? 1 : Math.max(0, Math.min(1, preferences.maxBudget / Math.max(space.rent, 1)));
  const business = !preferences.businessType ? 1 : same(space.businessType, preferences.businessType) ? 1 : 0.25;
  const size = !preferences.requiredSize ? 1 : Math.min(1, space.size / Math.max(preferences.requiredSize, 1));
  const facilities = !preferences.facilities?.length ? 1 : preferences.facilities.filter((f) => space.facilities.includes(f)).length / preferences.facilities.length;
  const duration = !preferences.durationMonths ? 1 : (preferences.durationMonths >= space.minDurationMonths && preferences.durationMonths <= space.maxDurationMonths ? 1 : 0.35);
  const breakdown = { location, budget, business, size, facilities, duration };
  const score = location * 20 + budget * 25 + business * 20 + size * 15 + facilities * 15 + duration * 5;
  return { id: space.id, matchScore: Math.round(score), breakdown, explanation: 'Multi-criteria compatibility score (AI service fallback).' };
}

export async function recommendSpaces(spaces, preferences) {
  if (!spaces.length) return [];
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const response = await fetch(`${AI_URL}/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preferences, spaces }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) throw new Error(`AI service returned ${response.status}`);
    const result = await response.json();
    return result.results || [];
  } catch (error) {
    console.warn('AI service unavailable; using transparent scoring fallback:', error.message);
    return spaces.map((space) => fallbackScore(space, preferences)).sort((a, b) => b.matchScore - a.matchScore);
  }
}
