import { LogEntry } from '../components/LogPanel';

// Mock types for PocketBase objects
type LogFunction = (message: string, level?: LogEntry['level']) => void;

interface ExecutionContext {
  log: LogFunction;
}

export const executeHookCode = (code: string, context: ExecutionContext) => {
  const { log } = context;

  log('--- Starting Dry Run (Simulation) ---', 'info');

  try {
    // 1. Define Mocks for PocketBase Globals
    const mocks = {
      // Errors
      BadRequestError: class extends Error { constructor(m: string) { super(m); this.name = 'BadRequestError'; } },
      ForbiddenError: class extends Error { constructor(m: string) { super(m); this.name = 'ForbiddenError'; } },
      NotFoundError: class extends Error { constructor(m: string) { super(m); this.name = 'NotFoundError'; } },

      // Core hooks
      onRecordCreate: (handler: Function, collection: string) => {
        log(`[Mock] Registered 'onRecordCreate' for collection: '${collection}'`, 'info');
        // Simulate execution
        log(`[Mock] Simulating event trigger...`, 'warning');
        try {
          handler({
            record: {
              get: (field: string) => {
                 log(`[Mock] Reading field '${field}'`, 'info');
                 return field === 'total' ? 40000 : 'mock string'; // Mock values
              },
              set: (field: string, val: any) => {
                 log(`[Mock] Setting field '${field}' to: ${val}`, 'success');
              }
            }
          });
        } catch (err) {
           if (err instanceof Error) {
               log(`[Runtime Error] ${err.name}: ${err.message}`, 'error');
           }
        }
      },
      routerAdd: (method: string, path: string, handler: Function) => {
        log(`[Mock] Registered Route: ${method} ${path}`, 'success');
      },
      
      // App utilities
      $app: {
        dao: () => ({
            findRecordById: (col: string, id: string) => {
                log(`[Mock] DB Query: findRecordById(${col}, ${id})`, 'info');
                return { id, get: () => 'mock data' };
            },
            saveRecord: (record: any) => {
                 log(`[Mock] DB Save: Record saved successfully`, 'success');
            }
        })
      },
      
      // Utils
      $util: {
          slugify: (str: string) => str.toLowerCase().replace(/\s+/g, '-')
      },

      // Console override
      console: {
        log: (...args: any[]) => log(`[Console] ${args.join(' ')}`, 'info'),
        error: (...args: any[]) => log(`[Console Error] ${args.join(' ')}`, 'error'),
        warn: (...args: any[]) => log(`[Console Warn] ${args.join(' ')}`, 'warning'),
      }
    };

    // 2. Wrap code in a function with mocked scope
    // We use 'new Function' to isolate variables somewhat, but we inject keys
    const mockKeys = Object.keys(mocks);
    const mockValues = Object.values(mocks);

    // Create the runner function
    const runner = new Function(...mockKeys, `
      try {
        ${code}
      } catch (err) {
        throw err;
      }
    `);

    // 3. Execute
    runner(...mockValues);
    
    log('--- Dry Run Completed Successfully ---', 'success');

  } catch (error) {
    if (error instanceof Error) {
        log(`[Syntax/Runtime Error] ${error.message}`, 'error');
    } else {
        log(`[Unknown Error] ${String(error)}`, 'error');
    }
  }
};
