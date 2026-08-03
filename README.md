# CampusFlow

A campus document request management system, built for **Hack Day**, the hackathon at Kristu Jayanti University. Started as a basic request-tracking tool during the event and was rebuilt in phases to add real authentication, role-based access, and an AI support chatbot.

## What it does

Students can raise document requests (bonafide certificates, transcripts, etc.) and track their status. Teachers and admins get separate dashboards to review and act on those requests. New users don't get instant access — they land in a **Pending Approval** state until an admin manually reviews their account and assigns them a role (student / teacher / admin). Once approved, access is controlled entirely on the server, not just hidden in the UI.

There's also a chat widget wired into Google's Gemini API so users can ask basic questions without digging through the portal.

## Why it's built this way

Most hackathon projects fake a "login system" with local storage or hardcoded checks to save time. We wanted ours to behave like a real production app instead — so registration doesn't equal access, roles are enforced server-side, and passwords are never stored in plain text.

## Tech stack

- **Backend:** Node.js + Express, structured into Controllers / Services / Middlewares / Config (not one giant server.js file)
- **Auth:** JWT stored in HTTP-only cookies, passwords hashed with bcryptjs
- **Database:** SQLite (`campusflow.db`) — tables for users, document_requests, notifications, conversations, and messages
- **Chatbot:** `/api/chat/message` endpoint proxying to Gemini 1.5 Flash, keeping the API key server-side only
- **Frontend:** Existing UI extended with a Register tab, Pending Approval screen, and an Admin Approval panel — kept the original design intact instead of redesigning everything

## How the approval flow works

1. User registers → account is created in a `pending` state
2. Admin logs in, sees pending accounts, assigns a role
3. Admin approves the account
4. User can now log in and gets access scoped to their role via a `requireRole` middleware on the backend

An admin account (`anita.rao@campusflow.edu`) is auto-seeded on first server startup so there's always at least one admin to approve everyone else.

## Testing

```bash
npm test
```
9/9 end-to-end tests passing, covering registration, approval flow, and role-based route access.

## Built for

Hack Day, Kristu Jayanti University

## Team

Built by Dhanashree V Patil and Priyanshu Dagur for Hack Day, Kristu Jayanti University.

## Status

Core flow is complete and tested. No API keys or credentials are committed to the repo — everything sensitive lives in `.env`, which is gitignored.
