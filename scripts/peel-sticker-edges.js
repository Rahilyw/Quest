#!/usr/bin/env node
/**
 * peel-sticker-edges.js — trim the white edge and shadow off stickers uploaded
 * before December 2026, when the pipeline baked them in. New uploads have neither.
 *
 * Usage:
 *   node scripts/peel-sticker-edges.js --env <env file> [--preview <dir>] [--apply]
 *
 *   --env      File with SUPABASE_URL and SUPABASE_SECRET_KEY, e.g.
 *              apps/admin/.env.development.local (local). Required, so the target
 *              is always a choice; the host is printed before anything happens.
 *   --preview  Write each sticker before and after into <dir> to look at first.
 *   --apply    Upload the trimmed stickers and point quests.cutout_url and
 *              stickers.image_url at them. Without it, nothing is written.
 *
 * Each trimmed sticker goes to a new path (stored stickers are cached for a year,
 * so overwriting in place would keep showing the old one). The old files are kept,
 * and their paths printed, so a run can be undone by pointing the rows back.
 * Stickers that have no white edge are skipped, so running it twice is safe.
 */

'use strict'

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const adminDir = path.join(__dirname, '../apps/admin')
const { peelStickerEdge } = require(path.join(adminDir, 'lib/sticker-pipeline.js'))
const { createClient } = require(require.resolve('@supabase/supabase-js', { paths: [adminDir] }))

const BUCKET = 'quest-cutouts'

function arg(name) {
  const i = process.argv.indexOf(name)
  return i === -1 ? null : process.argv[i + 1] || null
}

function readEnv(file) {
  const env = {}
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2')
  }
  return env
}

/** Object path inside the bucket, from a public URL; null for anything else. */
function objectPath(url) {
  const marker = `/${BUCKET}/`
  const i = url ? url.indexOf(marker) : -1
  if (i === -1) return null
  const p = decodeURIComponent(url.slice(i + marker.length).split('?')[0])
  return p && !p.includes('..') ? p : null
}

async function main() {
  const envFile = arg('--env')
  if (!envFile || process.argv.includes('--help')) {
    console.log('Usage: node scripts/peel-sticker-edges.js --env <env file> [--preview <dir>] [--apply]')
    process.exit(envFile ? 0 : 1)
  }
  const env = readEnv(envFile)
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new Error(`${envFile} needs SUPABASE_URL and SUPABASE_SECRET_KEY`)
  const apply = process.argv.includes('--apply')
  const previewDir = arg('--preview')
  if (previewDir) fs.mkdirSync(previewDir, { recursive: true })

  console.log(`Target: ${new URL(env.SUPABASE_URL).host}  (${apply ? 'APPLY: will upload and update rows' : 'dry run'})`)
  const db = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } })

  const { data: quests, error: qErr } = await db.from('quests').select('id, title, cutout_url').not('cutout_url', 'is', null)
  if (qErr) throw qErr
  const { data: stickers, error: sErr } = await db.from('stickers').select('id, image_url')
  if (sErr) throw sErr

  const urls = new Map() // url -> label
  for (const q of quests) urls.set(q.cutout_url, `quest "${q.title}"`)
  for (const s of stickers) if (!urls.has(s.image_url)) urls.set(s.image_url, `sticker ${s.id}`)

  const counts = { trimmed: 0, clean: 0, skipped: 0 }
  const kept = []
  for (const [url, label] of urls) {
    const from = objectPath(url)
    if (!from) {
      console.log(`- skip ${label}: not in the ${BUCKET} bucket`)
      counts.skipped++
      continue
    }
    const { data: blob, error: dErr } = await db.storage.from(BUCKET).download(from)
    if (dErr) {
      console.log(`- skip ${label}: download failed (${dErr.message})`)
      counts.skipped++
      continue
    }
    const before = Buffer.from(await blob.arrayBuffer())
    const peeled = await peelStickerEdge(before)
    if (!peeled) {
      console.log(`  clean ${label}: no white edge`)
      counts.clean++
      continue
    }
    counts.trimmed++
    if (previewDir) {
      const name = from.replace(/[\\/]/g, '_').replace(/\.webp$/, '')
      fs.writeFileSync(path.join(previewDir, `${name}.before.webp`), before)
      fs.writeFileSync(path.join(previewDir, `${name}.after.webp`), peeled.buffer)
    }
    if (!apply) {
      console.log(`  would trim ${label}: ${from}`)
      continue
    }
    const to = `${path.posix.dirname(from)}/${crypto.randomUUID()}.webp`
    const { error: uErr } = await db.storage
      .from(BUCKET)
      .upload(to, peeled.buffer, { contentType: 'image/webp', upsert: false, cacheControl: '31536000' })
    if (uErr) throw new Error(`upload for ${label} failed: ${uErr.message}`)
    const next = db.storage.from(BUCKET).getPublicUrl(to).data.publicUrl
    const { error: q2 } = await db.from('quests').update({ cutout_url: next }).eq('cutout_url', url)
    if (q2) throw new Error(`updating quests for ${label} failed: ${q2.message}`)
    const { error: s2 } = await db.from('stickers').update({ image_url: next }).eq('image_url', url)
    if (s2) throw new Error(`updating stickers for ${label} failed: ${s2.message}`)
    kept.push(`${from} -> ${to}`)
    console.log(`✓ trimmed ${label}: ${to}`)
  }

  console.log(`\n${counts.trimmed} ${apply ? 'trimmed' : 'to trim'}, ${counts.clean} already clean, ${counts.skipped} skipped`)
  if (kept.length) console.log(`Old files kept (old -> new), to undo:\n  ${kept.join('\n  ')}`)
}

main().catch((err) => {
  console.error(`Error: ${err.message || err}`)
  process.exit(1)
})
