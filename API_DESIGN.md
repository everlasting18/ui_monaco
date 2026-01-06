# HookMaster Architecture & API Design

## 1. System Overview

HookMaster is a web-based IDE designed to manage, edit, and deploy server-side
hooks for PocketBase applications. It allows developers to write JavaScript
(Goja) code, simulate execution, and deploy versioned hooks directly to
production.

### Architecture

- **Frontend**: React, Vite, TailwindCSS, Monaco Editor.
- **Backend (Target)**: PocketBase (Go/Goja).
- **API Communication**: RESTful JSON API.
- **Simulation**: Client-side Sandbox (Mock Runtime) for immediate feedback.

---

## 2. Database Schema (PocketBase)

The system requires two core collections in PocketBase to manage the lifecycle
of hooks.

### 2.1 Collection: `hooks`

Stores the _current_ state of a hook file. This acts as the "Working Directory"
or "Draft" state.

| Field              | Type      | Required | Description                                                              |
| :----------------- | :-------- | :------- | :----------------------------------------------------------------------- |
| `id`               | Record ID | Yes      | Unique identifier (e.g., `hk_8s9d7f`)                                    |
| `project_id`       | Text      | Yes      | Groups hooks by project/tenant                                           |
| `filename`         | Text      | Yes      | Unique filename (e.g., `onUserCreate.js`). Regex: `^[a-zA-Z0-9_-]+\.js$` |
| `content`          | Text      | No       | The current _draft_ code content                                         |
| `is_deployed`      | Boolean   | Yes      | `true` if current content matches the active deployed version            |
| `version`          | Number    | Yes      | Current active version number (increments on deploy)                     |
| `deployed_by`      | Relation  | No       | User ID who last deployed                                                |
| `last_deployed_at` | Date      | No       | Timestamp of last deployment                                             |

### 2.2 Collection: `hook_versions`

Stores the immutable history of deployed hooks for rollback and auditing.

| Field         | Type      | Required | Description                                |
| :------------ | :-------- | :------- | :----------------------------------------- |
| `id`          | Record ID | Yes      | Unique identifier                          |
| `hook_id`     | Relation  | Yes      | Reference to parent `hooks` record         |
| `version`     | Number    | Yes      | Version number of this snapshot            |
| `content`     | Text      | Yes      | The code content at the time of deployment |
| `note`        | Text      | No       | Commit message / Deploy note               |
| `deployed_by` | Relation  | Yes      | User ID who performed the deploy           |
| `created`     | Date      | Yes      | Timestamp                                  |

---

## 3. API Reference

All API responses follow the standard JSON format. **Base URL**: `/api`

### 3.1 Hooks Management

#### `GET /api/hooks`

Retrieve all hooks for the current project.

- **Response**: `200 OK` -> `HookFile[]`

#### `GET /api/hooks/:id`

Retrieve a specific hook details.

- **Response**: `200 OK` -> `HookFile`
- **Error**: `404 Not Found`

#### `POST /api/hooks`

Create a new hook file.

- **Body**: `{ "filename": "myScript.js", "content": "..." }`
- **Validation**: Check for duplicate `filename` in project.
- **Response**: `201 Created` -> `HookFile`

#### `PATCH /api/hooks/:id`

Update draft content or filename.

- **Body**: `{ "content": "new code...", "filename": "rename.js" }`
- **Logic**: Setting `content` automatically sets `is_deployed = false`.
- **Response**: `200 OK` -> `HookFile`

#### `DELETE /api/hooks/:id`

Delete a hook and potentially its history (soft delete recommended).

- **Response**: `204 No Content`

### 3.2 Deployment Flow

#### `POST /api/hooks/:id/deploy`

Promote the current draft to production.

- **Body**: `{ "note": "Fix login bug" }`
- **Server-Side Logic**:
  1. **Transaction Start**:
  2. Fetch current `hooks` record.
  3. Create new record in `hook_versions` with current content/version.
  4. Update `hooks` record:
     - `version` = `version + 1`
     - `is_deployed` = `true`
     - `last_deployed_at` = `NOW()`
  5. **Transaction Commit**.
- **Response**: `200 OK` -> `HookFile` (Updated)

---

## 4. Hook Runtime Environment (Simulation & Production)

Code written in HookMaster runs in a simulated Goja environment. The following
globals are available:

### 4.1 Global Objects

#### `$app`

The main application instance.

- `$app.dao()`: Access the database abstraction object.
  - `.findRecordById(collection, id)`: Returns a Record.
  - `.saveRecord(record)`: Persists a Record.
  - `.deleteRecord(record)`: Deletes a Record.
- `$app.logger()`: System logger access.

#### `console`

Standard console output.

- `console.log(...)`: Info level logs.
- `console.error(...)`: Error level logs.
- `console.warn(...)`: Warning level logs.

### 4.2 Hook Registration

#### `onRecordCreate(handler, collection)`

Triggered when a record is created.

- **handler**: `(e) => { ... }`
- **e.record**: The record being created.
- **e.next()**: Proceed to next hook/handler.

#### `onRecordUpdate(handler, collection)`

Triggered when a record is updated.

#### `routerAdd(method, path, handler)`

Register a custom HTTP route.

- **method**: `GET`, `POST`, etc.
- **handler**: `(c) => { return c.json(200, {...}) }`

### 4.3 Utilities

#### `$util`

Helper functions.

- `$util.slugify(str)`: Convert string to slug.
- `$util.randomString(len)`: Generate random string.

### 4.4 Errors (Exceptions)

- `BadRequestError(message)`
- `NotFoundError(message)`
- `ForbiddenError(message)`

---

## 5. Error Handling Codes

| HTTP Code | Error Key          | Description               | Frontend Action          |
| :-------- | :----------------- | :------------------------ | :----------------------- |
| `400`     | `validation_error` | Invalid input syntax/data | Show Toast Error         |
| `404`     | `not_found`        | Hook ID not found         | Redirect to Dashboard    |
| `409`     | `conflict`         | Filename already exists   | Highlight Filename Input |
| `500`     | `internal`         | Server crash / DB error   | Show "Retry" Modal       |

---

## 6. Future Roadmap

- **Real-time Collaboration**: WebSocket integration for multi-user editing.
- **TypeScript Support**: Native TS compilation in backend.
- **Integration Tests**: Ability to define test cases for hooks within the UI.
