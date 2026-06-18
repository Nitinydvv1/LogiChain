import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

const redisClient = createClient({
  url: REDIS_URL,
  socket: {
    reconnectStrategy: (retries) => {
      // Exponential backoff reconnect strategy (100ms, 200ms... up to 3000ms max)
      const delay = Math.min(retries * 100, 3000);
      console.warn(`Redis connection retry attempt #${retries}. Delaying reconnection by ${delay}ms.`);
      return delay;
    }
  }
});

redisClient.on('connect', () => {
  console.log('Redis client connecting...');
});

redisClient.on('ready', () => {
  console.log('Redis client ready to use.');
});

redisClient.on('error', (err) => {
  console.error(`Redis client error: ${err}`);
});

redisClient.on('end', () => {
  console.warn('Redis client connection closed.');
});

export const connectRedis = async () => {
  try {
    await redisClient.connect();
  } catch (error) {
    console.error(`Failed to connect to Redis: ${error.message}`);
    // In production, you might want to continue or exit depending on how critical caching is.
    // For this logistics system, coordinate caching is crucial, so we will fail fast.
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  if (redisClient.isOpen) {
    await redisClient.quit();
    console.log('Redis client connection quit due to app termination.');
  }
});

export default redisClient;
