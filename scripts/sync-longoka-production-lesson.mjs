#!/usr/bin/env node

import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

function readArg(name, fallback = '') {
  const index = process.argv.indexOf(`--${name}`)
  return index >= 0 ? String(process.argv[index + 1] || '') : fallback
}

function requirePositiveInteger(name) {
  const value = Number(readArg(name))
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`--${name} must be a positive integer`)
  }
  return value
}

const courseId = requirePositiveInteger('course')
const lessonId = requirePositiveInteger('lesson')
const slug = readArg('slug').trim()
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
  throw new Error('--slug must be a canonical public slug')
}

const origin = new URL(readArg('origin', 'https://longoka.com'))
if (origin.protocol !== 'https:' || origin.username || origin.password || origin.search || origin.hash) {
  throw new Error('--origin must be an HTTPS origin without credentials, query, or fragment')
}

const sourceUrl = new URL(`/api/lessons/${encodeURIComponent(slug)}`, origin).toString()
const response = await fetch(sourceUrl, {
  headers: { Accept: 'application/json' },
  redirect: 'error',
  signal: AbortSignal.timeout(30_000),
})
if (!response.ok) {
  throw new Error(`Longoka production returned HTTP ${response.status}`)
}

const payload = await response.json()
const lesson = payload?.data
if (payload?.success !== true || !lesson || typeof lesson !== 'object') {
  throw new Error('Longoka production returned an invalid lesson payload')
}
if (Number(lesson.course_id) !== courseId || Number(lesson.lesson_id) !== lessonId || lesson.slug !== slug) {
  throw new Error('Longoka production identity does not match the requested course, lesson, and slug')
}

const canonicalJson = JSON.stringify(lesson)
const snapshot = {
  schema_version: 'factory-longoka-canonical-snapshot.v1',
  authority: 'Longoka production database',
  direction: 'LONGOKA_PRODUCTION_TO_FACTORY_READ_ONLY',
  source_url: sourceUrl,
  source_sha256: createHash('sha256').update(canonicalJson).digest('hex'),
  fetched_at: new Date().toISOString(),
  guards: {
    may_update_longoka: false,
    factory_pack_is_not_canonical_course_content: true,
    editorial_review_required_before_derivatives: true,
  },
  lesson,
}

const output = resolve(
  readArg('out', `canonical/longoka/course-${courseId}/lesson-${lessonId}-${slug}.json`),
)
await mkdir(dirname(output), { recursive: true })
await writeFile(output, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
console.log(`Synced Longoka production lesson to ${output}`)
console.log(`Source SHA-256: ${snapshot.source_sha256}`)
