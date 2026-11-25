import { DepthPath, PathBlockKind } from '@/types';

export const pathKindLabel: Record<PathBlockKind, string> = {
  writing: 'Writing',
  poem: 'Poem',
  experience: 'Experience',
  research: 'Research',
  quote: 'Quotation',
  fragment: 'Fragment',
  question: 'Question',
  image: 'Image',
};

export const seedPaths: DepthPath[] = [
  {
    id: 'invisible-audience',
    title: 'The Invisible Audience',
    creator: 'Maya Chen',
    intro: 'Notes on desire, recognition, and the people who remain present even when they are absent.',
    tags: ['desire', 'recognition', 'freedom', 'lacan'],
    shelf: 'study',
    blocks: [
      {
        id: 'ia-1',
        kind: 'writing',
        title: 'The audience moves inside us',
        body: 'For a long time I thought freedom meant getting far enough away from other people’s expectations. Distance helped, but it did not make their gaze disappear. I could be alone and still imagine the verdict of people who were nowhere near me.',
      },
      {
        id: 'ia-2',
        kind: 'research',
        title: 'Desire is not born in isolation',
        body: 'Lacan’s account of desire made this harder for me in a useful way. Desire is not simply a private object hidden inside us before society arrives. We learn to want in a world already organized by language, recognition, prohibition, fantasy, and other people.',
        source: 'Jacques Lacan · Écrits; Seminar XI',
      },
      {
        id: 'ia-3',
        kind: 'experience',
        title: 'Removing the audience',
        body: 'I started testing my ambitions with a strange exercise: if nobody could know I achieved this, what would remain? The answer was rarely nothing. Usually the desire split. Money remained. Curiosity remained. Sometimes the title collapsed completely.',
      },
      {
        id: 'ia-4',
        kind: 'fragment',
        body: 'Perhaps freedom is not the absence of other voices. Perhaps it begins when I can hear them clearly enough to answer rather than obey them automatically.',
      },
    ],
  },
  {
    id: 'river-does-not-answer',
    title: 'The River Does Not Answer',
    creator: 'Elias Rowan',
    intro: 'A short poem left for people who keep asking life to explain itself before they live it.',
    tags: ['poem', 'listening', 'meaning', 'siddhartha'],
    shelf: 'table',
    coverImageUri: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1400&q=80',
    blocks: [
      {
        id: 'river-1',
        kind: 'poem',
        title: 'River',
        body: 'I asked the river where it was going.\nIt carried the moon apart\nand gave me no direction.\n\nI asked again.\nA branch passed between us.\n\nBy morning I understood less,\nbut I had learned to listen.',
      },
      {
        id: 'river-2',
        kind: 'writing',
        body: 'I wrote this after rereading Siddhartha. What stayed with me was not an answer from the ferryman, but the possibility that another person can give you enough attention for your own thought to become audible.',
      },
    ],
  },
  {
    id: 'habit-resistance',
    title: 'What Habit Does Before We Notice',
    creator: 'Nora Bell',
    intro: 'Research notes on habit, attention, and why repeated action can begin to feel like reality itself.',
    tags: ['research', 'habit', 'attention', 'freedom'],
    shelf: 'study',
    blocks: [
      {
        id: 'habit-1',
        kind: 'research',
        title: 'A working claim',
        body: 'Habit does more than make action efficient. Repetition can also narrow what appears available to attention. A familiar response becomes easier to perform and, eventually, easier to mistake for the only response.',
        source: 'Research note · references collected by the author',
      },
      {
        id: 'habit-2',
        kind: 'question',
        body: 'When a choice feels “natural,” how much of that feeling comes from conviction and how much comes from repetition?',
      },
      {
        id: 'habit-3',
        kind: 'writing',
        body: 'I do not think the answer is to distrust habit. We need habits to act at all. I am more interested in the moments when resistance appears—when something in us interrupts the automatic path and makes another action visible.',
      },
    ],
  },
  {
    id: 'small-room',
    title: 'A Small Room I Kept Returning To',
    creator: 'Noah Vale',
    intro: 'An unfinished personal note about memory, grief, and places that continue to exist after we leave them.',
    tags: ['experience', 'memory', 'grief', 'place'],
    shelf: 'table',
    coverImageUri: 'https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=1400&q=80',
    blocks: [
      {
        id: 'room-1',
        kind: 'experience',
        body: 'For years I remembered the room incorrectly. In my memory it was larger, the window was higher, and the afternoon light lasted longer. When I returned, the room was ordinary. I was surprised by how disappointed I felt.',
      },
      {
        id: 'room-2',
        kind: 'fragment',
        body: 'Maybe memory does not preserve places. Maybe it gives certain parts of us somewhere to continue living.',
      },
    ],
  },
];

export function getAllPathText(path: DepthPath) {
  return [path.title, path.creator, path.intro ?? '', ...path.tags, ...path.blocks.flatMap((b) => [b.title ?? '', b.body, b.source ?? '', b.caption ?? ''])]
    .join(' ')
    .toLowerCase();
}
