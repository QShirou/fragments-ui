// src/ui/fragment-list.js

import { deleteUserFragment } from '../api';
import { showFragmentData } from './fragment-data';
import { openTextEditor, openImageEditor } from './editors';
import { createVersionsSection } from './versions';

// Render the user's fragments inside `container`.
// `refresh(openId)` reloads the list; `openId` keeps one fragment expanded.
export function renderFragments(container, fragments, user, refresh, openId) {
  container.replaceChildren(); // clear the old list

  if (!fragments.length) {
    container.textContent = 'No fragments yet. Create one above!';
    return;
  }

  for (const fragment of fragments) {
    const isImage = fragment.type.startsWith('image/');

    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = `${fragment.id} (${fragment.type})`;

    const metaLabel = document.createElement('h4');
    metaLabel.textContent = 'Metadata';
    const metaPre = document.createElement('pre');
    metaPre.textContent = JSON.stringify(fragment, null, 2);

    const dataLabel = document.createElement('h4');
    dataLabel.textContent = 'Data';
    const dataBox = document.createElement('div');

    // Action buttons, editor area and a status line
    const actions = document.createElement('div');
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.textContent = 'Edit';
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.textContent = 'Delete';
    actions.append(editBtn, deleteBtn);

    const editor = document.createElement('div');
    editor.hidden = true;
    const status = document.createElement('p');
    status.setAttribute('role', 'status');

    const versionsSection = createVersionsSection({ user, fragment, refresh });

    details.append(summary, dataLabel, dataBox, versionsSection, metaLabel, metaPre, actions, editor, status);
    container.append(details);

    editBtn.onclick = async () => {
      if (!editor.hidden) return; // editor is already open
      status.textContent = '';
      editor.hidden = false;
      try {
        const args = { editor, status, user, fragment, refresh };
        if (isImage) {
          openImageEditor(args);
        } else {
          await openTextEditor(args);
        }
      } catch (err) {
        editor.hidden = true;
        status.textContent = `Unable to open editor: ${err.message}`;
      }
    };

    deleteBtn.onclick = async () => {
      const ok = window.confirm(
        `Delete fragment ${fragment.id}? This also removes all of its saved versions and cannot be undone.`
      );
      if (!ok) return;
      deleteBtn.disabled = true;
      status.textContent = 'Deleting...';
      try {
        await deleteUserFragment(user, fragment.id);
        await refresh();
      } catch (err) {
        status.textContent = `Unable to delete: ${err.message}`;
        deleteBtn.disabled = false;
      }
    };

    // Load the data the first time the user opens this fragment
    let loaded = false;
    details.addEventListener('toggle', async () => {
      if (!details.open || loaded) return;
      loaded = true;
      dataBox.textContent = 'Loading data...';
      try {
        await showFragmentData(dataBox, user, fragment);
      } catch (err) {
        loaded = false;
        dataBox.textContent = `Unable to load data: ${err.message}`;
      }
    });

    if (fragment.id === openId) {
      details.open = true; // keep the edited fragment open after a reload
    }
  }
}