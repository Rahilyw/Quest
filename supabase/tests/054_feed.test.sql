-- 054 feed: completion captions, column grant, reactions RLS and rate limit.
BEGIN;
SELECT plan(9);

-- Caption length is counted in code points and must be trimmed.
DO $$
DECLARE
  u uuid;
  q uuid;
  c uuid;
BEGIN
  u := tests.make_user('cap');
  q := tests.make_quest_none();
  c := tests.insert_completion(u, q);

  UPDATE completions SET caption = repeat('🔥', 140) WHERE id = c;
  IF (SELECT char_length(caption) FROM completions WHERE id = c) <> 140 THEN
    RAISE EXCEPTION '140 code point caption did not store';
  END IF;

  BEGIN
    UPDATE completions SET caption = repeat('🔥', 141) WHERE id = c;
    RAISE EXCEPTION 'expected check_violation for 141 code points';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    UPDATE completions SET caption = '  hi' WHERE id = c;
    RAISE EXCEPTION 'expected check_violation for untrimmed caption';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    UPDATE completions SET caption = '' WHERE id = c;
    RAISE EXCEPTION 'expected check_violation for empty caption';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  UPDATE completions SET caption = NULL WHERE id = c;
END;
$$;
SELECT pass('caption: 140 code points ok, 141 / untrimmed / empty rejected, null ok');

-- Column grant (038 style): authenticated clients can read caption.
DO $$
DECLARE
  a uuid;
  b uuid;
  q uuid;
  c uuid;
  got text;
BEGIN
  a := tests.make_user('colA');
  b := tests.make_user('colB');
  q := tests.make_quest_none();
  c := tests.insert_completion(a, q);
  UPDATE completions SET caption = 'sunset swim' WHERE id = c;

  PERFORM tests.act_as(b);
  SELECT caption INTO got FROM completions WHERE id = c;
  PERFORM tests.clear_auth();
  IF got IS DISTINCT FROM 'sunset swim' THEN
    RAISE EXCEPTION 'authenticated could not read caption (got %)', got;
  END IF;
END;
$$;
SELECT pass('authenticated can SELECT caption on a visible completion');

-- Insert, duplicate, bad kind.
DO $$
DECLARE
  a uuid;
  b uuid;
  q uuid;
  c uuid;
  n int;
BEGIN
  a := tests.make_user('rxA');
  b := tests.make_user('rxB');
  q := tests.make_quest_none();
  c := tests.insert_completion(a, q);

  PERFORM tests.act_as(b);
  INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (c, b, 'fire');

  BEGIN
    INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (c, b, 'fire');
    RAISE EXCEPTION 'expected unique_violation for duplicate reaction';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;

  BEGIN
    INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (c, b, 'heart');
    RAISE EXCEPTION 'expected check_violation for kind heart';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  -- A different kind from the same user is allowed.
  INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (c, b, 'clap');
  PERFORM tests.clear_auth();

  SELECT count(*)::int INTO n FROM completion_reactions WHERE completion_id = c AND user_id = b;
  IF n <> 2 THEN
    RAISE EXCEPTION 'expected 2 reactions, got %', n;
  END IF;
END;
$$;
SELECT pass('reactions: insert ok, duplicate is unique_violation, heart is check_violation');

-- Private feed hides reactions and denies inserts.
DO $$
DECLARE
  a uuid;
  b uuid;
  q uuid;
  c uuid;
  n int;
BEGIN
  a := tests.make_user('privA');
  b := tests.make_user('privB');
  q := tests.make_quest_none();
  c := tests.insert_completion(a, q);

  PERFORM tests.act_as(b);
  INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (c, b, 'go');
  PERFORM tests.clear_auth();

  UPDATE profiles SET feed_public = false WHERE id = a;

  PERFORM tests.act_as(b);
  SELECT count(*)::int INTO n FROM completion_reactions WHERE completion_id = c;
  IF n <> 0 THEN
    RAISE EXCEPTION 'private feed reactions still visible (n=%)', n;
  END IF;
  BEGIN
    INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (c, b, 'fire');
    RAISE EXCEPTION 'insert allowed on private feed';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  PERFORM tests.clear_auth();
END;
$$;
SELECT pass('feed_public=false: reactions hidden and insert denied by RLS');

-- Blocks deny inserts.
DO $$
DECLARE
  a uuid;
  b uuid;
  q uuid;
  c uuid;
BEGIN
  a := tests.make_user('blkA');
  b := tests.make_user('blkB');
  q := tests.make_quest_none();
  c := tests.insert_completion(a, q);

  INSERT INTO blocked_users (blocker_id, blocked_id) VALUES (a, b);

  PERFORM tests.act_as(b);
  BEGIN
    INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (c, b, 'fire');
    RAISE EXCEPTION 'blocked user could react';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  PERFORM tests.clear_auth();
END;
$$;
SELECT pass('blocked user cannot react');

-- Delete only your own reaction.
DO $$
DECLARE
  a uuid;
  b uuid;
  d uuid;
  q uuid;
  c uuid;
  n int;
BEGIN
  a := tests.make_user('delA');
  b := tests.make_user('delB');
  d := tests.make_user('delC');
  q := tests.make_quest_none();
  c := tests.insert_completion(a, q);

  PERFORM tests.act_as(d);
  INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (c, d, 'fire');
  PERFORM tests.clear_auth();
  PERFORM tests.act_as(b);
  INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (c, b, 'fire');

  DELETE FROM completion_reactions WHERE completion_id = c AND user_id = d;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN
    RAISE EXCEPTION 'deleted another user reaction (n=%)', n;
  END IF;

  DELETE FROM completion_reactions WHERE completion_id = c AND user_id = b;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN
    RAISE EXCEPTION 'could not delete own reaction (n=%)', n;
  END IF;
  PERFORM tests.clear_auth();
END;
$$;
SELECT pass('delete affects only the callers own reaction');

-- 120 per hour per user; the 121st raises the shared rate-limit error shape.
DO $$
DECLARE
  b uuid;
  q uuid;
  cids uuid[] := ARRAY[]::uuid[];
  o uuid;
  k text;
  i int;
  hint text;
BEGIN
  b := tests.make_user('rlB');
  q := tests.make_quest_none();
  -- One completion per owner keeps clear of the per-user completion rate limit.
  FOR i IN 1..41 LOOP
    o := tests.make_user('rlO' || i);
    cids := cids || tests.insert_completion(o, q);
  END LOOP;

  FOR i IN 1..40 LOOP
    FOREACH k IN ARRAY ARRAY['fire','clap','go'] LOOP
      INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (cids[i], b, k);
    END LOOP;
  END LOOP;

  PERFORM tests.act_as(b);
  BEGIN
    INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (cids[41], b, 'fire');
    RAISE EXCEPTION 'expected rate limit on the 121st reaction';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS hint = PG_EXCEPTION_HINT;
    IF hint IS DISTINCT FROM 'REACTION_RATE_LIMITED' THEN
      RAISE EXCEPTION 'unexpected hint %', hint;
    END IF;
  END;
  PERFORM tests.clear_auth();
END;
$$;
SELECT pass('121st reaction in an hour raises REACTION_RATE_LIMITED (check_violation)');

-- A blocked reactor's reactions are hidden from the blocker; others stay visible.
DO $$
DECLARE
  a uuid;
  b uuid;
  c uuid;
  d uuid;
  q uuid;
  comp uuid;
  n int;
BEGIN
  a := tests.make_user('bkvA');
  b := tests.make_user('bkvB');
  c := tests.make_user('bkvC');
  d := tests.make_user('bkvD');
  q := tests.make_quest_none();
  comp := tests.insert_completion(a, q);

  PERFORM tests.act_as(c);
  INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (comp, c, 'fire');
  PERFORM tests.clear_auth();
  PERFORM tests.act_as(d);
  INSERT INTO completion_reactions (completion_id, user_id, kind) VALUES (comp, d, 'clap');
  PERFORM tests.clear_auth();

  INSERT INTO blocked_users (blocker_id, blocked_id) VALUES (b, c);

  PERFORM tests.act_as(b);
  SELECT count(*)::int INTO n FROM completion_reactions WHERE completion_id = comp AND user_id = c;
  IF n <> 0 THEN
    RAISE EXCEPTION 'blocked reactor still visible (n=%)', n;
  END IF;
  SELECT count(*)::int INTO n FROM completion_reactions WHERE completion_id = comp AND user_id = d;
  IF n <> 1 THEN
    RAISE EXCEPTION 'unblocked reactor should stay visible (n=%)', n;
  END IF;
  PERFORM tests.clear_auth();
END;
$$;
SELECT pass('blocker does not see the blocked user reactions; others stay visible');

SELECT ok(
  NOT has_function_privilege('authenticated', 'enforce_reaction_rate_limit()', 'EXECUTE')
  AND NOT has_function_privilege('anon', 'enforce_reaction_rate_limit()', 'EXECUTE'),
  'enforce_reaction_rate_limit is not executable by clients'
);

SELECT * FROM finish();
ROLLBACK;
