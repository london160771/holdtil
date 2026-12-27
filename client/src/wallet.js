// Base Account SDK: Sign in with Base and Spend Permission requests (PRD §15).
import { createBaseAccountSDK } from '@base-org/account';
import { requestSpendPermission, requestRevoke } from '@base-org/account/spend-permission';
import { getAddress, stringToHex } from 'viem';
import { createSiweMessage, parseSiweMessage } from 'viem/siwe';
import { api } from './api.js';

const BASE_CHAIN_ID = 8453;
const BASE_CHAIN_HEX = '0x2105';
let sdk;

function provider() {
  if (!sdk) sdk = createBaseAccountSDK({ appName: 'Holdtil', appChainIds: [BASE_CHAIN_ID] });
  return sdk.getProvider();
}

/**
 * Makes sure the Base Account provider is on Base (8453). Throws a clear error if the wallet stays elsewhere.
 * Before the user connects, the SDK's eth_chainId always answers 1 (hard-coded default), so the check only runs
 * with `verify: true`, i.e. after connecting. A fresh browser (no remembered session) failed here before.
 */
async function ensureBase(p, { verify = true } = {}) {
  await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: BASE_CHAIN_HEX }] });
  if (!verify) return;
  const current = Number(await p.request({ method: 'eth_chainId' }));
  if (current !== BASE_CHAIN_ID) throw new Error(`Your wallet is on chain ${current}, not Base. Switch it to Base and try again.`);
}

/** The same checks the server does on a sign-in message: Base, this site and our nonce. */
function isOurMessage(message, nonce) {
  let m;
  try {
    m = parseSiweMessage(message);
  } catch {
    return false;
  }
  const { host, origin } = window.location;
  const uri = String(m.uri ?? '');
  return m.chainId === BASE_CHAIN_ID && m.nonce === nonce && m.domain === host && (uri === origin || uri.startsWith(`${origin}/`));
}

/** Second wallet window: the user signs a message that we build ourselves with chain 8453. */
async function signOurMessage(p, address, nonce) {
  await ensureBase(p); // after connecting: switches a remembered session too
  const now = new Date();
  const message = createSiweMessage({
    address,
    chainId: BASE_CHAIN_ID,
    domain: window.location.host,
    uri: window.location.origin,
    nonce,
    version: '1',
    statement: 'Sign in to Holdtil.',
    issuedAt: now,
    expirationTime: new Date(now.getTime() + 10 * 60 * 1000),
  });
  const signature = await p.request({ method: 'personal_sign', params: [stringToHex(message), address] });
  return { message, signature };
}

// Connects and signs in ONE wallet window (`signInWithEthereum`), because the wallet can ask for a login in every
// window it opens. If the wallet returns no message, or one for another network, we ask for our own in a second window.
// Always the Base Account SDK provider: never window.ethereum (Brave/MetaMask etc. are ignored).
export async function signInWithBase() {
  const p = provider();
  const { nonce } = await api('/v1/auth/nonce');
  await ensureBase(p, { verify: false }); // before connecting: sets the SDK's chain (eth_chainId is not reliable yet)
  const res = await p.request({
    method: 'wallet_connect',
    params: [{ version: '1', capabilities: { signInWithEthereum: { nonce, chainId: BASE_CHAIN_HEX } } }],
  });
  const account = res?.accounts?.[0];
  if (!account?.address) throw new Error('No account was shared by the wallet');
  const address = getAddress(account.address);
  const siwe = account.capabilities?.signInWithEthereum;
  const signed = siwe?.signature && isOurMessage(siwe.message, nonce) ? siwe : await signOurMessage(p, address, nonce);
  await api('/v1/auth/verify', { method: 'POST', body: { address, message: signed.message, signature: signed.signature } });
  return address;
}

/** Asks the user's Base Account to sign a daily spend permission for Holdtil. Signing only — nothing is spent. */
export async function grantPermission({ account, spender, token, allowance }) {
  await ensureBase(provider());
  const signed = await requestSpendPermission({
    account,
    spender,
    token,
    chainId: BASE_CHAIN_ID,
    allowance: BigInt(allowance),
    periodInDays: 1,
    // The server accepts at most 366 days; the SDK default is 'forever'.
    end: new Date(Date.now() + 365 * 24 * 3600 * 1000),
    provider: provider(),
  });
  return api('/v1/permissions', { method: 'POST', body: { permission: signed.permission, signature: signed.signature } });
}

/**
 * Revokes a spend permission on chain from the user's own Base Account (a wallet popup; the user pays gas).
 * After this the Spend Permission Manager refuses every spend, so Holdtil can't move any stock.
 */
export async function revokePermission(p) {
  await ensureBase(provider());
  const permission = {
    account: p.account, spender: p.spender, token: p.token, allowance: String(p.allowance),
    period: Number(p.period), start: Number(p.start), end: Number(p.end), salt: String(p.salt), extraData: p.extraData ?? '0x',
  };
  return requestRevoke({ provider: provider(), permission: { chainId: BASE_CHAIN_ID, signature: '0x', permission } });
}
