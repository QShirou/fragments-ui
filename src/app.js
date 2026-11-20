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

  fragmentForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submitButton = fragmentForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    fragmentStatus.textContent = 'Creating fragment...';

    try {
      const created = await createUserFragment(user, fragmentText.value);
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