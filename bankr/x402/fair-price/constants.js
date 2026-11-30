// Addresses and settings for the fair-price check. Same values as server/src/config/addresses.js and
// server/src/config/executor.js (official sources are linked there); test/sync.test.js fails on any difference.
export const USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
export const AERO_CL_QUOTER = '0x514c8B5f54112481E28028F1166Bd78501089259';

export const STOCKS = Object.freeze({
  NVDAc: Object.freeze({
    symbol: 'NVDAc',
    address: '0xb20000000000000000000078ee7ce2fE4908108C',
    feed: '0x04689a41629776563E6822F76f2e57D148d28513',
    feedName: 'Chainlink "Coinbase NVDA" (24/5)',
    pool: Object.freeze({ address: '0x853F5f1B92b16714Fe6CDA67CAad0856B83C7ab9', tickSpacing: 10, venue: 'Aerodrome Slipstream' }),
  }),
  AAPLc: Object.freeze({
    symbol: 'AAPLc',
    address: '0xb200000000000000000000C2e324d24d7eEcd1fb',
    feed: '0x787f13dEa48Db0897CbCDD985de77809D837F988',
    feedName: 'Chainlink "Coinbase AAPL" (24/5)',
    pool: Object.freeze({ address: '0xA3b1E3f9747065e2073722Ff4c9027d3eA4994F0', tickSpacing: 10, venue: 'Aerodrome Slipstream' }),
  }),
  TSLAc: Object.freeze({
    symbol: 'TSLAc',
    address: '0xb2000000000000000000001e800a7f5189430cD0',
    feed: '0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4',
    feedName: 'Chainlink "Coinbase TSLA" (24/5)',
    pool: Object.freeze({ address: '0x469337fDcc5E8f38e2E4B670B04F57865D13a7BB', tickSpacing: 10, venue: 'Aerodrome Slipstream' }),
  }),
  METAc: Object.freeze({
    symbol: 'METAc',
    address: '0xb2000000000000000000008bC8786B856E61707C',
    feed: '0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D',
    feedName: 'Chainlink "Coinbase META" (24/5)',
    pool: Object.freeze({ address: '0xEAF57753BC382E0324a1D43F72E7027705a2273E', tickSpacing: 10, venue: 'Aerodrome Slipstream' }),
  }),
  GOOGLc: Object.freeze({
    symbol: 'GOOGLc',
    address: '0xb2000000000000000000002D0BA3164cc74f58B7',
    feed: '0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2',
    feedName: 'Chainlink "Coinbase GOOGL" (24/5)',
    pool: Object.freeze({ address: '0xB1987CAD1682841b4b641d50E520777eC5Ab5542', tickSpacing: 10, venue: 'Aerodrome Slipstream' }),
  }),
  MSFTc: Object.freeze({
    symbol: 'MSFTc',
    address: '0xB200000000000000000000Ab99cFa739E253872B',
    feed: '0xeB10A6c9aa7E537aEd766C08c35Dae35B321b18c',
    feedName: 'Chainlink "Coinbase MSFT" (24/5)',
    pool: Object.freeze({ address: '0x7103eB3c9590d1281f7dc03b2A9EE27C39dF5D54', tickSpacing: 10, venue: 'Aerodrome Slipstream' }),
  }),
});

// Holdtil's own refill settings (server/src/config/executor.js).
export const RULE = Object.freeze({
  maxPriceAgeSec: 3600n,
  maxFutureSkewSec: 30n,
  maxGapBps: 100n,
  slippageBps: 50n,
  bufferBps: 50n,
});

export const feedAbi = [
  { type: 'function', name: 'decimals', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint8' }] },
  {
    type: 'function',
    name: 'latestRoundData',
    stateMutability: 'view',
    inputs: [],
    outputs: [
      { name: 'roundId', type: 'uint80' },
      { name: 'answer', type: 'int256' },
      { name: 'startedAt', type: 'uint256' },
      { name: 'updatedAt', type: 'uint256' },
      { name: 'answeredInRound', type: 'uint80' },
    ],
  },
];

export const erc20DecimalsAbi = [{ type: 'function', name: 'decimals', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint8' }] }];

export const quoterAbi = [
  {
    type: 'function',
    name: 'quoteExactInputSingle',
    stateMutability: 'nonpayable',
    inputs: [
      {
        name: 'params',
        type: 'tuple',
        components: [
          { name: 'tokenIn', type: 'address' },
          { name: 'tokenOut', type: 'address' },
          { name: 'amountIn', type: 'uint256' },
          { name: 'tickSpacing', type: 'int24' },
          { name: 'sqrtPriceLimitX96', type: 'uint160' },
        ],
      },
    ],
    outputs: [
      { name: 'amountOut', type: 'uint256' },
      { name: 'sqrtPriceX96After', type: 'uint160' },
      { name: 'initializedTicksCrossed', type: 'uint32' },
      { name: 'gasEstimate', type: 'uint256' },
    ],
  },
];
