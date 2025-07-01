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
): Promise<unknown> => {
  console.log('Sending transaction to wallet...', transaction);
  
  let isCompleted = false;
  let timeoutId: NodeJS.Timeout | undefined;
  
  // Create timeout promise that always rejects
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      if (!isCompleted) {
        isCompleted = true;
        console.log('Transaction timeout triggered');
        reject(new Error('Transaction timeout'));
      }
    }, timeoutMs);
  });
  
  // Wrap sendTransaction to mark completion
     const transactionPromise = tonConnectUI.sendTransaction(transaction).then((result) => {
     if (!isCompleted) {
       isCompleted = true;
       if (timeoutId) clearTimeout(timeoutId);
       console.log('Transaction sent:', result);
       return result;
     }
     return result;
   }).catch((error) => {
     if (!isCompleted) {
       isCompleted = true;
       if (timeoutId) clearTimeout(timeoutId);
     }
     throw error;
   });
  
  try {
    return await Promise.race([transactionPromise, timeoutPromise]);
    } catch (timeoutError) {
     isCompleted = true;
     if (timeoutId) clearTimeout(timeoutId);
     // If timeout occurs, assume transaction was sent (common Telegram wallet issue)
     console.log('Transaction timeout, but likely sent');
     throw timeoutError;
   }
}; 