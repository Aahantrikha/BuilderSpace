import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { createServer } from 'http';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

// Import database connection
import { connectDB } from './db/connection.js';

// Import routes
import authRoutes from './routes/auth.js';
import startupRoutes from './routes/startups.js';
import hackathonRoutes from './routes/hackathons.js';
import applicationRoutes from './routes/applications.js';
import screeningChatRoutes from './routes/screeningChats.js';
import builderSpaceRoutes from './routes/builderSpaces.js';
import teamRoutes from './routes/teams.js';
import statsRoutes from './routes/stats.js';
import uploadRoutes from './routes/upload.js';

// Import services
import { messageBroadcastService } from './services/MessageBroadcastService.js';

// Load environment variables
dotenv.config({ path: '.env' });
if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET must be at least 32 characters in production');
}

// Connect to MongoDB (continue even if it fails for local development)
try {
  await connectDB();
  console.log('✅ MongoDB connected - all features available');
} catch (error) {
  if (process.env.NODE_ENV === 'production') throw error;
  console.warn('MongoDB unavailable in local development:', error instanceof Error ? error.message : 'Unknown error');
}

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Rate limiting (relaxed for development)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs (increased for dev)
  message: 'Too many requests from this IP, please try again later.',
});
app.use(limiter);

// Auth rate limiting (relaxed for development)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 auth requests per windowMs (increased for dev)
  message: 'Too many authentication attempts, please try again later.',
});

// CORS configuration
if (process.env.NODE_ENV !== 'production') app.use(cors());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Health check endpoint
app.get('/health', async (_req, res) => {
  try {
    if (!mongoose.connection.db) throw new Error('Database disconnected');
    await mongoose.connection.db.admin().ping();
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});

// Test connection page
if (process.env.NODE_ENV !== 'production') app.get('/test-connection.html', (req, res) => {
  res.send(`<!DOCTYPE html>
<html>
<head>
    <title>Backend Connection Test</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 600px;
            margin: 50px auto;
            padding: 20px;
            background: #000;
            color: #fff;
        }
        .status {
            padding: 20px;
            margin: 10px 0;
            border-radius: 8px;
            font-weight: bold;
        }
        .success { background: #10b981; }
        .error { background: #ef4444; }
        .info { background: #3b82f6; }
        button {
            padding: 10px 20px;
            font-size: 16px;
            cursor: pointer;
            background: #fff;
            color: #000;
            border: none;
            border-radius: 8px;
            margin: 5px;
        }
    </style>
</head>
<body>
    <h1>Backend Connection Test</h1>
    <p>Current URL: <span id="currentUrl"></span></p>
    <p>Backend URL: <span id="backendUrl"></span></p>
    
    <button onclick="testConnection()">Test Connection</button>
    <button onclick="testSignup()">Test Signup</button>
    
    <div id="results"></div>

    <script>
        const currentHost = window.location.hostname;
        const backendUrl = currentHost !== 'localhost' && currentHost !== '127.0.0.1' 
            ? \`http://\${currentHost}:3001/api\`
            : 'http://localhost:3001/api';
        
        document.getElementById('currentUrl').textContent = window.location.href;
        document.getElementById('backendUrl').textContent = backendUrl;

        async function testConnection() {
            const results = document.getElementById('results');
            results.innerHTML = '<div class="status info">Testing connection...</div>';
            
            try {
                const response = await fetch(\`\${backendUrl.replace('/api', '')}/health\`);
                const data = await response.json();
                results.innerHTML = \`<div class="status success">✅ Backend is reachable!<br>Status: \${data.status}</div>\`;
            } catch (error) {
                results.innerHTML = \`<div class="status error">❌ Cannot reach backend<br>Error: \${error.message}</div>\`;
            }
        }

        async function testSignup() {
            const results = document.getElementById('results');
            results.innerHTML = '<div class="status info">Testing signup endpoint...</div>';
            
            try {
                const response = await fetch(\`\${backendUrl}/auth/signup\`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: 'test@test.com',
                        password: 'test123',
                        name: 'Test User'
                    })
                });
                
                if (response.ok) {
                    results.innerHTML = '<div class="status success">✅ Signup endpoint is working!</div>';
                } else {
                    const error = await response.json();
                    results.innerHTML = \`<div class="status info">ℹ️ Signup endpoint responded<br>Status: \${response.status}<br>Message: \${error.error || 'Unknown'}</div>\`;
                }
            } catch (error) {
                results.innerHTML = \`<div class="status error">❌ Cannot reach signup endpoint<br>Error: \${error.message}</div>\`;
            }
        }
    </script>
</body>
</html>`);
});

// API routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/startups', startupRoutes);
app.use('/api/hackathons', hackathonRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/screening-chats', screeningChatRoutes);
app.use('/api/builder-spaces', builderSpaceRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/upload', uploadRoutes);

// API 404 handler
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

if (process.env.NODE_ENV === 'production') {
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  app.use('*', (_req, res) => res.status(404).json({ error: 'Route not found' }));
}

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Global error handler:', err);
  
  // Don't leak error details in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  res.status(err.status || 500).json({
    error: isDevelopment ? err.message : 'Internal server error',
    ...(isDevelopment && { stack: err.stack }),
  });
});

// Create HTTP server
const httpServer = createServer(app);

// Initialize WebSocket through MessageBroadcastService
messageBroadcastService.initialize(httpServer);

// Start server
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Kaivan API server running on port ${PORT}`);
  console.log(`📱 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🌐 Network access: http://0.0.0.0:${PORT} (accessible from all network interfaces)`);
  console.log(`🔓 CORS: ${process.env.NODE_ENV === 'production' ? 'same origin' : 'development origins'}`);
  console.log(`🔌 WebSocket server ready`);
});

export default app;
