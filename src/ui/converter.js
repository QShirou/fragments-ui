// src/ui/converter.js

import { getFragmentBlobAs, createUserFragment } from '../api';
import { CONVERSIONS } from '../constants';
import { renderBlob } from './fragment-data';

const baseType = (type) => type.split(';')[0].trim().toLowerCase();

function addOption(select, value, text) {
  const option = document.createElement('option');
  option.value = value;
  option.textContent = text;
  select.append(option);
}

export function setupConverter({ user, refreshList }) {
  const fragmentSelect = document.querySelector('#convert-fragment');
  const targetSelect = document.querySelector('#convert-target');
  const convertBtn = document.querySelector('#convert-btn');
  const status = document.querySelector('#convert-status');
  const resultBox = document.querySelector('#convert-result');
  const output = document.querySelector('#convert-output');
  const saveBtn = document.querySelector('#convert-save');

  let fragments = [];
  let result = null; // { blob, target, fragment } from the last conversion
  let requestId = 0; // lets us ignore a slow conversion the user has moved on from

  function clearResult() {
    requestId += 1;
    result = null;
    resultBox.hidden = true;
    output.replaceChildren();
  }

  const selectedFragment = () => fragments.find((f) => f.id === fragmentSelect.value);

  // Fill the "Convert to" list based on the chosen fragment's type
  function fillTargets() {
    clearResult();
    targetSelect.replaceChildren();

    const fragment = selectedFragment();
    const targets = fragment ? (CONVERSIONS[baseType(fragment.type)] ?? []) : [];

    if (!fragment) {
      addOption(targetSelect, '', 'Select a fragment first');
    } else if (!targets.length) {
      addOption(targetSelect, '', 'No conversions available for this type');
    } else {
      for (const type of targets) addOption(targetSelect, type, type);
    }

    targetSelect.disabled = !targets.length;
    convertBtn.disabled = !targets.length;
  }

  // Called by the app whenever the fragment list is reloaded
  function update(newFragments) {
    fragments = newFragments;
    const previous = fragmentSelect.value;

    fragmentSelect.replaceChildren();
    addOption(fragmentSelect, '', 'Select a fragment...');
    for (const fragment of fragments) {
      addOption(fragmentSelect, fragment.id, `${fragment.id.slice(0, 8)}... (${fragment.type})`);
    }

    if (fragments.some((f) => f.id === previous)) {
      fragmentSelect.value = previous;
    }
    fillTargets();
  }

  // Show an HTML result as a safe, sandboxed preview as well as source text
  async function addHtmlPreview(blob) {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', ''); // no scripts, no same-origin access
    iframe.title = 'HTML preview';
    iframe.style.width = '100%';
    iframe.style.height = '240px';
    iframe.srcdoc = await blob.text();
    output.append(iframe);
  }

  fragmentSelect.addEventListener('change', () => {
    status.textContent = '';
    fillTargets();
  });
  targetSelect.addEventListener('change', clearResult);

  convertBtn.addEventListener('click', async () => {
    const fragment = selectedFragment();
    const target = targetSelect.value;
    if (!fragment || !target) return;

    clearResult();
    const myRequest = requestId;
    convertBtn.disabled = true;
    status.textContent = 'Converting...';

    try {
      const blob = await getFragmentBlobAs(user, fragment.id, target);
      if (myRequest !== requestId) return; // the user changed the selection meanwhile

      result = { blob, target, fragment };
      await renderBlob(output, blob, { id: fragment.id, type: target });
      if (target === 'text/html') await addHtmlPreview(blob);

      resultBox.hidden = false;
      status.textContent = `Converted to ${target} (${blob.size} bytes). The original is unchanged.`;
    } catch (err) {
      if (myRequest === requestId) {
        status.textContent = `Unable to convert: ${err.message}`;
      }
    } finally {
      convertBtn.disabled = false;
    }
  });

  saveBtn.addEventListener('click', async () => {
    if (!result) return;
    saveBtn.disabled = true;
    status.textContent = 'Saving as a new fragment...';

    try {
      const created = await createUserFragment(user, result.target, result.blob);
      await refreshList(created.fragment.id); // reload the list and open the new fragment
      status.textContent = `Saved as new fragment ${created.fragment.id}.`;
    } catch (err) {
      status.textContent = `Unable to save: ${err.message}`;
    } finally {
      saveBtn.disabled = false;
    }
  });

  update([]); // start with an empty list until the app loads the fragments

  return { update };
}