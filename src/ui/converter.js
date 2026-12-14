// src/ui/converter.js

import { getFragmentAs } from '../api';

export function setupConverter({ user }) {
  const convertId = document.querySelector('#convert-id');
  const convertBtn = document.querySelector('#convert-btn');
  const convertStatus = document.querySelector('#convert-status');
  const convertOutput = document.querySelector('#convert-output');
  const convertPreview = document.querySelector('#convert-preview');

  convertBtn.addEventListener('click', async () => {
    const id = convertId.value.trim();
    if (!id) {
      convertStatus.textContent = 'Enter fragment ID';
      return;
    }

    convertStatus.textContent = 'Converting...';
    convertOutput.textContent = '';
    convertPreview.hidden = true;

    try {
      const html = await getFragmentAs(user, id, 'text/html');
      convertOutput.textContent = html;
      convertPreview.srcdoc = html;
      convertPreview.hidden = false;
      convertStatus.textContent = 'Converted.';
    } catch (err) {
      convertStatus.textContent = `Unable to convert: ${err.message}`;
    }
  });
}