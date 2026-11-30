import { createDefaultState } from './defaults';
import { validateState } from './validation';
import type { StudioState, ValidationResult } from './types';

export const STORAGE_KEY = 'polyphase.studio.v2';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export function encodeShareState(state: StudioState): string {
  const json = new TextEncoder().encode(JSON.stringify(state));
  return bytesToBase64(json).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function decodeShareState(encoded: string): ValidationResult {
  if (!encoded || encoded.length > 20_000 || !/^[a-zA-Z0-9_-]+$/.test(encoded)) {
    throw new Error('The shared pattern is malformed.');
  }
  const padded = encoded.replaceAll('-', '+').replaceAll('_', '/').padEnd(Math.ceil(encoded.length / 4) * 4, '=');
  const json = new TextDecoder().decode(base64ToBytes(padded));
  return validateState(JSON.parse(json) as unknown);
}

export function shareUrl(state: StudioState, location: Pick<Location, 'origin' | 'pathname'>): string {
  const url = new URL(location.pathname, location.origin);
  url.hash = `p=${encodeShareState(state)}`;
  return url.toString();
}

export function readSharedLocation(hash: string): ValidationResult | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const encoded = params.get('p');
  return encoded ? decodeShareState(encoded) : null;
}

export function loadStoredState(storage: Pick<Storage, 'getItem'> | undefined): ValidationResult | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY) ?? storage.getItem('polyphase.studio.v1');
    return raw ? validateState(JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

export function saveStoredState(storage: Pick<Storage, 'setItem'> | undefined, state: StudioState): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(validateState(state).state));
    return true;
  } catch {
    return false;
  }
}

export function initialState(storage?: Pick<Storage, 'getItem'>, hash = ''): StudioState {
  try {
    const shared = readSharedLocation(hash);
    if (shared) return shared.state;
  } catch {
    // A malformed share link must never prevent the studio from opening.
  }
  return loadStoredState(storage)?.state ?? createDefaultState();
}
