import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { initDatabase } from './database/connection.js';
import authRoutes from './routes/authRoutes.js';
import reservationRoutes from './routes/reservationRoutes.js';
import newsRoutes from './routes/newsRoutes.js';
dotenv.config();
const app = express();
const PORT = process.env.PORT || 3001;
app.use(cors({
    origin: "maroon-wombat-533950.hostingersite.com", // domínio do seu front
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
}));
app.listen(3000, () => console.log("API rodando"));
// CORS configuration
// const allowedOrigins = process.env.NODE_ENV === 'production'
//   ? [process.env.FRONTEND_URL, 'https://maroon-wombat-533950.hostingersite.com']
//   : ['http://localhost:3000', 'http://localhost:5173'];
// app.use(cors({
//   origin: (origin, callback) => {
//     // Permite requests sem origin (Postman, curl) ou que estejam na lista
//     if (!origin || allowedOrigins.includes(origin)) {
//       callback(null, true);
//     } else {
//       callback(new Error('Not allowed by CORS'));
//     }
//   },
//   credentials: true,
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
//   allowedHeaders: ['Content-Type', 'Authorization']
// }));
// app.use(cors({ origin: true, credentials: true }));
// Preflight para todos os endpoints
app.options('*', cors());
// Security middleware
app.use(helmet());
// Logging middleware
app.use(morgan('combined'));
// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
// Static files
app.use('/uploads', express.static('uploads'));
// Routes
app.use('/api/auth', authRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/news', newsRoutes);
// Health check
app.get('/health', (_, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});
// 404 handler
app.use('*', (_, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});
// Error handler
app.use((error, _, res, __) => {
    console.error('Unhandled error:', error);
    res.status(error.status || 500).json({
        success: false,
        message: error.message || 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
});
// Start server
const startServer = async () => {
    try {
        await initDatabase();
        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📱 Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log(`🔗 Health check: http://localhost:${PORT}/health`);
        });
    }
    catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};
startServer();
