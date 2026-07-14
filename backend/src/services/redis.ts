import Redis, { RedisOptions } from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const REDIS_URL = process.env.REDIS_URL ||
  `rediss://default:${process.env.UPSTASH_REDIS_REST_TOKEN}@${
    (process.env.UPSTASH_REDIS_REST_URL || '').replace('https://', '')
  }:6380`;

const sharedOptions: RedisOptions = {
  tls: REDIS_URL.startsWith('rediss://') ? { rejectUnauthorized: false } : undefined,
  maxRetriesPerRequest: 0,
  retryStrategy: () => null, // No auto-retry; we manage fallback manually
  connectTimeout: 5000,
  commandTimeout: 5000,
  enableOfflineQueue: false,
  lazyConnect: true, // Don't connect until we explicitly call connect()
};

export let publisher: Redis | null = null;
export let subscriber: Redis | null = null;
export let isRedisConnected = false;

export async function connectRedis(): Promise<boolean> {
  try {
    const pub = new Redis(REDIS_URL, { ...sharedOptions });
    const sub = new Redis(REDIS_URL, { ...sharedOptions });

    // Attach error listeners before connecting
    pub.on('error', (err) => {
      console.warn('[Redis Publisher] Error:', err.message);
      isRedisConnected = false;
    });
    sub.on('error', (err) => {
      console.warn('[Redis Subscriber] Error:', err.message);
    });

    // Attempt connection with a hard 6s timeout
    await Promise.race([
      pub.connect(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Connection timeout (6s)')), 6000)
      ),
    ]);
    await Promise.race([
      sub.connect(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Subscriber timeout (6s)')), 6000)
      ),
    ]);

    // Verify with PING
    const pong = await pub.ping();
    if (pong !== 'PONG') throw new Error('Unexpected PING response');

    publisher = pub;
    subscriber = sub;
    isRedisConnected = true;
    console.log('[Redis] Connected to Upstash — pub/sub active');
    return true;
  } catch (error) {
    console.warn('[Redis] Falling back to in-memory PubSub:', (error as Error).message);
    publisher = null;
    subscriber = null;
    isRedisConnected = false;
    return false;
  }
}

export async function redisPing(): Promise<boolean> {
  try {
    if (!publisher) return false;
    const res = await publisher.ping();
    return res === 'PONG';
  } catch {
    return false;
  }
}
