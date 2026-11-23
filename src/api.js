// src/api.js

// Fragments microservice API to use, defaults to localhost:8080 if not set in env
    const apiUrl = process.env.API_URL || 'http://localhost:8080';
    //const apiUrl = 'http://localhost:8080';

/**
 * Get the user's fragments. Pass { expand: true } to get full metadata
 * objects instead of just ids.
 */
export async function getUserFragments(user, { expand = false } = {}) {
  console.log('apiUrl:', apiUrl);
  console.log('Requesting user fragments data...');
  const fragmentsUrl = new URL('/v1/fragments', apiUrl);
  if (expand) {
    fragmentsUrl.searchParams.set('expand', '1');
  }
  
  const res = await fetch(fragmentsUrl, {
      // Generate headers with the proper Authorization bearer token to pass.
      // We are using the `authorizationHeaders()` helper method we defined
      // earlier, to automatically attach the user's ID token.
    headers: user.authorizationHeaders(),
  });
  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function createUserFragment(user, type, content) {
  const fragmentsUrl = new URL('/v1/fragments', apiUrl);
  const res = await fetch(fragmentsUrl, {
    method: 'POST',
    headers: user.authorizationHeaders(type),
    body: content,
  });

  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function getFragmentAs(user, id, accept = 'text/html') {
  const fragmentsUrl = new URL(`/v1/fragments/${encodeURIComponent(id)}`, apiUrl);
  const res = await fetch(fragmentsUrl, {
    headers: { ...user.authorizationHeaders(), Accept: accept },
  });
  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText}`);
  }
  return res.text();
}