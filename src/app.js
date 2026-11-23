// src/app.js

import { signIn, getUser, signOut } from './auth';

import { createUserFragment, getUserFragments } from './api';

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

  // Show the user's username
  userSection.querySelector('.username').innerText = user.username;

  // Keep authenticated UI available if loading fragments fails.
  loginBtn.disabled = true;
  logoutBtn.disabled = false;

  try {
    const result = await getUserFragments(user);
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
}

// Wait for the DOM to be ready, then start the app
addEventListener('DOMContentLoaded', init);