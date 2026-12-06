const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ankaSplash', {
    onProgress(callback) {
        if (typeof callback !== 'function') return () => {};
        const listener = (_event, data) => callback(data);
        ipcRenderer.on('splash:progress', listener);
        return () => ipcRenderer.removeListener('splash:progress', listener);
    },
    send(action) {
        if (typeof action === 'string') ipcRenderer.send('splash:action', action);
    }
});
