import { MapItem, MapPoint } from '@/types';

const STOP = new Set([
  'the','a','an','and','or','but','if','then','to','of','in','on','for','with','from','at','by','as','is','it','this','that','these','those','be','been','being','are','was','were','i','me','my','mine','you','your','yours','we','our','ours','they','their','them','he','she','his','her','its','not','no','do','does','did','have','has','had','can','could','would','should','will','just','very','really','into','about','what','when','where','who','why','how','than','too','so','some','something','someone','there','here','still','more','most','much','many','also','only','even','ever','never','like','want','think','feel','felt','make','made','get','got','way','thing','things'
]);

function tokens(text: string) {
  return (text.toLowerCase().match(/[a-z][a-z'’-]{2,}/g) ?? [])
    .map((word) => word.replace(/[’']/g, ''))
    .filter((word) => !STOP.has(word));
}

function bag(text: string) {
  const out = new Map<string, number>();
  for (const token of tokens(text)) out.set(token, (out.get(token) ?? 0) + 1);
  return out;
}

function parentOf(point: MapPoint) {
  return point.parentPointId ?? 'root';
}

export type PlacementSuggestion = {
  pointId: string;
  title: string;
  score: number;
  reason: string;
};

export function suggestPlacements(text: string, points: MapPoint[], items: MapItem[], limit = 3): PlacementSuggestion[] {
  const query = bag(text);
  if (!query.size || !points.length) return [];

  const scores = points.map((point) => {
    let score = 0;
    const pointTokens = bag(point.title);
    for (const [token, count] of query) {
      if (pointTokens.has(token)) score += 7 * count;
    }

    const directItems = items.filter((item) => item.pointId === point.id).slice(0, 12);
    const itemTokens = bag(directItems.map((item) => `${item.title} ${item.body}`).join(' '));
    for (const [token, count] of query) {
      if (itemTokens.has(token)) score += Math.min(3, itemTokens.get(token) ?? 0) * count;
    }

    const children = points.filter((child) => parentOf(child) === point.id);
    const childTokens = bag(children.map((child) => child.title).join(' '));
    for (const [token, count] of query) {
      if (childTokens.has(token)) score += 2 * count;
    }

    return {
      pointId: point.id,
      title: point.title,
      score,
      reason: directItems.length
        ? `Similar words appear in ${point.title} and things you already keep there.`
        : `The language is close to the name ${point.title}.`,
    };
  });

  return scores.filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, limit);
}

export function suggestNodeNames(text: string, points: MapPoint[], limit = 4) {
  const existing = new Set(points.flatMap((point) => tokens(point.title)));
  const counts = bag(text);
  return [...counts.entries()]
    .filter(([word]) => !existing.has(word) && word.length >= 4)
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, limit)
    .map(([word]) => word.charAt(0).toUpperCase() + word.slice(1));
}
