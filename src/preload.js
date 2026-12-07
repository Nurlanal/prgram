'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ispos', {
  invoke: (name, args) => ipcRenderer.invoke('api', name, args),
  platform: process.platform
});
