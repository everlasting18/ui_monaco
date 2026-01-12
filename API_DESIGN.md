# HookMaster API Documentation (Production)

## Base URL

`http://localhost:8041`

## Authentication

Tất cả requests đều yêu cầu API key trong header:
`Authorization: Bearer YOUR_SERVICE_API_KEY`

---

## 1. Bulk Write Hooks

Tạo hoặc cập nhật nhiều hook files cùng lúc.

### Endpoint

`POST /api/hooks/bulk-write`

### Request Body

```json
{
    "project_id": "k5ud5kz3hb62n2p",
    "hooks": [
        {
            "filename": "orders.pb.js",
            "content": "const logic = ...",
            "active": true
        }
    ]
}
```

---

## 2. Get Project Hooks

Lấy danh sách tất cả hooks của một project.

### Endpoint

`GET /api/hooks?project_id=k5ud5kz3hb62n2p`

### Response Example

```json
{
    "success": true,
    "total": 1,
    "hooks": [
        {
            "id": "test",
            "filename": "test.js",
            "content": "test content",
            "active": true,
            "created": "2022-01-01 10:00:00.123Z",
            "updated": "2022-01-01 10:00:00.123Z"
        }
    ]
}
```

---

## 3. Delete Hook

Xóa một hook file.

### Endpoint

`POST /api/hooks/delete`

### Request Body

```json
{
    "project_id": "k5ud5kz3hb62n2p",
    "hook_filename": "orders.pb.js",
    "active": true
}
```

---

## 4. Rename Hook

Đổi tên một hook file.

### Endpoint

`POST /api/hooks/rename`

### Request Body

```json
{
    "project_id": "k5ud5kz3hb62n2p",
    "old_filename": "old.js",
    "new_filename": "new.js",
    "active": true
}
```

---

## Data Model (HookFile)

| Field        | Type   | Description                         |
| :----------- | :----- | :---------------------------------- |
| `id`         | string | Unique identifier                   |
| `project_id` | string | Project ID (k5ud5kz3hb62n2p)        |
| `filename`   | string | Valid filename (.js, .pb.js, .json) |
| `content`    | string | Code content                        |
| `created`    | string | ISO Timestamp                       |
| `updated`    | string | ISO Timestamp                       |
