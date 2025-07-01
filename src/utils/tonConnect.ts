import { TonConnectUI } from '@tonconnect/ui-react';

interface SendTransactionParams {
  validUntil: number;
  messages: Array<{
    address: string;
    amount: string;
    payload?: string;
    bounce?: boolean;
  }>;
}

/**
 * Sends transaction with timeout to handle Telegram Wallet hanging issue
 * @param tonConnectUI - TonConnect UI instance
 * @param transaction - Transaction parameters
 * @param timeoutMs - Timeout in milliseconds (default: 10000)
 * @returns Promise that resolves when transaction is sent or times out
 */
export const sendTransactionWithTimeout = async (
  tonConnectUI: TonConnectUI,
  transaction: SendTransactionParams,
  timeoutMs: number = 10000
): Promise<any> => {
  console.log('Sending transaction to wallet...', transaction);
  
  // Create a timeout promise that rejects after specified time
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Transaction timeout')), timeoutMs);
  });
  
  try {
    // Race between sendTransaction and timeout
    const result = await Promise.race([
      tonConnectUI.sendTransaction(transaction),
      timeoutPromise
    ]);
    console.log('Transaction sent:', result);
    return result;
  } catch (timeoutError) {
    // If timeout occurs, assume transaction was sent (common Telegram wallet issue)
    console.log('Transaction timeout, but likely sent');
    throw timeoutError; // Re-throw so caller can handle timeout
  }
}; 