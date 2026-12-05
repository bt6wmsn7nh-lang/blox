// Runs before the Blox page loads in the game window. Tells the page
// it is running inside a Blox desktop app, so the page can hide things
// that only make sense on the website (e.g. the "Download PC App"
// button in the header). Same as the PC app's preload.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('BLOX_IS_APP', true);
