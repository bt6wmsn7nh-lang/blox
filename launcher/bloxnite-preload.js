// Runs before the Bloxnite page loads in its game window. Tells the
// page it is running inside the Blox Launcher, so the page can hide
// things that only make sense on the website.
//
// Deliberately NOT game-preload.js: that preload reads the one-time
// Blox single-sign-on payload and writes the Blox auth JSON into
// the page origin's localStorage — and Bloxnite shares the github.io
// origin with Blox. A Bloxnite window must never consume or write a
// Blox sign-in: Bloxnite needs no account, its progress is a
// localStorage profile of its own. This preload exposes nothing
// else and reads no IPC.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('BLOXNITE_IS_APP', true);
