import {z} from 'zod';

export const SCENE_TYPES = [
  'title', // title card with chips
  'bubble', // chat / complaint bubble
  'phone', // phone mockup
  'mcq', // checkbox question
  'form', // form with fields filling in
  'json', // JSON box with highlighted spans
  'output', // labelled output card (label / probability / reason)
  'bars', // bar comparison
  'stat', // big stat card (claim vs test)
  'summary', // 3-line summary card
  'specialists', // specialist character cards
  'character', // desk + window scene with a recurring character
  'recap', // recap list (act 3)
] as const;
export type SceneType = (typeof SCENE_TYPES)[number];

export const LineSchema = z.object({
  text: z.string().min(1),
  sceneType: z.enum(SCENE_TYPES),
  props: z
    .object({
      act: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      title: z.string().min(1),
    })
    .passthrough(),
});
export type Line = z.infer<typeof LineSchema>;

export const ScriptSchema = z.object({
  episode: z.string(),
  topic: z.string(),
  sources: z.array(z.object({id: z.string(), title: z.string(), url: z.string().url()})).min(1),
  lines: z.array(LineSchema).min(8),
  caption: z.object({
    hook: z.string().min(1),
    body: z.string().optional(),
    cta: z.string().optional(),
    source: z.string().optional(),
    hashtags: z.array(z.string()).min(3).max(5),
  }),
});
export type Script = z.infer<typeof ScriptSchema>;

export type Word = {text: string; start: number; end: number};

// A caption chunk: a piece of the spoken line shown in the chip, timed on word timestamps.
export type Chunk = {text: string; start: number; end: number};

export type TimedLine = Line & {
  start: number; // seconds, first word of the line
  end: number; // seconds, start of the next line (or end of audio)
  chunks: Chunk[];
  words: Word[];
};

export type Timeline = {
  episode: string;
  audio: string; // file name under public/audio
  audioDuration: number; // seconds
  lines: TimedLine[];
};
