import express, { Request, Response } from 'express';
import cors from 'cors';
import session from 'express-session';
import { v4 as uuidv4 } from 'uuid';
import { sessionManager } from './SessionManager';
import { simulateCircuitSession } from './QuantumService';
import type { SimulationRequest, SimulationResponse } from './types';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174'],
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));

app.use(
  session({
    secret: 'quantum-lab-secret-key-change-in-production',
    resave: false,
    saveUninitialized: true,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 30 * 60 * 1000,
      sameSite: 'lax',
    },
    genid: () => uuidv4(),
  })
);

app.use((req, _res, next) => {
  if (!req.session.contextId) {
    req.session.contextId = uuidv4();
    sessionManager.createContext(req.session.contextId);
  } else {
    sessionManager.createContext(req.session.contextId);
  }
  next();
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    activeSessions: sessionManager.getActiveSessionCount(),
    timestamp: Date.now(),
  });
});

app.get('/api/session', (req: Request, res: Response) => {
  const contextId = req.session.contextId!;
  const context = sessionManager.getContext(contextId);
  
  res.json({
    sessionId: contextId,
    createdAt: context?.createdAt,
    lastAccessed: context?.lastAccessed,
    isComputing: context?.isComputing,
  });
});

app.post('/api/simulate', async (req: Request, res: Response) => {
  const contextId = req.session.contextId!;
  const body = req.body as Partial<SimulationRequest>;

  if (!body.circuit || !body.requestId) {
    return res.status(400).json({
      success: false,
      requestId: body.requestId || 'unknown',
      error: 'Missing required fields: circuit and requestId',
    } as SimulationResponse);
  }

  if (body.circuit.numQubits > 10) {
    return res.status(400).json({
      success: false,
      requestId: body.requestId,
      error: 'Maximum 10 qubits supported',
    } as SimulationResponse);
  }

  const abortController = new AbortController();
  if (!sessionManager.setComputing(contextId, body.requestId, abortController)) {
    return res.status(500).json({
      success: false,
      requestId: body.requestId,
      error: 'Failed to initialize session context',
    } as SimulationResponse);
  }

  try {
    const result = await simulateCircuitSession(body.circuit, contextId, body.noiseConfig);

    if (sessionManager.isAborted(contextId)) {
      return res.status(409).json({
        success: false,
        requestId: body.requestId,
        error: 'Request aborted by newer request',
      } as SimulationResponse);
    }

    const response: SimulationResponse = {
      success: true,
      requestId: body.requestId,
      data: result,
    };

    res.json(response);
  } catch (error) {
    if (error instanceof Error && error.message === 'Computation aborted') {
      return res.status(409).json({
        success: false,
        requestId: body.requestId,
        error: 'Request aborted by newer request',
      } as SimulationResponse);
    }

    console.error('[API] Simulation error:', error);
    res.status(500).json({
      success: false,
      requestId: body.requestId,
      error: error instanceof Error ? error.message : 'Unknown error',
    } as SimulationResponse);
  } finally {
    sessionManager.clearComputing(contextId);
  }
});

app.delete('/api/session', (req: Request, res: Response) => {
  const contextId = req.session.contextId;
  if (contextId) {
    sessionManager.destroyContext(contextId);
  }
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║   Quantum Lab API Server                                    ║
║   Running on: http://localhost:${PORT}                          ║
║   Session isolation: ENABLED                                ║
║   Request cancellation: ENABLED                             ║
╚══════════════════════════════════════════════════════════════╝
  `);
});

export default app;
