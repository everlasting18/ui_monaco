import { HookFile } from '../types'; 

export interface BulkWriteHooksRequest {
  project_id: string;
  hooks: Array<{
    filename: string;
    content: string;
    active?: boolean;
  }>;
}

export interface DeleteHookRequest {
  project_id: string;
  hook_filename: string;
  active?: boolean;
}

export interface RenameHookRequest {
  project_id: string;
  old_filename: string;
  new_filename: string;
  active?: boolean;
}

export interface BulkWriteHooksResponse {
  status: 'success' | 'failed';
  operation: 'bulk-write-hooks';
  error_message?: string;
  details?: {
    results?: Array<{
      filename: string;
      status: 'success' | 'failed';
      bytes_written?: number;
      error_message?: string;
    }>;
    total: number;
    succeeded: number;
    failed: number;
    pocketbase_restarted?: boolean;
  };
  execution_time?: number;
}

export interface GetHooksResponse {
  success: boolean;
  total: number;
  hooks: Array<{
    id: string;
    filename: string;
    content: string;
    active: boolean;
    created: string;
    updated: string;
  }>;
}

// Internal representation matching new schema
interface MockHookRecord {
  id: string;
  project_id: string;
  filename: string;
  content: string;
  created: string;
  updated: string;
}

let dbHooks: MockHookRecord[] = [
    {
        id: 'hook_seed_1',
        project_id: 'k5ud5kz3hb62n2p',
        filename: 'config.json',
        content: JSON.stringify({ env: 'DEV' }, null, 2),
        created: new Date().toISOString(),
        updated: new Date().toISOString()
    }
];

const delay = (ms?: number) => new Promise(resolve => setTimeout(resolve, ms || 300 + Math.random() * 500));

export const mockApi = {
  
  async bulkWriteHooks(request: BulkWriteHooksRequest): Promise<BulkWriteHooksResponse> {
    await delay(500);
    const results: any[] = [];
    let succeeded = 0;
    
    for (const hook of request.hooks) {
        const existingIndex = dbHooks.findIndex(h => h.project_id === request.project_id && h.filename === hook.filename);
        if (existingIndex >= 0) {
            dbHooks[existingIndex] = { ...dbHooks[existingIndex], content: hook.content, updated: new Date().toISOString() };
        } else {
            dbHooks.push({
                id: `hk_${Math.random().toString(36).substr(2, 9)}`,
                project_id: request.project_id,
                filename: hook.filename,
                content: hook.content,
                created: new Date().toISOString(),
                updated: new Date().toISOString()
            });
        }
        results.push({ filename: hook.filename, status: 'success', bytes_written: hook.content.length });
        succeeded++;
    }

    return {
        status: 'success',
        operation: 'bulk-write-hooks',
        details: { results, total: request.hooks.length, succeeded, failed: 0, pocketbase_restarted: true },
        execution_time: 0.5
    };
  },

  async getProjectHooks(projectId: string): Promise<GetHooksResponse> {
      await delay();
      const hooks = dbHooks.filter(h => h.project_id === projectId);
      return {
          success: true,
          total: hooks.length,
          hooks: hooks.map(h => ({ ...h, active: true }))
      };
  },

  // Simplified Legacy Adapters for UI
  async getHooks(): Promise<HookFile[]> {
    const res = await this.getProjectHooks('k5ud5kz3hb62n2p');
    return res.hooks.map(h => ({
        id: h.id,
        project_id: 'k5ud5kz3hb62n2p',
        filename: h.filename,
        content: h.content,
        created: h.created,
        updated: h.updated
    }));
  },

  async updateHook(id: string, updates: Partial<HookFile>): Promise<HookFile> {
    const hook = dbHooks.find(h => h.id === id);
    if (!hook) throw new Error("Not found");
    const updated = { ...hook, ...updates, updated: new Date().toISOString() };
    dbHooks = dbHooks.map(h => h.id === id ? updated : h);
    return updated;
  },

  async createHook(filename: string, content: string): Promise<HookFile> {
      const newHook = {
          id: `hk_${Math.random().toString(36).substr(2, 9)}`,
          project_id: 'k5ud5kz3hb62n2p',
          filename,
          content,
          created: new Date().toISOString(),
          updated: new Date().toISOString()
      };
      dbHooks.push(newHook);
      return newHook;
  },

  async deployHook(id: string): Promise<HookFile> {
      return this.updateHook(id, {});
  },

  async deleteHook(id: string): Promise<void> {
      dbHooks = dbHooks.filter(h => h.id !== id);
  }
};
