import 'dotenv/config';
import express, { ErrorRequestHandler } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { resolve } from 'node:path';
import { testConnection } from './config/database';
import authRoutes from './routes/authRoutes';
import moradorRoutes from './routes/moradorRoutes';
import apartamentoRoutes from './routes/apartamentoRoutes';
import blocoRoutes from './routes/blocoRoutes';
import usuarioRoutes from './routes/usuarioRoutes';
import portalRoutes from './routes/portalRoutes';
import encomendaRoutes from './routes/encomendaRoutes';
import dashboardRoutes from './routes/dashboardRoutes';

const app = express();
const port = Number(process.env.PORT || 3001);
const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (proxyHops > 0) app.set('trust proxy', proxyHops);

app.use(helmet({
  contentSecurityPolicy: {
    directives: { 'img-src': ["'self'", 'data:', 'blob:'],
    'style-src': ["'self'", "'unsafe-inline'"] },
  },
}));
if (process.env.CORS_ORIGIN) app.use(cors({ origin: process.env.CORS_ORIGIN }));

app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api/moradores', moradorRoutes);
app.use(express.json({ limit: '32kb' }));
app.use('/api/auth', authRoutes);
app.use('/api/apartamentos', apartamentoRoutes);
app.use('/api/blocos', blocoRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/portal', portalRoutes);
app.use('/api/encomendas', encomendaRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/api/health', async (_req, res) => {
  try {
    await testConnection();
    res.json({ status: 'OK' });
  } catch {
    res.status(503).json({ status: 'indisponivel' });
  }
});
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

if (process.env.FRONTEND_DIST) {
  const frontend = resolve(process.env.FRONTEND_DIST);
  app.use(express.static(frontend));
  app.get('/{*path}', (req, res, next) => {
    if (!req.accepts('html')) return next();
    res.sendFile(resolve(frontend, 'index.html'));
  });
}

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'JSON inválido' });
    return;
  }
  if (error.type === 'entity.too.large') {
    res.status(413).json({ error: 'Corpo da requisição excede o limite' });
    return;
  }
  console.error('Falha na requisição:', error.code || error.name);
  res.status(500).json({ error: 'Erro interno' });
};
app.use(handleError);

async function startServer() {
  if (Buffer.byteLength(process.env.JWT_SECRET || '') < 32) {
    throw new Error('Configure JWT_SECRET com pelo menos 32 bytes aleatórios.');
  }
  await testConnection();
  app.listen(port, () => console.log(`API disponível na porta ${port}`));
}

startServer().catch(error => {
  console.error('Falha na inicialização:', error.code || error.message);
  process.exit(1);
});
