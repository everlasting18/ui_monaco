import { HookFile } from '../types';
import { INITIAL_HOOKS, MOCK_USER } from '../constants';

// --- Mock Database ---
let dbHooks: HookFile[] = [...INITIAL_HOOKS];
let dbVersions: Record<string, any[]> = {}; // hookId -> Array of versions

// Simulate Network Latency (300ms - 800ms)
const delay = (ms?: number) => new Promise(resolve => setTimeout(resolve, ms || 300 + Math.random() * 500));

// --- API Service ---
export const mockApi = {
  
  // GET /api/hooks
  async getHooks(): Promise<HookFile[]> {
    await delay();
    return Promise.resolve([...dbHooks]); // Return distinct copy
  },

  // GET /api/hooks/:id
  async getHookById(id: string): Promise<HookFile> {
    await delay();
    const hook = dbHooks.find(h => h.id === id);
    if (!hook) throw new Error("404: Hook not found");
    return { ...hook };
  },

  // POST /api/hooks
  async createHook(filename: string, content: string = ''): Promise<HookFile> {
    await delay();
    
    // Validation: Check duplicate filename
    if (dbHooks.some(h => h.filename === filename)) {
        throw new Error("409: Filename already exists in this project.");
    }

    const newHook: HookFile = {
      id: `hk_${Math.random().toString(36).substr(2, 9)}`,
      project_id: 'proj_default',
      filename,
      content,
      version: 1,
      is_deployed: false,
      deployed_by: null,
      note: 'Initial draft',
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    };

    dbHooks.push(newHook);
    return newHook;
  },

  // PATCH /api/hooks/:id
  async updateHook(id: string, updates: Partial<HookFile>): Promise<HookFile> {
    await delay(200); // Faster than fully fetch
    
    const index = dbHooks.findIndex(h => h.id === id);
    if (index === -1) throw new Error("404: Hook not found");

    // Logic: If content changes, it becomes 'not deployed' (unless strictly deployed via deploy endpoint)
    const current = dbHooks[index];
    const isContentChanged = updates.content && updates.content !== current.content;

    const updatedHook = {
        ...current,
        ...updates,
        updated: new Date().toISOString(),
        is_deployed: isContentChanged ? false : current.is_deployed
    };

    dbHooks[index] = updatedHook;
    return updatedHook;
  },

  // POST /api/hooks/:id/deploy
  async deployHook(id: string, note: string): Promise<HookFile> {
    await delay(800); // Deploy takes longer
    
    const index = dbHooks.findIndex(h => h.id === id);
    if (index === -1) throw new Error("404: Hook not found");
    
    const hook = dbHooks[index];

    // 1. Create Snapshot (History)
    if (!dbVersions[id]) dbVersions[id] = [];
    dbVersions[id].unshift({
        version: hook.version,
        content: hook.content, // Save the state BEFORE incrementing, or current state? Usually current state becomes vX
        deployed_at: new Date().toISOString(),
        deployed_by: MOCK_USER,
        note: note || 'Manual deploy'
    });

    // 2. Update Hook
    const deployedHook = {
        ...hook,
        version: hook.version + 1,
        is_deployed: true,
        deployed_by: MOCK_USER,
        note: note,
        updated: new Date().toISOString(),
        last_deployed_at: new Date().toISOString()
    };

    dbHooks[index] = deployedHook;
    return deployedHook;
  },

  // DELETE /api/hooks/:id
  async deleteHook(id: string): Promise<void> {
    await delay();
    const initialLen = dbHooks.length;
    dbHooks = dbHooks.filter(h => h.id !== id);
    if (dbHooks.length === initialLen) throw new Error("404: Hook not found");
    delete dbVersions[id];
  },

  // GET /api/hooks/:id/versions
  async getHistory(id: string): Promise<any[]> {
     await delay();
     return dbVersions[id] || [];
  }
};
