/// <reference types="vite/client" />
import { HookFile } from '../types';

// Constants
const API_URL = import.meta.env.VITE_API_URL || '';
const API_KEY = import.meta.env.VITE_API_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2xsZWN0aW9uSWQiOiJfcGJfdXNlcnNfYXV0aF8iLCJleHAiOjE3NjgzOTAwNjUsImlkIjoibmtobDRyM2Fnc3ZiMGV2IiwicmVmcmVzaGFibGUiOnRydWUsInR5cGUiOiJhdXRoIn0.t5dhwV28Pt5T6L2zUkyfxWuA7bdFGwvOFL-Eye8EUPg';
const PROJECT_ID = 'du80jt6d9440wfk';

// Helper for Fetch
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_URL}/api${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${API_KEY}`,
    ...options.headers,
  };

  const response = await fetch(url, { ...options, headers });
  const data = await response.json();

  if (!response.ok || data.status === 'failed' || data.error) {
    throw new Error(data.error_message || data.error || `API Error: ${response.statusText}`);
  }

  return data;
}

// --- Real API Implementation ---

export const apiService = {
  
  // 1. Get Hooks
  async getHooks(): Promise<HookFile[]> {
    const data = await request<{ success: boolean; hooks: any[] }>(`/hooks?project_id=${PROJECT_ID}`);
    
    return data.hooks.map(h => ({
      id: h.id || h.filename,
      project_id: PROJECT_ID,
      filename: h.filename,
      content: h.content,
      active: h.active,
      created: h.created,
      updated: h.updated
    }));
  },

  // 2. Create Hook
  async createHook(filename: string, content: string): Promise<HookFile> {
    await request('/hooks/bulk-write', {
      method: 'POST',
      body: JSON.stringify({
        project_id: PROJECT_ID,
        hooks: [{ filename, content, active: false }]
      })
    });

    return {
      id: filename,
      project_id: PROJECT_ID,
      filename,
      content,
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    };
  },

  // 3. Update Hook
  async updateHook(originalHook: HookFile, updates: Partial<HookFile>): Promise<HookFile> {
    const filename = originalHook.filename; 
    let newActiveState = originalHook.active; // Default to existing state

    if (updates.filename && updates.filename !== filename) {
        // Use existing active state. If it's a draft, we only rename in DB (backend handles this if active=false)
        const isActive = originalHook.active !== false; // Default to true if undefined
        await request('/hooks/rename', {
            method: 'POST',
            body: JSON.stringify({
                project_id: PROJECT_ID,
                old_filename: filename,
                new_filename: updates.filename,
                active: isActive
            })
        });
        newActiveState = isActive; 
    } else if (updates.content !== undefined) {
        newActiveState = false; // Save -> Draft
        await request('/hooks/bulk-write', {
            method: 'POST',
            body: JSON.stringify({
                project_id: PROJECT_ID,
                hooks: [{ 
                    filename: updates.filename || filename, 
                    content: updates.content,
                    active: newActiveState 
                }]
            })
        });
    }

    return {
        ...originalHook, // Keep original ID and other fields
        filename: updates.filename || filename,
        content: updates.content || originalHook.content,
        active: newActiveState, 
        updated: new Date().toISOString(),
        ...updates // Overwrite any other updates
    };
  },

  // 4. Deploy Hook
  async deployHook(hook: HookFile): Promise<HookFile> {
    await request('/hooks/bulk-write', {
        method: 'POST',
        body: JSON.stringify({
            project_id: PROJECT_ID,
            hooks: [{ 
                filename: hook.filename, 
                content: hook.content, 
                active: true 
            }]
        })
    });

    return { ...hook, active: true };
  },

  // 5. Delete Hook
  // 5. Delete Hook
  async deleteHook(hook: HookFile): Promise<void> {
    const isActive = hook.active !== false;
    await request('/hooks/delete', {
        method: 'POST',
        body: JSON.stringify({
            project_id: PROJECT_ID,
            hook_filename: hook.filename,
            active: isActive 
        })
    });
  }
};
