# Project 3 — Habit tracker (full-stack + REST API)

**Status:** in development

## Scope

A small but complete product: own back end, own API, own front end, and an API test
collection — the full path from HTTP request to rendered UI.

Planned structure:

```
/server        Node.js + Express REST API
/client        vanilla JS front end
/postman       API test collection
API.md         endpoint reference
/tests         API and end-to-end tests
```

## Planned API

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/habits` | List habits |
| `POST` | `/api/habits` | Create a habit |
| `PATCH` | `/api/habits/:id` | Update a habit |
| `DELETE` | `/api/habits/:id` | Delete a habit |
| `POST` | `/api/habits/:id/check-in` | Log a completion for a given date |
| `GET` | `/api/habits/:id/streak` | Current and longest streak |

## Testing approach

Postman collection covering the happy path, validation errors, 404s on unknown ids,
and malformed payloads — plus automated API tests runnable from the command line,
so the collection is documentation and regression suite at the same time.
