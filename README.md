# NextMove AI

NextMove AI is an agentic productivity assistant that helps people recover from urgent deadlines before they become missed opportunities.

Most reminder apps only tell users that something is due. NextMove AI goes further: it ranks deadline risk, explains what matters most, creates a step-by-step rescue plan, opens a Google Calendar focus block, supports voice task capture, and helps users build habits that prevent the next emergency.

## Problem

Students, builders, professionals, and entrepreneurs often do not fail because they forget everything. They fail because they notice important commitments too late and do not know what action to take first.

Common pain points:

- Deadlines are scattered across memory, notes, chat, email, and calendars.
- Reminder apps are passive and do not help with prioritization.
- Users waste critical time deciding where to start.
- High-pressure tasks create procrastination, perfectionism, and context switching.
- A missed assignment, bill, interview prep task, or submission can have real consequences.

## Solution

NextMove AI acts like a deadline co-pilot. When a user adds a commitment, the app evaluates urgency, impact, and effort, then generates a practical rescue plan that can be executed immediately.

Core idea:

```text
Urgent task -> AI priority analysis -> next best action -> focused time block -> rescued task
```

The product is designed around one question:

> What should I do next, right now, to save this commitment?

## Key Features

- **Firebase email authentication**: Users can sign up and sign in securely with email/password.
- **Persistent login session**: Users stay signed in after reload and are asked to sign in again only after logout or invalid session.
- **Priority Radar**: Tasks are ranked by deadline pressure, effort, and impact.
- **AI Rescue Plan**: Gemini creates a personalized next action, reason, blockers, micro-steps, and schedule.
- **Google Calendar focus block**: Users can open a ready-to-save Calendar event for immediate execution.
- **Voice task capture**: Users can quickly capture urgent commitments using the Chrome Web Speech API.
- **Habit Engine**: The app nudges prevention habits so the same deadline chaos does not repeat.
- **Offline fallback mode**: If API keys are missing, the app still demonstrates core planning behavior with local logic.
- **Responsive UI**: The dashboard works across laptop and mobile screens for hackathon demos.

## Google Technologies Used

NextMove AI is built to show practical use of Google developer technologies, not just mention them.

| Google Resource | How NextMove AI Uses It |
| --- | --- |
| **Google AI Studio / Gemini API** | Generates structured rescue plans from task details, including next action, blockers, micro-steps, urgency label, schedule, and habit nudge. |
| **Firebase Authentication** | Provides email/password sign-up and sign-in so each user can access a personal workspace. |
| **Firebase Firestore REST API** | Stores user-specific tasks in the cloud under each authenticated user. |
| **Firebase project configuration** | Uses Vite environment variables for API key, project ID, auth domain, app ID, sender ID, and storage bucket. |
| **Google Calendar deep links** | Creates ready-to-open focus block events so the AI plan can turn into scheduled action. |
| **Chrome Web Speech API** | Enables voice-based task capture for faster input during stressful moments. |

## Why Google Resources Matter Here

Google tools are not used as decoration. Each one supports a specific product need:

- **Gemini** gives the app intelligence, transforming a task into a realistic action plan.
- **Firebase Auth** gives users secure identity and separates personal task spaces.
- **Firestore** makes commitments available after refresh and across sessions.
- **Google Calendar** turns advice into an execution block, reducing the gap between planning and doing.
- **Chrome Web Speech** reduces friction when users are overwhelmed and need to capture a task quickly.

Together, these resources create an end-to-end flow:

```text
Authenticate -> Add task -> Analyze with Gemini -> Save to Firestore -> Schedule in Google Calendar -> Act
```

## Hackathon Impact

NextMove AI targets a real, relatable problem: missed commitments caused by late prioritization and decision paralysis.

Potential users:

- Students managing assignments, exams, applications, and hackathon submissions.
- Job seekers preparing interviews, resumes, and deadlines.
- Freelancers juggling client tasks and invoices.
- Founders tracking pitches, bills, investor follow-ups, and launch tasks.
- Busy individuals managing everyday deadlines like payments, forms, and appointments.

The impact is immediate because the app does not require a long onboarding process. A user can add one urgent task and get a useful plan within seconds.

## Judging Alignment

| Hackathon Criteria | Project Strength |
| --- | --- |
| **Problem Solving** | Solves a common productivity failure: knowing what is urgent but not knowing the next action. |
| **Creativity** | Moves beyond passive reminders into active rescue planning and habit prevention. |
| **Technical Implementation** | Uses React, TypeScript, Vite, Gemini, Firebase Auth, Firestore REST, Google Calendar links, and voice input. |
| **Use of Google Technologies** | Integrates multiple Google resources into one user journey. |
| **User Experience** | Provides a polished dashboard, auth flow, priority cards, agent plan, and responsive layout. |
| **Practicality** | Works as a real prototype with authentication, persistence, AI planning, and calendar scheduling. |

## Product Flow

1. User signs up or signs in with Firebase Authentication.
2. User adds an urgent task manually or through voice input.
3. NextMove AI calculates a deadline risk score.
4. Gemini generates a rescue plan with:
   - priority score
   - urgency label
   - next best action
   - reason
   - schedule
   - blockers
   - micro-steps
   - habit nudge
5. User opens a Google Calendar focus block.
6. User marks the task as rescued.
7. The habit engine nudges prevention for future deadlines.

## Architecture

```text
React + TypeScript + Vite
        |
        |-- Firebase Authentication REST API
        |       |-- email/password signup
        |       |-- email/password signin
        |       |-- session persistence with refresh token
        |
        |-- Firebase Firestore REST API
        |       |-- user-scoped task storage
        |       |-- cloud task loading
        |
        |-- Gemini API
        |       |-- rescue plan generation
        |       |-- fallback local planner if unavailable
        |
        |-- Google Calendar
        |       |-- focus block event URL
        |
        |-- Chrome Web Speech API
                |-- voice task capture
```

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Custom CSS with responsive layout and glass-style dashboard panels
- **Icons**: Lucide React
- **AI**: Gemini API through Google AI Studio
- **Authentication**: Firebase Authentication REST API
- **Database**: Firebase Firestore REST API
- **Scheduling**: Google Calendar event links
- **Voice**: Chrome Web Speech API

## Setup

Install dependencies:

```bash
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Add Google and Firebase keys to `.env`:

```bash
VITE_GEMINI_API_KEY=your_google_ai_studio_api_key
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

## Firebase Setup Notes

In Firebase Console:

1. Create or select a Firebase project.
2. Enable **Authentication**.
3. Enable **Email/Password** as a sign-in provider.
4. Create a **Firestore Database**.
5. Add your Firebase web app config values to `.env`.

Suggested Firestore structure:

```text
users/{userId}/tasks/{taskId}
```

This keeps every user's tasks separate and supports authenticated cloud sync.

## Demo Script

Use this flow for a hackathon presentation:

1. Open NextMove AI and show the polished sign-in/sign-up screen.
2. Sign in with Firebase email authentication.
3. Show that the user stays signed in after refresh.
4. Open the dashboard and explain the **Priority Radar**.
5. Select the sample hackathon task.
6. Click **Generate AI rescue plan** to demonstrate Gemini output.
7. Point out the AI-generated next action, blockers, micro-steps, and schedule.
8. Click **Add Google Calendar focus block** to show execution support.
9. Add a new urgent task manually or with voice.
10. Mark a task as rescued and show how the habit engine prevents repeat chaos.

## Example Use Case

A student realizes their hackathon prototype is due in four hours.

Instead of panicking, they open NextMove AI, add the submission task, and receive:

- A deadline risk score.
- A direct next action.
- A four-step execution schedule.
- Blockers to avoid.
- Micro-steps to start immediately.
- A Google Calendar focus block.

The app turns a vague emergency into a concrete plan.

## Current Status

Implemented:

- React dashboard
- Firebase email sign-up/sign-in
- Persistent auth session
- User-scoped Firestore task saving
- Gemini rescue plan generation
- Offline fallback planner
- Google Calendar focus block links
- Voice input support
- Responsive UI

## Future Scope

- Gmail deadline extraction with explicit user permission.
- Google Calendar API OAuth for real two-way calendar sync.
- Firebase Cloud Functions for scheduled reminders and escalation.
- Firebase Cloud Messaging for push notifications.
- Vertex AI / Gemini structured outputs with long-term user memory.
- Google Tasks integration for task import/export.
- Analytics dashboard for missed vs rescued commitments.
- Team mode for shared hackathon, classroom, or startup deadlines.

## One-Line Pitch

NextMove AI is an agentic deadline co-pilot that uses Google AI and Firebase to turn urgent commitments into immediate, scheduled action.
