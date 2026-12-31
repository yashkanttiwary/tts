import { useEffect, useRef, useCallback } from 'react';
import { WORKER_CODE } from '../workers/workerBlob';

interface PendingRpc {
  resolve: (value: any) => void;
  reject: (err: Error) => void;
  timer: number;
}

const DEFAULT_RPC_TIMEOUT_MS = 30000;

/**
 * Manages the lifecycle of the inline audio/text Web Worker and provides a
 * timeout-guarded RPC helper that rejects pending promises on crash or unmount.
 */
export const useAudioWorker = () => {
  const workerRef = useRef<Worker | null>(null);
  const pendingRef = useRef<Map<string, PendingRpc>>(new Map());
  const seqRef = useRef<number>(0);

  useEffect(() => {
    const blob = new Blob([WORKER_CODE], { type: 'application/javascript' });
    const blobUrl = URL.createObjectURL(blob);
    const worker = new Worker(blobUrl);
    workerRef.current = worker;

    const handleMessage = (e: MessageEvent) => {
      const id = e.data?.id;
      if (!id) return;
      const pending = pendingRef.current.get(id);
      if (!pending) return;
      pendingRef.current.delete(id);
      window.clearTimeout(pending.timer);
      if (e.data?.type === 'ERROR') {
        pending.reject(new Error(e.data?.payload || 'Audio worker error.'));
      } else {
        pending.resolve(e.data?.payload);
      }
    };

    const handleError = (event: ErrorEvent) => {
      const err = new Error(event.message || 'Audio worker encountered an error.');
      pendingRef.current.forEach((pending) => {
        window.clearTimeout(pending.timer);
        pending.reject(err);
      });
      pendingRef.current.clear();
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);

    return () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      worker.terminate();
      workerRef.current = null;
      URL.revokeObjectURL(blobUrl);
      const cancelErr = new Error('Audio worker terminated.');
      pendingRef.current.forEach((pending) => {
        window.clearTimeout(pending.timer);
        pending.reject(cancelErr);
      });
      pendingRef.current.clear();
    };
  }, []);

  const workerRpc = useCallback(
    (
      type: string,
      payload: any,
      transfer?: Transferable[],
      timeoutMs: number = DEFAULT_RPC_TIMEOUT_MS
    ): Promise<any> => {
      return new Promise((resolve, reject) => {
        const worker = workerRef.current;
        if (!worker) {
          reject(new Error('Audio worker not initialized.'));
          return;
        }

        seqRef.current += 1;
        const id = `rpc_${Date.now()}_${seqRef.current}`;

        const timer = window.setTimeout(() => {
          const pending = pendingRef.current.get(id);
          if (pending) {
            pendingRef.current.delete(id);
            pending.reject(new Error(`Audio worker timed out while handling ${type}.`));
          }
        }, timeoutMs);

        pendingRef.current.set(id, { resolve, reject, timer });

        try {
          worker.postMessage({ type, payload, id }, transfer || []);
        } catch (err: any) {
          window.clearTimeout(timer);
          pendingRef.current.delete(id);
          reject(err instanceof Error ? err : new Error(String(err)));
        }
      });
    },
    []
  );

  return { workerRpc };
};
