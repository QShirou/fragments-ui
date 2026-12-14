// src/ui/fragment-data.js

import { getFragmentData } from '../api';
import { MAX_PREVIEW_CHARS } from '../constants';

// Display a Blob of fragment data (as a picture or as text) inside `container`.
export async function renderBlob(container, blob, fragment) {
  container.replaceChildren();

  // Images: show them as a picture
  if (fragment.type.startsWith('image/')) {
    const img = document.createElement('img');
    img.src = URL.createObjectURL(blob);
    img.alt = `Fragment ${fragment.id}`;
    img.style.maxWidth = '100%';
    img.onload = () => URL.revokeObjectURL(img.src); // free the temporary URL
    container.append(img);
    return;
  }

  // Everything else is text
  let text = await blob.text();
  if (fragment.type.startsWith('application/json')) {
    try {
      text = JSON.stringify(JSON.parse(text), null, 2); // pretty-print
    } catch {
      // not valid JSON, show it as-is
    }
  }

  let note = '';
  if (text.length > MAX_PREVIEW_CHARS) {
    text = text.slice(0, MAX_PREVIEW_CHARS);
    note = `Showing the first ${MAX_PREVIEW_CHARS} characters of ${blob.size} bytes.`;
  }

  const pre = document.createElement('pre');
  pre.textContent = text; // textContent is safe: HTML fragments show as text, not run
  container.append(pre);

  if (note) {
    const small = document.createElement('small');
    small.textContent = note;
    container.append(small);
  }
}

// Fetch a fragment's current data and display it inside `container`.
export async function showFragmentData(container, user, fragment) {
  const blob = await getFragmentData(user, fragment.id);
  await renderBlob(container, blob, fragment);
}