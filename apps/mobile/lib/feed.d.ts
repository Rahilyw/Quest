export type ReactionKind = 'heart' | 'fire' | 'clap' | 'go'
export type ReactionState = { counts: Record<ReactionKind, number>; mine: Set<ReactionKind> }

export type StoryPhoto = {
  id: string
  user_id: string
  username: string
  avatar_url: string | null
  photo_url: string
  selfie_url: string | null
  completed_at: string
  like_count: number
}

export type StoryRow = {
  id: string
  quest_id: string
  completed_at: string
  user_id: string
  photo_url: string
  selfie_url: string | null
  profile: { username: string; avatar_url: string | null } | null
  quest: { title: string; category: string; cutout_url: string | null; cover_image_url: string | null } | null
}

export type StoryGroup = {
  questId: string
  title: string
  category: string
  cutoutUrl: string | null
  coverUrl: string | null
  count: number
  latestAt: string
  photos: StoryPhoto[]
}

export const REACTIONS: Array<{ kind: ReactionKind; label: string; icon: string }>
export const CAPTION_MAX: number

export function normalizeCaption(raw: string | null | undefined): string | null
export function captionLength(s: string): number
export function captionCounter(s: string): string | null
export function bubbleCopy(post: {
  caption: string | null
  quest: { title: string; action_phrase: string | null }
}): string
export function reactionState(row: {
  like_count: number
  reactions: Array<{ kind: string }>
  viewer_liked: boolean
  viewer_reactions: string[]
}): ReactionState
export function applyReaction(state: ReactionState, kind: ReactionKind, on: boolean): ReactionState
export function topReactions(state: ReactionState, n?: number): Array<{ kind: ReactionKind; count: number }>
export function reactionLabel(kind: ReactionKind, count: number, mine: boolean): string
export function groupStories(rows: StoryRow[], now: Date): StoryGroup[]
export function defaultFeedMode(followingCount: number): 'following' | 'city'
