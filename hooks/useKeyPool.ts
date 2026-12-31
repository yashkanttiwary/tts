import { useState, useRef, useCallback } from 'react';
import { KeyErrorInfo, KeyPoolController, KeyProvider } from '../services/geminiService';

const RATE_WINDOW_MS = 60000;

interface UseKeyPoolOptions {
  initialKeys: string[];
  initialRemember: boolean;
  rpmLimit: number;
  storageKeys: {
    API_KEYS: string;
    API_KEYS_SESSION: string;
    REMEMBER_KEYS: string;
  };
  onActiveKeyIndexChange?: (index: number | null) => void;
}

export const useKeyPool = ({
  initialKeys,
  initialRemember,
  rpmLimit,
  storageKeys,
  onActiveKeyIndexChange,
}: UseKeyPoolOptions) => {
  const [apiKeys, setApiKeys] = useState<string[]>(initialKeys);
  const [rememberKeys, setRememberKeys] = useState<boolean>(initialRemember);

  const apiKeysRef = useRef<string[]>(initialKeys);
  const requestHistoryRef = useRef<Record<string, number[]>>({});
  const modelCooldownRef = useRef<
    Record<string, { until: number; reason: 'rate_limit' | 'daily_quota' | 'transient' }>
  >({});
  const invalidKeysRef = useRef<Record<string, number>>({});
  const lastPickedKeyIndexRef = useRef<number>(-1);
  const activeKeyRef = useRef<string | null>(null);

  const getCooldownKey = (key: string, modelId?: string) => `${modelId || '*'}::${key}`;

  const resetKeyHealth = useCallback(() => {
    requestHistoryRef.current = {};
    modelCooldownRef.current = {};
    invalidKeysRef.current = {};
    lastPickedKeyIndexRef.current = -1;
  }, []);

  const saveApiKeys = useCallback(
    (keys: string[], rememberInBrowser: boolean) => {
      setApiKeys(keys);
      apiKeysRef.current = keys;
      resetKeyHealth();
      setRememberKeys(rememberInBrowser);
      try {
        localStorage.setItem(storageKeys.REMEMBER_KEYS, String(rememberInBrowser));
        if (rememberInBrowser) {
          localStorage.setItem(storageKeys.API_KEYS, JSON.stringify(keys));
          sessionStorage.removeItem(storageKeys.API_KEYS_SESSION);
        } else {
          sessionStorage.setItem(storageKeys.API_KEYS_SESSION, JSON.stringify(keys));
          localStorage.removeItem(storageKeys.API_KEYS);
        }
      } catch {
        // ignore storage access issues
      }
    },
    [resetKeyHealth, storageKeys]
  );

  const disconnectApiKeys = useCallback(() => {
    setApiKeys([]);
    apiKeysRef.current = [];
    resetKeyHealth();
    try {
      localStorage.removeItem(storageKeys.API_KEYS);
      sessionStorage.removeItem(storageKeys.API_KEYS_SESSION);
    } catch {
      // ignore storage access issues
    }
  }, [resetKeyHealth, storageKeys]);

  // Pure read helper — never mutates requestHistoryRef or modelCooldownRef during status evaluation
  const getKeyStatus = useCallback(
    (key: string, index: number, now: number, modelId?: string) => {
      const rawHistory = requestHistoryRef.current[key] || [];
      const history = rawHistory.filter((timestamp) => now - timestamp < RATE_WINDOW_MS);
      const count = history.length;

      let rpmWait = 0;
      if (count >= rpmLimit) {
        const oldestRequestTime = history[0];
        const timeSinceOldest = now - oldestRequestTime;
        rpmWait = Math.max(0, RATE_WINDOW_MS - timeSinceOldest + 1000);
      }

      const invalidUntil = invalidKeysRef.current[key] || 0;
      if (invalidUntil > now) {
        return {
          key,
          index,
          count,
          waitTime: invalidUntil - now,
          reason: 'invalid' as const,
        };
      }

      let cooldownWait = 0;
      let cooldownReason: 'rate_limit' | 'daily_quota' | 'transient' | null = null;
      const entries = [
        modelCooldownRef.current[getCooldownKey(key, '*')],
        ...(modelId ? [modelCooldownRef.current[getCooldownKey(key, modelId)]] : []),
      ];
      for (const entry of entries) {
        if (!entry || entry.until <= now) continue;
        const remaining = entry.until - now;
        if (remaining > cooldownWait) {
          cooldownWait = remaining;
          cooldownReason = entry.reason;
        }
      }

      const waitTime = Math.max(rpmWait, cooldownWait);
      const reason =
        cooldownWait >= rpmWait && cooldownReason
          ? cooldownReason
          : rpmWait > 0
          ? ('rpm' as const)
          : ('ready' as const);

      return { key, index, waitTime, count, reason };
    },
    [rpmLimit]
  );

  const getBestKey = useCallback(
    (modelId?: string) => {
      const keys = apiKeysRef.current;
      if (keys.length === 0) return null;

      const now = Date.now();
      const total = keys.length;
      const lastIdx = lastPickedKeyIndexRef.current;
      const statuses = keys.map((k, idx) => getKeyStatus(k, idx, now, modelId));

      const rank = (reason: string) => {
        if (reason === 'ready') return 0;
        if (reason === 'transient' || reason === 'rate_limit' || reason === 'rpm') return 1;
        if (reason === 'daily_quota') return 2;
        return 3;
      };

      const roundRobinDistance = (idx: number) => (idx - lastIdx - 1 + total) % total;

      statuses.sort((a, b) => {
        const readyA = a.waitTime === 0 ? 0 : 1;
        const readyB = b.waitTime === 0 ? 0 : 1;
        if (readyA !== readyB) return readyA - readyB;

        const rA = rank(a.reason);
        const rB = rank(b.reason);
        if (rA !== rB) return rA - rB;

        if (a.waitTime !== b.waitTime) return a.waitTime - b.waitTime;
        if (a.count !== b.count) return a.count - b.count;
        return roundRobinDistance(a.index) - roundRobinDistance(b.index);
      });

      return statuses[0];
    },
    [getKeyStatus]
  );

  const recordKeyUsage = useCallback((key: string) => {
    const now = Date.now();
    const prev = requestHistoryRef.current[key] || [];
    const pruned = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
    pruned.push(now);
    requestHistoryRef.current[key] = pruned;
  }, []);

  const reportKeyError = useCallback(
    (key: string, info: KeyErrorInfo, modelId?: string) => {
      if (!key) return;
      const now = Date.now();
      if (info.isInvalidKey || info.status === 401 || info.status === 403) {
        invalidKeysRef.current[key] = now + 60 * 60 * 1000;
        return;
      }
      if (info.isDailyQuota) {
        modelCooldownRef.current[getCooldownKey(key, modelId)] = {
          until: now + 30 * 60 * 1000,
          reason: 'daily_quota',
        };
        return;
      }
      if (info.status === 503) {
        modelCooldownRef.current[getCooldownKey(key, modelId)] = {
          until: now + 10 * 1000,
          reason: 'transient',
        };
        return;
      }
      const waitMs = Math.min(120 * 1000, Math.max(info.retryAfterMs ?? 20 * 1000, 5000));
      modelCooldownRef.current[getCooldownKey(key, modelId)] = {
        until: now + waitMs,
        reason: 'rate_limit',
      };
    },
    []
  );

  const reportKeySuccess = useCallback(
    (key: string, modelId?: string) => {
      if (!key) return;
      delete invalidKeysRef.current[key];
      delete modelCooldownRef.current[getCooldownKey(key, modelId)];
      delete modelCooldownRef.current[getCooldownKey(key, '*')];
      recordKeyUsage(key);
    },
    [recordKeyUsage]
  );

  const createKeyPoolController = useCallback(
    (defaultModelId?: string): KeyPoolController => ({
      getPoolSize: () => apiKeysRef.current.length,
      getKeyLabel: (key: string) => {
        const idx = apiKeysRef.current.indexOf(key);
        return idx !== -1 ? `Key ${idx + 1}/${apiKeysRef.current.length}` : 'Key';
      },
      getKey: (peek: boolean = false, modelId?: string) => {
        const keys = apiKeysRef.current;
        if (keys.length === 0) return '';
        const best = getBestKey(modelId || defaultModelId);
        if (!best) throw new Error('No API keys available.');

        if (!peek) {
          lastPickedKeyIndexRef.current = best.index;
          if (activeKeyRef.current !== best.key) {
            activeKeyRef.current = best.key;
            onActiveKeyIndexChange?.(best.index + 1);
          }
        }
        return best.key;
      },
      reportError: (key, info, modelId) => {
        if (!key) return;
        reportKeyError(key, info, modelId || defaultModelId);
      },
      reportSuccess: (key, modelId) => {
        if (!key) return;
        reportKeySuccess(key, modelId || defaultModelId);
      },
    }),
    [getBestKey, reportKeyError, reportKeySuccess, onActiveKeyIndexChange]
  );

  const getKeyProviderForUtility = useCallback(
    (modelId?: string): KeyProvider => {
      if (apiKeysRef.current.length === 0) return '';
      return createKeyPoolController(modelId);
    },
    [createKeyPoolController]
  );

  const skipActiveKey = useCallback(
    () => {
      const currentKey = activeKeyRef.current;
      if (!currentKey) return null;

      const now = Date.now();
      requestHistoryRef.current[currentKey] = [];
      for (let i = 0; i < rpmLimit + 1; i++) {
        requestHistoryRef.current[currentKey].push(now);
      }
      modelCooldownRef.current[getCooldownKey(currentKey, '*')] = {
        until: now + 60 * 1000,
        reason: 'rate_limit',
      };

      return apiKeysRef.current.indexOf(currentKey) + 1;
    },
    [rpmLimit]
  );

  return {
    apiKeys,
    apiKeysRef,
    rememberKeys,
    activeKeyRef,
    saveApiKeys,
    disconnectApiKeys,
    resetKeyHealth,
    getKeyStatus,
    getBestKey,
    recordKeyUsage,
    reportKeyError,
    reportKeySuccess,
    createKeyPoolController,
    getKeyProviderForUtility,
    skipActiveKey,
  };
};
