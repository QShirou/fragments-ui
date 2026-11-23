// src/app.js

import { signIn, getUser, signOut } from './auth';

import { createUserFragment, getUserFragments, getFragmentAs } from './api';

// Render the list of user fragments within the given container.
  function renderFragments(container, fragments) {
  container.replaceChildren(); // clear the old list

  if (!fragments.length) {
    container.textContent = 'No fragments yet. Create one above!';
    return;
  }

  for (const fragment of fragments) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = `${fragment.id} (${fragment.type})`;

    const pre = document.createElement('pre');
    pre.textContent = JSON.stringify(fragment, null, 2);

    details.append(summary, pre);
    container.append(details);
  }
}

async function init() {
  // Get our UI elements
  const userSection = document.querySelector('#user');
  const loginBtn = document.querySelector('#login');
  const logoutBtn = document.querySelector('#signOut');
  const fragmentForm = document.querySelector('#create-fragment-form');
  const fragmentText = document.querySelector('#fragment-text');
  const fragmentStatus = document.querySelector('#fragment-status');
  const typeSelect = document.querySelector('#fragment-type');
  const inputArea = document.querySelector('#fragment-input');
  const displayFragments = document.querySelector('#fragments');
  const fragmentList = document.querySelector('#fragment-list');
  const convertId = document.querySelector('#convert-id');
  const convertBtn = document.querySelector('#convert-btn');
  const convertStatus = document.querySelector('#convert-status');
  const convertOutput = document.querySelector('#convert-output');
  const convertPreview = document.querySelector('#convert-preview');

  // Wire up event handlers to deal with login and logout.
  loginBtn.onclick = () => {
    // Sign-in via the Amazon Cognito Hosted UI (requires redirects), see:
    signIn();
  };

  logoutBtn.onclick = () => {
    // Sign out via the Amazon Cognito Hosted UI (requires redirects), see:
    signOut();
  };

  // See if we're signed in (i.e., we'll have a `user` object)
  const user = await getUser();
  if (!user) {
    return;
  }

  // Update the UI to welcome the user
  userSection.hidden = false;

  // Show the list of fragments once the user is logged in
  displayFragments.hidden = false;

  // Show the markdown converter once user is ,logged in
  document.querySelector('#convert-section').hidden = false;

  // Render an empty list of fragments until we can fetch them from the API
  renderFragments(fragmentList, []);

  // Show the user's username
  userSection.querySelector('.username').innerText = user.username;

  // Keep authenticated UI available if loading fragments fails.
  loginBtn.disabled = true;
  logoutBtn.disabled = false;

  try {
    const result = await getUserFragments(user, {expand: true});
    renderFragments(fragmentList, result.fragments);
    console.log('User fragments returned by GET:', result.fragments);
  } catch (err) {
    console.error('Unable to load user fragments', { err });
    fragmentStatus.textContent = `Unable to load fragments: ${err.message}`;
  }

  // Show the textbox only once a type is chosen
  typeSelect.addEventListener('change', () => {
    inputArea.hidden = !typeSelect.value;
  });

  // Drag and drop a file onto the textbox
  fragmentText.addEventListener('dragover', (e) => {
    e.preventDefault(); // required, or the drop event never fires
    fragmentText.classList.add('drag-over');
  });
  fragmentText.addEventListener('dragleave', () => {
    fragmentText.classList.remove('drag-over');
  });
  fragmentText.addEventListener('drop', async (e) => {
    e.preventDefault(); // stops the browser from opening the file
    fragmentText.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (!file) return;
    fragmentText.value = await file.text();
    // If the file's type matches a dropdown option (e.g. a .json file), select it
    if ([...typeSelect.options].some((o) => o.value === file.type)) {
      typeSelect.value = file.type;
    }
  });

  fragmentForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submitButton = fragmentForm.querySelector('#create-fragment');
    submitButton.disabled = true;
    fragmentStatus.textContent = 'Creating fragment...';

    try {
      const created = await createUserFragment(user, typeSelect.value, fragmentText.value);
      fragmentForm.reset();

      try {
        const refreshed = await getUserFragments(user, { expand: true });
        renderFragments(fragmentList, refreshed.fragments);
        const savedFragment = refreshed.fragments.find(({ id }) => id === created.fragment.id);
        if (!savedFragment) {
          throw new Error('The created fragment was not found in the refreshed fragment list.');
        }

        console.log('Fragment metadata returned by GET:', savedFragment);
        fragmentStatus.textContent = `Fragment created and confirmed (${savedFragment.size} bytes).`;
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

    convertBtn.addEventListener('click', async () => {
    const id = convertId.value.trim();
    if (!id) {
      convertStatus.textContent = 'Enter a fragment ID first.';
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

// Wait for the DOM to be ready, then start the app
addEventListener('DOMContentLoaded', init);