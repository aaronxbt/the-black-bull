/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ArcadeGameResult {
  id: string;
  playerName: string;
  score: number;
  coins: number;
  level: number;
  timestamp: number;
}

export interface WalletCheckResult {
  address: string;
  balance: number;
  formattedBalance: string;
  tier: string;
  heliusUsed: boolean;
  onChainUsed?: boolean;
}
