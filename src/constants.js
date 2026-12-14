export const MAX_BYTES = 5 * 1024 * 1024; // matches the server's 5 MB limit
export const MAX_PREVIEW_CHARS = 20000;
export const TEXT_PLACEHOLDER = 'Type content here, or drop a file onto this box';

// Used when the browser doesn't report a file's type
export const EXT_TYPES = {
  txt: 'text/plain',
  md: 'text/markdown',
  markdown: 'text/markdown',
  html: 'text/html',
  htm: 'text/html',
  csv: 'text/csv',
  json: 'application/json',
  yaml: 'application/yaml',
  yml: 'application/yaml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
};