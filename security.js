'use strict';
function isGameURL(value) {
  try { const u = new URL(value); return u.origin === 'https://nfsu2.xyz' && !u.username && !u.password; } catch { return false; }
}
function isSplashURL(value, splash) {
  try { const u = new URL(value); u.search = ''; u.hash = ''; return u.href === splash; } catch { return false; }
}
function isExternalURL(value) {
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password && value.length <= 2048; } catch { return false; }
}
const permissions = new Set(['fullscreen', 'pointerLock', 'gamepad', 'persistent-storage']);
function allowedPermission(permission) { return permissions.has(permission); }
function sanitizeActivity(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const clean = { largeImageKey: 'logo', smallImageKey: 'logo', instance: false };
  for (const key of ['details', 'state', 'smallImageText', 'largeImageText']) {
    if (typeof value[key] !== 'string' || value[key].length < 2 || value[key].length > 128 || /[\x00-\x1f]/.test(value[key])) return null;
    clean[key] = value[key];
  }
  if (!Number.isSafeInteger(value.startTimestamp) || value.startTimestamp < 0 || value.startTimestamp > Date.now() + 60000) return null;
  clean.startTimestamp = value.startTimestamp;
  clean.buttons = [{label: 'Play in Browser', url: 'https://nfsu2.xyz/'}, {label: 'Download Desktop App', url: 'https://github.com/El3ctro99/nfsu2desktop/releases'}];
  return clean;
}
module.exports = { isGameURL, isSplashURL, isExternalURL, allowedPermission, sanitizeActivity };
