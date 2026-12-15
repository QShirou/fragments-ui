// src/api.js

// Fragments microservice API to use, defaults to localhost:8080 if not set in env
  const apiUrl = process.env.API_URL || 'http://localhost:8080';
  //const apiUrl = 'http://localhost:8080';

// Turn an error response into an Error carrying the server's message
async function errorFrom(res) {
  let message = `${res.status} ${res.statusText}`;
  try {
    const body = await res.json();
    if (body?.error?.message) message = body.error.message;
  } catch {
    // no JSON body, keep the default message
  }
  return new Error(message);
}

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

export async function getFragmentBlobAs(user, id, accept) {
  const fragmentUrl = new URL(`/v1/fragments/${encodeURIComponent(id)}`, apiUrl);
  const res = await fetch(fragmentUrl, {
    headers: { ...user.authorizationHeaders(), Accept: accept },
  });
  if (!res.ok) throw await errorFrom(res);
  return res.blob();
}

export async function getFragmentData(user, id) {
  const fragmentUrl = new URL(`/v1/fragments/${encodeURIComponent(id)}`, apiUrl);
  const res = await fetch(fragmentUrl, {
    headers: user.authorizationHeaders(),
  });
  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText}`);
  }
  return res.blob();
}

export async function updateUserFragment(user, id, type, content) {
  const fragmentUrl = new URL(`/v1/fragments/${encodeURIComponent(id)}`, apiUrl);
  const res = await fetch(fragmentUrl, {
    method: 'PUT',
    headers: user.authorizationHeaders(type), // the type must match the stored type
    body: content,
  });
  if (!res.ok) throw await errorFrom(res);
  return res.json();
}

export async function deleteUserFragment(user, id) {
  const fragmentUrl = new URL(`/v1/fragments/${encodeURIComponent(id)}`, apiUrl);
  const res = await fetch(fragmentUrl, {
    method: 'DELETE',
    headers: user.authorizationHeaders(),
  });
  if (!res.ok) throw await errorFrom(res);
}

export async function getFragmentVersions(user, id) {
  const url = new URL(`/v1/fragments/${encodeURIComponent(id)}/versions`, apiUrl);
  const res = await fetch(url, { headers: user.authorizationHeaders() });
  if (!res.ok) throw await errorFrom(res);
  const body = await res.json();
  return body.versions;
}

export async function getFragmentVersionData(user, id, version) {
  const url = new URL(
    `/v1/fragments/${encodeURIComponent(id)}/versions/${encodeURIComponent(version)}`,
    apiUrl
  );
  const res = await fetch(url, { headers: user.authorizationHeaders() });
  if (!res.ok) throw await errorFrom(res);
  return res.blob();
}

export async function restoreFragmentVersion(user, id, version) {
  const url = new URL(
    `/v1/fragments/${encodeURIComponent(id)}/versions/${encodeURIComponent(version)}/restore`,
    apiUrl
  );
  const res = await fetch(url, {
    method: 'POST',
    headers: user.authorizationHeaders(),
  });
  if (!res.ok) throw await errorFrom(res);
  return res.json();
}