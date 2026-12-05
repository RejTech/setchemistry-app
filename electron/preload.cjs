const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('reactionLab', {
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },
  isDesktop: true,
});
