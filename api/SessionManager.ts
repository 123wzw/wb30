import type { SessionContext } from './types';
import { v4 as uuidv4 } from 'uuid';

const SESSION_TIMEOUT = 30 * 60 * 1000;

export class SessionManager {
  private static instance: SessionManager;
  private contexts: Map<string, SessionContext> = new Map();

  private constructor() {
    this.startCleanupJob();
  }

  public static getInstance(): SessionManager {
    if (!SessionManager.instance) {
      SessionManager.instance = new SessionManager();
    }
    return SessionManager.instance;
  }

  public createContext(sessionId?: string): SessionContext {
    const id = sessionId || uuidv4();
    const now = Date.now();
    
    const existing = this.contexts.get(id);
    if (existing) {
      existing.lastAccessed = now;
      return existing;
    }

    const context: SessionContext = {
      sessionId: id,
      createdAt: now,
      lastAccessed: now,
      isComputing: false,
      currentRequestId: null,
      abortController: null,
    };

    this.contexts.set(id, context);
    console.log(`[SessionManager] Created context for session: ${id}, active sessions: ${this.contexts.size}`);
    return context;
  }

  public getContext(sessionId: string): SessionContext | undefined {
    const context = this.contexts.get(sessionId);
    if (context) {
      context.lastAccessed = Date.now();
    }
    return context;
  }

  public setComputing(sessionId: string, requestId: string, abortController: AbortController): boolean {
    const context = this.getContext(sessionId);
    if (!context) return false;
    
    if (context.isComputing && context.abortController) {
      console.log(`[SessionManager] Session ${sessionId}: Aborting previous request ${context.currentRequestId}`);
      context.abortController.abort('New request received');
    }

    context.isComputing = true;
    context.currentRequestId = requestId;
    context.abortController = abortController;
    return true;
  }

  public clearComputing(sessionId: string): void {
    const context = this.getContext(sessionId);
    if (context) {
      context.isComputing = false;
      context.currentRequestId = null;
      context.abortController = null;
    }
  }

  public isAborted(sessionId: string): boolean {
    const context = this.getContext(sessionId);
    return context?.abortController?.signal.aborted ?? false;
  }

  public destroyContext(sessionId: string): void {
    const context = this.contexts.get(sessionId);
    if (context?.abortController) {
      context.abortController.abort('Session destroyed');
    }
    this.contexts.delete(sessionId);
    console.log(`[SessionManager] Destroyed context for session: ${sessionId}, active sessions: ${this.contexts.size}`);
  }

  private startCleanupJob(): void {
    setInterval(() => {
      const now = Date.now();
      let cleaned = 0;
      
      for (const [sessionId, context] of this.contexts.entries()) {
        if (now - context.lastAccessed > SESSION_TIMEOUT) {
          if (context.abortController) {
            context.abortController.abort('Session timeout');
          }
          this.contexts.delete(sessionId);
          cleaned++;
        }
      }
      
      if (cleaned > 0) {
        console.log(`[SessionManager] Cleaned up ${cleaned} expired sessions, active sessions: ${this.contexts.size}`);
      }
    }, 60 * 1000);
  }

  public getActiveSessionCount(): number {
    return this.contexts.size;
  }
}

export const sessionManager = SessionManager.getInstance();
