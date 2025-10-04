// Expose key functions for testing and remote reviewers
import * as Utils from './utils.js';
import * as UrlProc from './urlProcessor.js';
import * as QR from './qrModule.js';
import * as Storage from './storage.js';

// Compose a friendly API surface
const API = {
  // Utils
  validateUrl: Utils.validateUrl,
  copyToClipboard: Utils.copyToClipboard,
  downloadBlob: Utils.downloadBlob,
  // URL processing
  shortenUrl: UrlProc.shortenUrl,
  parseBulk: UrlProc.parseBulk,
  // QR
  buildQrUrl: QR.buildQrUrl,
  downloadQrImage: QR.downloadQrImage,
  // Storage
  getHistory: Storage.getHistory,
  saveEntry: Storage.saveEntry,
  clearHistory: Storage.clearHistory,
};

// Attach to window for easy inspection in browser console
window.Link2QR = API;

// Also export for module consumers
export default API;
