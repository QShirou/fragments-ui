// src/ui/upload-form.js

import { createUserFragment } from '../api';
import { MAX_BYTES, TEXT_PLACEHOLDER, EXT_TYPES } from '../constants';

export function setupUploadForm({ user, refreshList }) {
  const fragmentForm = document.querySelector('#create-fragment-form');
  const fragmentText = document.querySelector('#fragment-text');
  const fragmentStatus = document.querySelector('#fragment-status');
  const typeSelect = document.querySelector('#fragment-type');
  const inputArea = document.querySelector('#fragment-input');
  const fileInput = document.querySelector('#fragment-file');
  const filePreview = document.querySelector('#file-preview');

  let selectedFile = null; // holds an image file until it is uploaded

  // Work out a file's type from the browser's guess, falling back to its extension
  function detectType(file) {
    const known = [...typeSelect.options].some((o) => o.value === file.type);
    if (known) return file.type;
    return EXT_TYPES[file.name.split('.').pop().toLowerCase()];
  }

  // Text types use the textbox; image types use the chosen file instead
  function syncInputMode() {
    const isImage = typeSelect.value.startsWith('image/');
    fragmentText.disabled = isImage;
    fragmentText.required = !isImage;
    fragmentText.placeholder = !isImage
      ? TEXT_PLACEHOLDER
      : selectedFile
        ? `Image ready to upload: ${selectedFile.name} (${selectedFile.size} bytes)`
        : 'Choose or drop an image file';
  }

  function clearSelectedFile() {
    selectedFile = null;
    fileInput.value = '';
    if (filePreview.src) URL.revokeObjectURL(filePreview.src);
    filePreview.removeAttribute('src');
    filePreview.hidden = true;
  }

  async function useFile(file) {
    if (!file) return;
    if (file.size > MAX_BYTES) {
      fragmentStatus.textContent = 'That file is over the 5 MB limit.';
      return;
    }
    const type = detectType(file);
    if (!type) {
      fragmentStatus.textContent = `Unsupported file type: ${file.name}`;
      return;
    }

    clearSelectedFile();
    typeSelect.value = type;
    inputArea.hidden = false;
    fragmentStatus.textContent = '';

    if (type.startsWith('image/')) {
      selectedFile = file;
      fragmentText.value = '';
      filePreview.src = URL.createObjectURL(file);
      filePreview.hidden = false;
    } else {
      fragmentText.value = await file.text(); // text files stay editable
    }
    syncInputMode();
  }

  function resetForm() {
    fragmentForm.reset();
    clearSelectedFile();
    syncInputMode();
    inputArea.hidden = true;
  }

  // Show the textbox only once a type is chosen
  typeSelect.addEventListener('change', () => {
    inputArea.hidden = !typeSelect.value;
    if (selectedFile && detectType(selectedFile) !== typeSelect.value) {
      clearSelectedFile();
    }
    syncInputMode();
  });

  fileInput.addEventListener('change', () => useFile(fileInput.files[0]));

  // Drag and drop: the whole input area is the drop zone
  // (a disabled textarea would not receive drop events)
  inputArea.addEventListener('dragover', (e) => {
    e.preventDefault(); // required, or the drop event never fires
    fragmentText.classList.add('drag-over');
  });
  inputArea.addEventListener('dragleave', () => {
    fragmentText.classList.remove('drag-over');
  });
  inputArea.addEventListener('drop', (e) => {
    e.preventDefault(); // stops the browser from opening the file
    fragmentText.classList.remove('drag-over');
    useFile(e.dataTransfer.files[0]);
  });

  // Pasting an image (e.g. a screenshot) also works
  document.addEventListener('paste', (e) => {
    const file = e.clipboardData?.files[0];
    if (file) {
      e.preventDefault();
      useFile(file);
    }
  });

  fragmentForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (typeSelect.value.startsWith('image/') && !selectedFile) {
      fragmentStatus.textContent = 'Choose or drop an image file first.';
      return;
    }

    const submitButton = fragmentForm.querySelector('#create-fragment');
    submitButton.disabled = true;
    fragmentStatus.textContent = 'Creating fragment...';

    try {
      const body = selectedFile ?? fragmentText.value;
      const created = await createUserFragment(user, typeSelect.value, body);
      resetForm();

      try {
        const fragments = await refreshList();
        const saved = fragments.find(({ id }) => id === created.fragment.id);
        if (!saved) {
          throw new Error('The created fragment was not found in the refreshed fragment list.');
        }
        console.log('Fragment metadata returned by GET:', saved);
        fragmentStatus.textContent = `Fragment created and confirmed (${saved.size} bytes).`;
      } catch (err) {
        console.error('Fragment was created but could not be confirmed by GET', { err });
        fragmentStatus.textContent = `Fragment created, but unable to confirm it: ${err.message}`;
      }
    } catch (err) {
      console.error('Unable to create fragment', { err });
      fragmentStatus.textContent = `Unable to create fragment: ${err.message}`;
    } finally {
      submitButton.disabled = false;
    }
  });
}