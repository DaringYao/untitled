// src/utils/validate.js
export function isExternal(path) {
    return /^(https?:|mailto:|tel:)/.test(path);
}
