-- 054: City feed. Completion captions and emoji reactions.
--
-- Captions: one optional line of text on a completion, 1 to 140 code points,
-- already trimmed. char_length counts code points, so 140 emoji fit.
-- 038 dropped the table-level SELECT grant on completions and granted columns
-- back one by one, so the new column needs its own grant or clients read
-- nothing from it.
--
-- Reactions: fire / clap / go, one row per (completion, user, kind). Visibility
-- and insert rights follow can_view_completion (027), so private feeds and
-- blocked pairs are enforced in RLS. No notifications are fed from this table.
-- Idempotent: safe to re-apply.

-- ─── CAPTIONS ────────────────────────────────────────────────────────────────

ALTER TABLE completions
  ADD COLUMN IF NOT EXISTS caption text
  CONSTRAINT completions_caption_check CHECK (
    caption IS NULL
    OR (char_length(caption) BETWEEN 1 AND 140 AND caption = btrim(caption))
  );

GRANT SELECT (caption) ON TABLE completions TO anon, authenticated;

-- ─── REACTIONS ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS completion_reactions (
  completion_id UUID NOT NULL REFERENCES completions(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  kind          TEXT NOT NULL CHECK (kind IN ('fire', 'clap', 'go')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (completion_id, user_id, kind)
);

CREATE INDEX IF NOT EXISTS idx_completion_reactions_completion
  ON completion_reactions(completion_id);
CREATE INDEX IF NOT EXISTS idx_completion_reactions_user_created
  ON completion_reactions(user_id, created_at);

ALTER TABLE completion_reactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Reactions visible on visible completions" ON completion_reactions;
CREATE POLICY "Reactions visible on visible completions"
  ON completion_reactions FOR SELECT
  TO authenticated
  USING (
    can_view_completion(completion_id)
    AND NOT is_blocked_pair(auth.uid(), user_id)
  );

DROP POLICY IF EXISTS "Users react to visible completions" ON completion_reactions;
CREATE POLICY "Users react to visible completions"
  ON completion_reactions FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND can_view_completion(completion_id)
  );

DROP POLICY IF EXISTS "Users remove own reactions" ON completion_reactions;
CREATE POLICY "Users remove own reactions"
  ON completion_reactions FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- 120 per hour, same shape as enforce_like_rate_limit (029).
CREATE OR REPLACE FUNCTION enforce_reaction_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT count(*) FROM completion_reactions
       WHERE user_id = NEW.user_id
         AND created_at >= now() - interval '1 hour') >= 120
  THEN
    RAISE EXCEPTION 'REACTION_RATE_LIMITED'
      USING ERRCODE = 'check_violation', HINT = 'REACTION_RATE_LIMITED';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION enforce_reaction_rate_limit() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_reaction_rate_limit ON completion_reactions;
CREATE TRIGGER trg_enforce_reaction_rate_limit
  BEFORE INSERT ON completion_reactions
  FOR EACH ROW
  EXECUTE FUNCTION enforce_reaction_rate_limit();
