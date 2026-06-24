import authclient from '@mspkapps/auth-client';

// Initialize once at backend startup - singleton
authclient.init({
  apiKey: process.env.MSPK_AUTH_API_KEY,
  apiSecret: process.env.MSPK_AUTH_API_SECRET,
  // No storage on backend (no localStorage)
});

export default authclient;
