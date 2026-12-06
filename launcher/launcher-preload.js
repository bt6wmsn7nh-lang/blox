// Preload for the launcher window. Exposes the actions the launcher
// page needs plus the status feed from the main process — and, since
// v2.2, the login gate: sign in (email/password or Google), sign out,
// and the auth state that flips the login screen / library views.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('launcher', {
  play: () => ipcRenderer.send('launcher:play'),
  download: () => ipcRenderer.send('launcher:download'),
  checkAgain: () => ipcRenderer.send('launcher:check'),
  // v2.5 — Uninstall on Blox deletes EVERY Blox-family app: the page
  // asks the main process for the exact list first
  // (getUninstallAllList), shows it in the confirm dialog, and only
  // then calls uninstallAll. Bloxnite's own Uninstall stays per-game.
  getUninstallAllList: () => ipcRenderer.invoke('launcher:uninstall-all-list'),
  uninstallAll: () => ipcRenderer.invoke('launcher:uninstall-all'),
  onStatus: (callback) => ipcRenderer.on('launcher:status', (_event, status) => callback(status)),
  // v2.2 — login gate. signIn resolves { ok, username } or
  // { ok: false, error }; the view flips on the launcher:auth feed.
  signIn: (email, password) => ipcRenderer.invoke('launcher:sign-in', { email: email, password: password }),
  signInWithGoogle: () => ipcRenderer.send('launcher:sign-in-google'),
  // v2.5 — Create account is its OWN page in the launcher. Resolves
  // { ok: true, username } or { ok: false, error, suggestion?,
  // accountCreated? }; the view flips on the launcher:auth feed.
  createAccount: (fields) => ipcRenderer.invoke('launcher:create-account', fields),
  signOut: () => ipcRenderer.invoke('launcher:sign-out'),
  getAuthState: () => ipcRenderer.invoke('launcher:auth-state'),
  onAuth: (callback) => ipcRenderer.on('launcher:auth', (_event, state) => callback(state)),
  // v2.4 — the launcher's own self-update. No sign-in needed: the
  // launcher checks itself on launch, and these let the page check
  // again, download the patch, restart to finish, and follow the
  // 'launcher:update-status' feed.
  checkLauncherUpdate: () => ipcRenderer.send('launcher:check-update'),
  downloadLauncherUpdate: () => ipcRenderer.send('launcher:download-update'),
  restartLauncher: () => ipcRenderer.send('launcher:restart'),
  // v2.5.4 — cancel the automatic-restart countdown (any click or
  // keypress in the launcher window while it runs). The main process
  // clears the flag so a later status update never restarts it.
  cancelAutoRestart: () => ipcRenderer.send('launcher:cancel-auto-restart'),
  getLauncherUpdateState: () => ipcRenderer.invoke('launcher:update-state'),
  openFullDownload: () => ipcRenderer.send('launcher:full-download'),
  onLauncherUpdate: (callback) => ipcRenderer.on('launcher:update-status', (_event, state) => callback(state)),
  // v2.5 — Bloxnite: the second game. No login gate — these work
  // signed out, on their own status feed ('launcher:bloxnite-status').
  playBloxnite: () => ipcRenderer.send('launcher:play-bloxnite'),
  downloadBloxnite: () => ipcRenderer.send('launcher:download-bloxnite'),
  checkBloxniteAgain: () => ipcRenderer.send('launcher:check-bloxnite'),
  uninstallBloxnite: () => ipcRenderer.send('launcher:uninstall-bloxnite'),
  onBloxniteStatus: (callback) => ipcRenderer.on('launcher:bloxnite-status', (_event, status) => callback(status)),
  // v2.5 — Account Settings: the linked account + real backend edits.
  // getAccountProfile resolves the linked account (username, email,
  // verified?, avatar); updateUsername / updateEmail resolve
  // { ok: true, ... } or { ok: false, error, needsReauth?, suggestion? }.
  getAccountProfile: () => ipcRenderer.invoke('launcher:account-profile'),
  updateUsername: (name) => ipcRenderer.invoke('launcher:update-username', name),
  updateEmail: (email) => ipcRenderer.invoke('launcher:update-email', email)
});
