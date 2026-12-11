# ELlearn IELTS — REST API Reference (`/api/*`)

## Core & Health
- `GET /api/ping` — Quick liveness check
- `GET /api/health` — Database, Redis, CPU/RAM, cache & error metrics

## Auth & Users
- `POST /api/auth/register` — Register learner (`email`, `password`, `name`, `ieltsLevel`)
- `POST /api/auth/login` — Email/password login (bcrypt + brute-force lockout)
- `POST /api/auth/oauth` — NextAuth Google OAuth bridge
- `GET /api/auth/me` — Current authenticated user
- `GET /api/users/me` | `PATCH /api/users/me` | `DELETE /api/users/me`

## Curriculum & Learning
- `GET /api/courses?level=FOUNDATION|BAND_5|BAND_6|BAND_7|BAND_8`
- `GET /api/lessons/:slug` — Full 4-tab lesson detail
- `POST /api/lessons/:id/comments` — Post lesson comment/reply
- `GET /api/vocabulary?level=&lessonId=&pos=&q=&page=&limit=`
- `GET /api/vocabulary/filters`
- `GET /api/grammar?level=&lessonId=&difficulty=&q=`
- `GET /api/grammar/exercises?level=&grammarId=`
- `POST /api/grammar/exercises/:id/check`

## Phonics & IPA Studio + Word Roots + Phrasal Verbs
- `GET /api/phonics/overview`
- `GET /api/phonics/ipa?category=&level=&q=` — 44 IPA symbols
- `GET /api/phonics/roots?level=&q=` — 30 Latin/Greek word roots
- `GET /api/phonics/phrasal-verbs?level=&topic=&q=` — 40 IELTS phrasal verbs & academic synonyms

## Reading & Vi→En Translation
- `GET /api/reading/passages` | `GET /api/reading/passages/:slug` | `POST /api/reading/passages/:slug/submit`
- `GET /api/reading/translations` | `GET /api/reading/translations/:slug` | `POST /api/reading/translations/items/:itemId/check`

## FSRS Spaced Repetition, Tests & Progress
- `GET /api/srs/due` | `GET /api/srs/stats` | `POST /api/srs/review` | `POST /api/srs/add-lesson`
- `GET /api/tests?level=&type=` | `GET /api/tests/:id` | `POST /api/tests/:id/attempt`
- `GET /api/tests/readiness/:level` — IELTS Band readiness estimator
- `POST /api/tests/adaptive/start` | `POST /api/tests/adaptive/answer` — 3-Tier Adaptive Exam
- `GET /api/progress/summary` | `GET /api/progress/daily-plan` | `PATCH /api/progress/lessons/:lessonId`
- `GET /api/search?q=`

## Coach Oliver AI & Dual-Accent Audio TTS
- `GET /api/audio/tts?text=&lang=en-GB|en-US|vi&gender=female|male`
- `GET /api/ai/roleplay-scenarios` | `GET /api/ai/quota`
- `POST /api/ai/chat` | `POST /api/ai/chat/stream`
- `POST /api/ai/voice-roleplay` — Voice Roleplay + English Pronunciation Coach
- `GET /api/ai/weaknesses` | `POST /api/ai/remedial-drill`
- `POST /api/ai/listening-generate` — AI IELTS Listening Studio
- `GET /api/ai/profile` | `PATCH /api/ai/profile` | `DELETE /api/ai/profile`

## Billing, Uploads & Admin
- `GET /api/billing/config` | `GET /api/billing/plans` | `GET /api/billing/status` | `POST /api/billing/checkout` | `POST /api/billing/orders/:id/cancel` | `POST /api/billing/webhook/sepay`
- `POST /api/uploads` (ADMIN)
- `GET /api/admin/stats` | `GET /api/admin/users` | `PATCH /api/admin/users/:id` | `GET /api/admin/vocabulary` | `POST /api/admin/vocabulary` | `DELETE /api/admin/vocabulary/:id` | `GET /api/admin/orders` | `POST /api/admin/orders/:id/approve`
