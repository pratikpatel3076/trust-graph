import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { dashboardRouter } from './routes/dashboard';
import { casesRouter } from './routes/cases';
import { graphRouter } from './routes/graph';
import { remediationRouter } from './routes/remediation';
import { reviewsRouter } from './routes/reviews';
import { appealsRouter } from './routes/appeals';
import { miscRouter } from './routes/misc';
import { simulationRouter } from './routes/simulation';

const app = express();
const PORT = Number(process.env.PORT ?? 4000);

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'trustgraph-backend', mode: 'demo', ts: new Date().toISOString() });
});

app.use('/api/dashboard', dashboardRouter);
app.use('/api/cases', casesRouter);
app.use('/api/graph', graphRouter);
app.use('/api/remediation', remediationRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/appeals', appealsRouter);
app.use('/api/simulation', simulationRouter);
app.use('/api', miscRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[trustgraph] Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error (demo mode)' });
});

app.listen(PORT, () => {
  console.log(`[trustgraph] Backend running in DEMO MODE on http://localhost:${PORT}`);
});
