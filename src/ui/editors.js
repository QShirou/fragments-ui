// src/ui/editors.js

import { getFragmentData, updateUserFragment } from '../api';
import { MAX_BYTES } from '../constants';

// Text editor: loads the current text, saves it back with PUT
export async function openTextEditor({ editor, status, user, fragment, refresh }) {
  const blob = await getFragmentData(user, fragment.id);

  const textarea = document.createElement('textarea');
  textarea.rows = 8;
  textarea.style.width = '100%';
  textarea.value = await blob.text();

  const save = document.createElement('button');
  save.type = 'button';
  save.textContent = 'Save changes';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = 'Cancel';
  cancel.onclick = () => {
    editor.replaceChildren();
    editor.hidden = true;
    status.textContent = '';
  };

  save.onclick = async () => {
    if (!textarea.value) {
      status.textContent = 'Fragment data cannot be empty.';
      return;
    }
    save.disabled = true;
    status.textContent = 'Saving...';
    try {
      await updateUserFragment(user, fragment.id, fragment.type, textarea.value);
      await refresh(fragment.id); // reload the list and keep this fragment open
    } catch (err) {
      status.textContent = `Unable to save: ${err.message}`;
      save.disabled = false;
    }
  };

  editor.append(textarea, save, cancel);
}

// Image editor: pick a replacement file of the same type, saves it with PUT
export function openImageEditor({ editor, status, user, fragment, refresh }) {
  const baseType = fragment.type.split(';')[0].trim().toLowerCase();

  const input = document.createElement('input');
  input.type = 'file';
  input.accept = baseType;

  const save = document.createElement('button');
  save.type = 'button';
  save.textContent = 'Replace image';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = 'Cancel';
  cancel.onclick = () => {
    editor.replaceChildren();
    editor.hidden = true;
    status.textContent = '';
  };

  save.onclick = async () => {
    const file = input.files[0];
    if (!file) {
      status.textContent = 'Choose an image file first.';
      return;
    }
    if (file.type !== baseType) {
      status.textContent = `This fragment is ${baseType}. A fragment's type can't change, so pick a ${baseType} file or create a new fragment.`;
      return;
    }
    if (file.size > MAX_BYTES) {
      status.textContent = 'That file is over the 5 MB limit.';
      return;
    }
    save.disabled = true;
    status.textContent = 'Saving...';
    try {
      await updateUserFragment(user, fragment.id, fragment.type, file);
      await refresh(fragment.id);
    } catch (err) {
      status.textContent = `Unable to save: ${err.message}`;
      save.disabled = false;
    }
  };

  editor.append(input, save, cancel);
}