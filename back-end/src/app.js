import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import statisticsRoutes from './routes/statisticsRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import budgetRoutes from './routes/budgetRoutes.js';
import goalRoutes from './routes/goalRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import userRoutes from './routes/userRoutes.js';
import bankRoutes from './routes/bankRoutes.js';
import bankWebhookRoutes from './routes/bankWebhookRoutes.js';
import swaggerUi from 'swagger-ui-express';
import openapi from './docs/openapi.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();

const allowedOrigin = origin => !origin || (process.env.FRONTEND_ORIGINS || 'http://localhost:5173,http://localhost:5174,http://localhost:3000,http://127.0.0.1:5173').split(',').map(value => value.trim()).includes(origin);
app.use(cors({ origin: (origin, callback) => callback(null, allowedOrigin(origin) ? origin || false : false), credentials: true }));
app.use((req, res, next) => {
  if (req.path.startsWith('/api/auth') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !allowedOrigin(req.headers.origin)) return res.status(403).json({ success: false, message: 'Nguồn yêu cầu không được phép.' });
  next();
});
app.use('/api/bank-webhooks/sepay/test', bankWebhookRoutes);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api-docs/openapi.json', (req, res) => res.json(openapi));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'Ví Của Tôi – REST API', swaggerOptions: { persistAuthorization: false, validatorUrl: null } }));
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Personal Finance Management API is running',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/statistics', statisticsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/bank-connections', bankRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
