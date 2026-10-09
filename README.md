# Lexo AI

Write and speak English with confidence.

## 1. Project overview

Lexo AI is a full-stack educational tool designed to help users improve their English writing and speaking skills. Instead of just pointing out mistakes, the platform provides clear explanations, detailed grammar scoring, and tracks your improvement over time through a personalized dashboard. It is built for students, professionals, and language learners looking to perfect their everyday English.

## 2. Key features

- **AI-powered Grammar Checking:** Instant error explanation and gamified grammar score from 0–100.
- **Practice Studio:** Comprehensive suite for tone rewriting, smart replies, and interactive scenario practice (Roleplay).
- **Interactive Dashboard:** Visualizes persistent writing history, average score calculations, and daily learning streaks.
- **Secure Authentication & Prompts:** User sessions and profiles powered by Clerk. Input sanitization and delimiters reduce prompt-injection risk.

## 3. Screenshots

| Home | Practice Studio | Dashboard |
|:---:|:---:|:---:|
| <img src="./docs/screenshots/home.png" width="250"/> | <img src="./docs/screenshots/practice-studio.png" width="250"/> | <img src="./docs/screenshots/dashboard.png" width="250"/> |

## 4. Live Demo

`Live Demo:` _(Deploy to Vercel and add your URL here)_

### Vercel Deployment Notes
To deploy this project:
1. Push your repository to GitHub.
2. Go to Vercel and import your repository.
3. In the Vercel dashboard, navigate to your project settings -> Environment Variables.
4. Add all variables from your `.env.example` (GEMINI_API_KEY, DATABASE_URL, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY).
5. Trigger a new deployment.

## 5. Tech stack

- **Frontend:** Next.js (App Router), React, Tailwind CSS, Recharts
- **Backend/API:** Next.js API Routes (Zod validation, rate limiting)
- **Database:** Prisma ORM, Neon PostgreSQL
- **Authentication:** Clerk
- **AI Integration:** Google Gemini API

## 6. Architecture

User
→ Next.js UI (Client checks auth & supported browser capabilities)
→ Clerk Authentication
→ Next.js API Routes (Rate Limit -> Schema Validation -> Sanitization)
→ Gemini AI (Grammar, Tone Processing, Roleplay Generation)
→ Prisma ORM
→ Neon PostgreSQL
→ Dashboard / Learning History

### Security Notes
- All system prompts are isolated on the server (`lib/pos/scenarios.ts` and `lib/pos/prompts.ts`).
- User input is stripped of XML tags (`<user_text>`) using `sanitizeUserText` to prevent prompt injection attacks.
- Inputs are strictly validated using `Zod` schemas before hitting the AI model.

## 7. Database

The application uses Prisma with PostgreSQL and stores:
- **User:** Tracks user profiles, longest streaks, current streaks, and the date of their last practice (`lastPracticeAt`).
- **GrammarCheckHistory:** Logs every practice submission, the original text, corrected text, the resulting AI score (0-100), detailed feedback, and timestamps.

## 7. Authentication
This project uses Clerk for authentication.
- **Sign In/Up:** Available via the navigation bar modal, or dedicated `/sign-in` and `/sign-up` pages.
- **Protected Routes:** `/dashboard` and `/api/dashboard` require authentication. Unauthenticated users are redirected.
- **AI Routes:** All AI feature routes require a valid session to ensure usage tracking and prevent abuse.

## 8. Database

To run the project locally, clone the repository and install the dependencies:

```bash
git clone https://github.com/AkshataZanjari/english-mentor-ai.git
cd english-mentor-ai
npm install
```

Create a `.env` file at the root of the project by copying `.env.example`:

```bash
cp .env.example .env
```

Fill in your actual API keys in `.env` (do not commit this file). Then initialize the database schema:

```bash
npx prisma db push
```

Start the development server:

```bash
npm run dev
```

## 9. Environment variables

You will need to configure the following variables in your `.env` file, as shown in `.env.example`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
DATABASE_URL=your_postgres_connection_string_here
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/
```

## 10. Project structure

```text
english-mentor-ai/
├── app/                  # Next.js App Router (pages, layouts, api routes)
│   ├── api/              # API Routes (grammar, roleplay, etc.)
│   ├── dashboard/        # Protected dashboard route
│   └── practice/         # Practice tools (Rewrite, Smart Reply, Role-play)
├── components/           # Reusable React components (UI, charts, grammar tools)
├── eval/                 # Evaluation dataset and scripts for model accuracy (Grammar & Roleplay)
├── lib/                  # Utility functions and shared configuration (Prisma, Gemini, Rate Limiting, Sanitization)
├── prisma/               # Database schema
├── scripts/              # Development scripts and utilities
├── tests/                # Vitest unit tests for schemas, logic, and sanitization
```

## 11. Testing and Evaluation

Run unit tests for logic and schemas:
```bash
npm run test
```

Run evaluation script against the sample dataset (requires GEMINI_API_KEY):
```bash
npm run eval
```

## 12. Troubleshooting

- **Voice Input Not Working:** The microphone feature relies on the Web Speech API, which is fully supported only in Google Chrome and Microsoft Edge. You must allow microphone permissions in your browser. Additionally, voice input requires the site to be served over HTTPS (or `localhost` during development).

## 13. Author

Akshata Zanjari  
B.Tech Information Technology
