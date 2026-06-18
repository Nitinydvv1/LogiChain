import http from 'http';
import app from './app.js';
import { connectDB } from './config/db.js';
import { connectRedis } from './config/redis.js';
import { initSocket } from './services/socket.js';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 5001;

// Create HTTP Server
const server = http.createServer(app);

// Initialize Socket.io
initSocket(server);

// Start the server
const startServer = async () => {
  console.log('Starting LogiChain Backend Server...');
  
  // Connect to database
  await connectDB();
  
  // Connect to Redis
  await connectRedis();

  server.listen(PORT, () => {
    console.log(`=============================================`);
    console.log(`  LogiChain Server running on port ${PORT}  `);
    console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`=============================================`);
  });
};

// Handle server errors
server.on('error', (err) => {
  console.error('Server error:', err);
});

// Graceful server shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

startServer();
