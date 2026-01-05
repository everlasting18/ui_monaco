import { HookFile, CodeSnippet } from './types';

export const INITIAL_HOOKS: HookFile[] = [
  {
    "id": "hk_abc123",
    "project_id": "my-shop",
    "filename": "orders.pb.js",
    "version": 5,
    "content": "onRecordCreate((e) => {\n  if (e.record.get('total') < 50000) {\n    throw new BadRequestError('Min 50k');\n  }\n}, 'orders');",
    "is_deployed": true,
    "deployed_by": "admin@shop.com",
    "note": "Add validation đơn tối thiểu 50k",
    "created": "2024-01-10T08:00:00Z",
    "updated": "2024-01-15T09:35:00Z"
  },
  {
    "id": "hk_def456",
    "project_id": "my-shop",
    "filename": "users.pb.js",
    "version": 3,
    "content": "onRecordCreate((e) => {\n  console.log('New user:', e.record.get('email'));\n}, 'users');",
    "is_deployed": true,
    "deployed_by": "dev@shop.com",
    "note": "Log user email",
    "created": "2024-01-12T10:00:00Z",
    "updated": "2024-01-14T15:20:00Z"
  },
  {
    "id": "hk_xyz789",
    "project_id": "my-shop",
    "filename": "helpers.js",
    "version": 1,
    "content": "export const TAX_RATE = 0.1;",
    "is_deployed": false,
    "deployed_by": null,
    "note": "Helper constants",
    "created": "2024-01-15T08:00:00Z",
    "updated": "2024-01-15T08:00:00Z"
  }
];

export const MOCK_USER = "current_dev@shop.com";

export const INITIAL_SNIPPETS: CodeSnippet[] = [
  { id: '1', trigger: 'log', label: 'Console Log', code: "console.log();" },
  { id: '2', trigger: 'fun', label: 'Function', code: "function name(params) {\n  \n}" },
  { id: '3', trigger: 'orc', label: 'onRecordCreate Hook', code: "onRecordCreate((e) => {\n  const record = e.record;\n  \n}, 'collection');" },
  { id: '4', trigger: 'oru', label: 'onRecordUpdate Hook', code: "onRecordUpdate((e) => {\n  const record = e.record;\n  \n}, 'collection');" },
  { id: '5', trigger: 'try', label: 'Try/Catch Block', code: "try {\n  \n} catch (err) {\n  console.error(err);\n}" }
];