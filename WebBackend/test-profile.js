
async function run() {
  // Step 1: Login to get fresh token
  const loginRes = await fetch('http://localhost:3001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'ks4606132@gmail.com', password: '123456789' })
  });
  const loginData = await loginRes.json();
  const token = loginData?.data?.access_token;
  
  if (!token) {
    console.error('Login failed:', loginData);
    return;
  }
  console.log('Login OK. Token starts with:', token.substring(0, 30) + '...');

  // Step 2: GET profile
  console.log('\n--- GET /api/auth/profile ---');
  const gr = await fetch('http://localhost:3001/api/auth/profile', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log('Status:', gr.status);
  console.log(JSON.stringify(await gr.json(), null, 2));

  // Step 3: PATCH profile
  console.log('\n--- PATCH /api/auth/profile ---');
  const pr = await fetch('http://localhost:3001/api/auth/profile', {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ name: 'mspk' })
  });
  console.log('Status:', pr.status);
  console.log(JSON.stringify(await pr.json(), null, 2));
}

run();
