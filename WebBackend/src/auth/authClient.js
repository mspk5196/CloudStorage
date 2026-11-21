import authclient from '@mspkapps/auth-client';

// Initialize once at backend startup - singleton
authclient.init({
  apiKey: process.env.MSPK_AUTH_API_KEY,
  apiSecret: process.env.MSPK_AUTH_API_SECRET,
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  ...(process.env.MSPK_AUTH_BASE_URL ? { baseUrl: process.env.MSPK_AUTH_BASE_URL } : {}),
  // No storage on backend (no localStorage)
});

export default authclient;
