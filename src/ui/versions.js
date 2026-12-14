// src/ui/versions.js

import { getFragmentVersions, getFragmentVersionData, restoreFragmentVersion } from '../api';
import { renderBlob } from './fragment-data';

// Builds a collapsible "Version history" section for one fragment.
// `refresh(openId)` reloads the fragment list and keeps this fragment open.
export function createVersionsSection({ user, fragment, refresh }) {
  const section = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = 'Version history';

  const list = document.createElement('div');
  const viewer = document.createElement('div');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');

  section.append(summary, list, viewer, status);

// Only one old version is shown at a time
  let openNumber = null; // which version is showing
  let openButton = null; // that version's button, so we can flip its label back
  let requestId = 0;     // lets us ignore a slow load that was cancelled

  function hideViewer() {
    requestId += 1; // cancels any load still in progress
    viewer.replaceChildren();
    if (openButton) openButton.textContent = 'View';
    openButton = null;
    openNumber = null;
    status.textContent = '';
  }

  async function toggleVersion(version, button) {
    // Clicking the one that's already open hides it
    if (openNumber === version.version) {
      hideViewer();
      return;
    }

    hideViewer(); // close whichever version was open before
    const myRequest = ++requestId;
    button.disabled = true;
    status.textContent = `Loading version ${version.version}...`;

    try {
      const blob = await getFragmentVersionData(user, fragment.id, version.version);
      if (myRequest !== requestId) return; // the user clicked something else meanwhile

      const title = document.createElement('h5');
      title.textContent = `Version ${version.version}`;
      const body = document.createElement('div');
      viewer.replaceChildren(title, body);
      await renderBlob(body, blob, fragment);

      button.textContent = 'Hide';
      openButton = button;
      openNumber = version.version;
      status.textContent = '';
    } catch (err) {
      if (myRequest === requestId) {
        status.textContent = `Unable to load version: ${err.message}`;
      }
    } finally {
      button.disabled = false;
    }
  }

  // Make an older version the current one again
  async function restoreVersion(version, button) {
    const ok = window.confirm(
      `Restore version ${version.version}? Your current data will be saved as a new version, so nothing is lost.`
    );
    if (!ok) return;
    button.disabled = true;
    status.textContent = 'Restoring...';
    try {
      await restoreFragmentVersion(user, fragment.id, version.version);
      await refresh(fragment.id); // reload the list and keep this fragment open
    } catch (err) {
      status.textContent = `Unable to restore: ${err.message}`;
      button.disabled = false;
    }
  }

  function renderRows(versions) {
    list.replaceChildren();

    if (versions.length <= 1) {
      list.textContent = 'No earlier versions yet. Saving an edit creates one.';
      return;
    }

    // Newest first
    for (const version of [...versions].reverse()) {
      const row = document.createElement('div');
      const label = document.createElement('span');
      label.textContent =
        `v${version.version}${version.current ? ' (current)' : ''}` +
        ` - ${new Date(version.updated).toLocaleString()} - ${version.size} bytes `;
      row.append(label);

      // The current version is already shown under "Data", so only older ones get buttons
      if (!version.current) {
        const viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.textContent = 'View';
        viewBtn.onclick = () => toggleVersion(version, viewBtn);

        const restoreBtn = document.createElement('button');
        restoreBtn.type = 'button';
        restoreBtn.textContent = 'Restore';
        restoreBtn.onclick = () => restoreVersion(version, restoreBtn);

        row.append(viewBtn, restoreBtn);
      }

      list.append(row);
    }
  }

  // Load the list the first time the section is opened
  let loaded = false;
  section.addEventListener('toggle', async () => {
    if (!section.open) {
      hideViewer(); // closing the section also closes any open version
      return;
    }
    if (loaded) return;
    loaded = true;
    list.textContent = 'Loading versions...';
    try {
      renderRows(await getFragmentVersions(user, fragment.id));
    } catch (err) {
      loaded = false;
      list.textContent = `Unable to load versions: ${err.message}`;
    }
  });

  return section;
}