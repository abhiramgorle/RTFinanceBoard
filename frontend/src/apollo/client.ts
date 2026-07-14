import { ApolloClient, InMemoryCache, HttpLink, split, ApolloLink } from '@apollo/client';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { createClient } from 'graphql-ws';
import { getMainDefinition } from '@apollo/client/utilities';

const HTTP_URL = import.meta.env.VITE_GRAPHQL_HTTP_URL || 'http://localhost:4000/graphql';
const WS_URL = import.meta.env.VITE_GRAPHQL_WS_URL || 'ws://localhost:4000/graphql';

const httpLink = new HttpLink({ uri: HTTP_URL });

const wsLink = new GraphQLWsLink(
  createClient({
    url: WS_URL,
    retryAttempts: 10,
    shouldRetry: () => true,
    on: {
      connected: () => console.log('[WS] Connected to GraphQL server'),
      closed: () => console.log('[WS] Disconnected from GraphQL server'),
      error: (err) => console.warn('[WS] Error:', err),
    },
  })
);

const splitLink = split(
  ({ query }) => {
    const def = getMainDefinition(query);
    return def.kind === 'OperationDefinition' && def.operation === 'subscription';
  },
  wsLink,
  httpLink
);

// Log GraphQL errors in development
const errorLink: ApolloLink = new ApolloLink((operation, forward) => {
  return forward(operation).map((response) => {
    if (response.errors) {
      console.warn('[GraphQL errors]', response.errors);
    }
    return response;
  });
});

export const client = new ApolloClient({
  link: ApolloLink.from([errorLink, splitLink]),
  cache: new InMemoryCache({
    typePolicies: {
      Asset: {
        keyFields: ['symbol'],
      },
      Query: {
        fields: {
          assets: {
            keyArgs: ['category', 'search', 'sortBy', 'sortDir'],
            merge(existing = [], incoming: unknown[]) {
              return incoming;
            },
          },
        },
      },
    },
  }),
  defaultOptions: {
    watchQuery: { fetchPolicy: 'cache-and-network' },
    query: { fetchPolicy: 'network-only' },
  },
});
