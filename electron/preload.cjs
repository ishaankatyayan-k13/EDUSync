const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('edusyncDesktop', {
  isDesktopSoftware: true,
  platform: process.platform,
});
