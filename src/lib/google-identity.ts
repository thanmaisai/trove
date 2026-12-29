import { env } from '@/lib/env';

// Google asks sites to load this from its own address, so that fixes reach everyone
const SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const MAX_BUTTON_WIDTH = 400;

interface GoogleId {
  initialize(config: {
    client_id: string;
    nonce: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

/** Proof from Google of who the visitor is. Supabase exchanges it for a session. */
export interface GoogleCredential {
  token: string;
  nonce: string;
}

export const isGoogleConfigured = Boolean(env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

let googleId: Promise<GoogleId> | undefined;
let onCredential: (credential: GoogleCredential) => void = () => {};

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Could not load Google sign-in'));
    };
    document.head.append(script);
  });
}

/** Google receives only the hash. Supabase checks it against the original, so a stolen token cannot be reused. */
async function createNonce() {
  const toHex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  const nonce = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce));
  return { nonce, hashedNonce: toHex(new Uint8Array(hash)) };
}

async function initialize(): Promise<GoogleId> {
  const [{ nonce, hashedNonce }] = await Promise.all([createNonce(), loadScript()]);
  if (!window.google) throw new Error('Could not load Google sign-in');
  const { id } = window.google.accounts;
  id.initialize({
    client_id: env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
    nonce: hashedNonce,
    callback: ({ credential }) => onCredential({ token: credential, nonce }),
  });
  return id;
}

/** Loads Google's library once. A failed load can be tried again. */
export function loadGoogle(): Promise<GoogleId> {
  googleId ??= initialize().catch(error => {
    googleId = undefined;
    throw error;
  });
  return googleId;
}

/** Draws Google's own button, which opens the account chooser in a small window. */
export function renderGoogleButton(
  google: GoogleId,
  parent: HTMLElement,
  { isDark, onSignIn }: { isDark: boolean; onSignIn: (credential: GoogleCredential) => void }
) {
  onCredential = onSignIn;
  google.renderButton(parent, {
    type: 'standard',
    theme: isDark ? 'filled_black' : 'outline',
    size: 'large',
    shape: 'pill',
    text: 'continue_with',
    logo_alignment: 'center',
    width: Math.min(MAX_BUTTON_WIDTH, parent.clientWidth),
  });
}
