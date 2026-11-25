import { PathComment } from '@/types';

export const seedComments: PathComment[] = [
  {
    id: 'seed-comment-1',
    pathId: 'invisible-audience',
    author: 'Jonas',
    kind: 'connection',
    body: 'This makes me think freedom may not be silence from inherited voices. It may be becoming able to answer them.',
    createdAt: '2026-09-18T12:00:00.000Z',
  },
  {
    id: 'seed-comment-1-reply',
    pathId: 'invisible-audience',
    author: 'Maya Chen',
    kind: 'thought',
    body: 'Yes. I am less interested in escaping influence than in noticing when influence becomes automatic obedience.',
    createdAt: '2026-09-18T12:20:00.000Z',
    parentId: 'seed-comment-1',
  },
  {
    id: 'seed-comment-2',
    pathId: 'invisible-audience',
    author: 'Lea',
    kind: 'disagreement',
    body: 'I am not sure the audience can ever really be removed. Even the experiment imagines a world where being unseen has meaning.',
    createdAt: '2026-09-18T13:00:00.000Z',
  },
  {
    id: 'seed-comment-3',
    pathId: 'river-does-not-answer',
    author: 'Sora',
    kind: 'thought',
    body: 'The last line feels less like understanding and more like giving up the demand that everything explain itself.',
    createdAt: '2026-09-18T14:00:00.000Z',
  },
];
