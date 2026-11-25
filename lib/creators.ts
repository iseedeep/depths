import { CreatorProfile } from '@/types';

export const seedCreators: CreatorProfile[] = [
  {
    name: 'Maya Chen',
    handle: '@mayachen',
    bio: 'I write about desire, recognition, and the strange distance between what we want and what we think we should want.',
    focus: 'Lacan · desire · recognition',
    pathCount: 3,
    followerCount: 1842,
    followingCount: 92,
    verifiedLabel: 'MA Philosophy',
  },
  {
    name: 'Elias Rowan',
    handle: '@eliasrowan',
    bio: 'Poems, fragments, and notes on listening. I prefer leaving a door open to explaining what is behind it.',
    focus: 'poetry · listening · meaning',
    pathCount: 11,
    followerCount: 927,
    followingCount: 141,
  },
  {
    name: 'Nora Bell',
    handle: '@norabell',
    bio: 'Research notes on habit, attention, agency, and the ordinary structures that shape what becomes visible to us.',
    focus: 'habit · attention · agency',
    pathCount: 7,
    followerCount: 1310,
    followingCount: 75,
    verifiedLabel: 'Researcher',
  },
  {
    name: 'Noah Vale',
    handle: '@noahvale',
    bio: 'I leave unfinished notes about memory, grief, rooms, and the things that remain after we leave them.',
    focus: 'memory · place · grief',
    pathCount: 5,
    followerCount: 603,
    followingCount: 118,
  },
];

export function creatorByName(name: string) {
  return seedCreators.find((creator) => creator.name === name) ?? {
    name,
    handle: `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'thinker'}`,
    bio: 'A person leaving thoughts for others to encounter.',
    focus: 'thought · experience',
    pathCount: 0,
    followerCount: 0,
    followingCount: 0,
  };
}
