import 'dotenv/config';
import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import routes from './routes';
import { startPriceUpdateEngine } from './engines/priceUpdateEngine';
import { startAlertCheckEngine } from './engines/alertCheckEngine';
import { initializeSeedData } from './utils/seedData';

const app: Application = express();
const PORT = process.env.PORT || 8080;

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', routes);

app.get('/', (req: Request, res: Response) => {
  res.json({
    message: 'Asset Price Tracker API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth/*',
      assets: '/api/assets/*',
      alerts: '/api/alerts/*',
      portfolio: '/api/portfolio/*',
      watchlist: '/api/watchlist/*',
      comments: '/api/comments/*',
      notifications: '/api/notifications/*',
      market: '/api/market/*',
      health: '/api/health',
    },
  });
});

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

app.listen(PORT, async () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📊 API Documentation: http://localhost:${PORT}`);
  
  try {
    await initializeSeedData();
    console.log('✅ Seed data initialized');
    
    if (process.env.NODE_ENV !== 'test') {
      startPriceUpdateEngine();
      startAlertCheckEngine();
      console.log('⏰ Scheduled engines started');
    }
  } catch (error) {
    console.error('❌ Initialization error:', error);
  }
});

export default app;
