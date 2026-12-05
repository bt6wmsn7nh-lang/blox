// Preload for the launcher window. Exposes the actions the launcher
// page needs plus the status feed from the main process — and, since
// v2.2, the login gate: sign in (email/password or Google), sign out,
// and the auth state that flips the login screen / library views.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('launcher', {
  play: () => ipcRenderer.send('launcher:play'),
  download: () => ipcRenderer.send('launcher:download'),
  checkAgain: () => ipcRenderer.send('launcher:check'),
  uninstall: () => ipcRenderer.send('launcher:uninstall'),
  onStatus: (callback) => ipcRenderer.on('launcher:status', (_event, status) => callback(status)),
  // v2.2 — login gate. signIn resolves { ok, username } or
  // { ok: false, error }; the view flips on the launcher:auth feed.
  signIn: (email, password) => ipcRenderer.invoke('launcher:sign-in', { email: email, password: password }),
  signInWithGoogle: () => ipcRenderer.send('launcher:sign-in-google'),
  createAccount: () => ipcRenderer.send('launcher:create-account'),
  signOut: () => ipcRenderer.invoke('launcher:sign-out'),
  getAuthState: () => ipcRenderer.invoke('launcher:auth-state'),
  onAuth: (callback) => ipcRenderer.on('launcher:auth', (_event, state) => callback(state))
});
