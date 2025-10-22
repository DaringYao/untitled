// src/utils/path.js
export function isAbsolute(path) {
    return /^([a-z][a-z\d+\-.]*:)?\/\//i.test(path) || path.startsWith('/');
}
