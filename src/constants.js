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

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif'];

// What each stored type can be converted to (not counting itself)
export const CONVERSIONS = {
  'text/plain': [],
  'text/markdown': ['text/html', 'text/plain'],
  'text/html': ['text/plain'],
  'text/csv': ['text/plain', 'application/json'],
  'application/json': ['application/yaml', 'text/plain'],
  'application/yaml': ['text/plain'],
  ...Object.fromEntries(
    IMAGE_TYPES.map((type) => [type, IMAGE_TYPES.filter((other) => other !== type)])
  ),
};
