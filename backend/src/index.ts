import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { json } from 'body-parser';
import { createServer } from 'http';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { WebSocketServer } from 'ws';
import { useServer } from 'graphql-ws/lib/use/ws';
import { typeDefs } from './schema/typeDefs';
import { resolvers } from './schema/resolvers';
import { connectRedis } from './services/redis';
import { startSimulator } from './services/simulator';

const PORT = parseInt(process.env.PORT || '4000', 10);
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:5173')
  .split(',')
  .map(s => s.trim());

async function bootstrap() {
  // Connect to Redis (graceful fallback on failure)
  await connectRedis();

  const app = express();
  const httpServer = createServer(app);

  const schema = makeExecutableSchema({ typeDefs, resolvers });

  // WebSocket server for GraphQL subscriptions
  const wsServer = new WebSocketServer({ server: httpServer, path: '/graphql' });

  const serverCleanup = useServer(
    {
      schema,
      onConnect: async (ctx) => {
        console.log(`[WS] Client connected from ${(ctx.extra as { socket: { remoteAddress?: string } }).socket.remoteAddress}`);
      },
      onDisconnect: () => {
        console.log('[WS] Client disconnected');
      },
    },
    wsServer
  );

  // Apollo Server
  const apolloServer = new ApolloServer({
    schema,
    introspection: true,
    plugins: [
      ApolloServerPluginDrainHttpServer({ httpServer }),
      {
        async serverWillStart() {
          return {
            async drainServer() {
              await serverCleanup.dispose();
            },
          };
        },
      },
    ],
  });

  await apolloServer.start();

  // CORS middleware
  app.use(cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        cb(null, true);
      } else {
        cb(new Error(`CORS blocked: ${origin}`));
      }
    },
    credentials: true,
  }));

  app.use('/graphql', json(), expressMiddleware(apolloServer, {
    context: async ({ req }) => ({ req }),
  }));

  // Health check
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      uptime: process.uptime(),
      assets: 'runtime loaded',
      timestamp: new Date().toISOString(),
    });
  });

  // Start HTTP server
  httpServer.listen(PORT, () => {
    console.log(`\n🚀 HTTP server: http://localhost:${PORT}/graphql`);
    console.log(`🔌 WebSocket:   ws://localhost:${PORT}/graphql`);
    console.log(`❤️  Health:     http://localhost:${PORT}/health\n`);

    // Start data simulation after server is ready
    startSimulator();
  });
}

bootstrap().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
