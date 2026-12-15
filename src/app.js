// src/app.js

import { signIn, getUser, signOut } from './auth';
import { getUserFragments } from './api';
import { renderFragments } from './ui/fragment-list';
import { setupUploadForm } from './ui/upload-form';
import { setupConverter } from './ui/converter';

async function init() {
  // Get our UI elements
  const userSection = document.querySelector('#user');
  const loginBtn = document.querySelector('#login');
  const logoutBtn = document.querySelector('#signOut');
  const displayFragments = document.querySelector('#fragments');
  const fragmentList = document.querySelector('#fragment-list');
  const fragmentStatus = document.querySelector('#fragment-status');

  // Wire up event handlers to deal with login and logout.
  // Sign-in and sign-out use the Amazon Cognito Hosted UI (requires redirects).
  loginBtn.onclick = () => signIn();
  logoutBtn.onclick = () => signOut();

  // See if we're signed in (i.e., we'll have a `user` object)
  const user = await getUser();
  if (!user) {
    return;
  }

  // Reload the fragment list. `openId` keeps one fragment expanded.
  // Returns the fragments so callers can check them.
  async function refreshList(openId) {
    const result = await getUserFragments(user, { expand: true });
    renderFragments(fragmentList, result.fragments, user, refreshList, openId);
    converter.update(result.fragments);
    return result.fragments;
  }

  // Update the UI for a signed-in user
  userSection.hidden = false;
  displayFragments.hidden = false;
  document.querySelector('#convert-section').hidden = false;
  userSection.querySelector('.username').innerText = user.username;
  loginBtn.hidden = true;
  logoutBtn.disabled = false;

  // Set up the create form and the converter
  setupUploadForm({ user, refreshList });
  const converter = setupConverter({ user, refreshList });

  // Load the user's fragments
  fragmentList.textContent = 'Loading fragments...';
  try {
    const fragments = await refreshList();
    console.log('User fragments returned by GET:', fragments);
  } catch (err) {
    console.error('Unable to load user fragments', { err });
    fragmentList.textContent = '';
    fragmentStatus.textContent = `Unable to load fragments: ${err.message}`;
  }
}

// Wait for the DOM to be ready, then start the app
addEventListener('DOMContentLoaded', init);