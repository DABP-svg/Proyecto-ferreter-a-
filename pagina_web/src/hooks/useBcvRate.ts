import { useCallback, useEffect, useState } from 'react';

const BCV_STORAGE_KEY = 'ferrecastor_bcv_rate_v1';
const DEFAULT_BCV_RATE = 54.8;

interface BcvState {
  rate: number;
  updatedAt: string;
  source: 'oficial' | 'manual' | 'respaldo';
}

function loadStoredBcv(): BcvState {
  try {
    const raw = localStorage.getItem(BCV_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BcvState;
      if (typeof parsed.rate === 'number' && parsed.rate > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    rate: DEFAULT_BCV_RATE,
    updatedAt: new Date().toISOString().slice(0, 10),
    source: 'respaldo',
  };
}

export function useBcvRate() {
  const [bcv, setBcv] = useState<BcvState>(() => loadStoredBcv());
  const [loading, setLoading] = useState(false);

  const persist = (next: BcvState) => {
    setBcv(next);
    try {
      localStorage.setItem(BCV_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  };

  const refreshFromBcv = useCallback(async () => {
    setLoading(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const data = (await res.json()) as {
          promedio?: number;
          fechaActualizacion?: string;
        };
        if (typeof data.promedio === 'number' && data.promedio > 0) {
          persist({
            rate: Number(data.promedio.toFixed(2)),
            updatedAt: data.fechaActualizacion
              ? data.fechaActualizacion.slice(0, 10)
              : new Date().toISOString().slice(0, 10),
            source: 'oficial',
          });
        }
      }
    } catch {
      // Keep stored or fallback rate silently when offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshFromBcv();
  }, [refreshFromBcv]);

  const setManualRate = (nextRate: number) => {
    if (!(nextRate > 0)) return;
    persist({
      rate: Number(nextRate.toFixed(2)),
      updatedAt: new Date().toISOString().slice(0, 10),
      source: 'manual',
    });
  };

  const formatBs = (usd: number) =>
    `Bs. ${(usd * bcv.rate).toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return {
    bcvRate: bcv.rate,
    bcvUpdatedAt: bcv.updatedAt,
    bcvSource: bcv.source,
    bcvLoading: loading,
    refreshFromBcv,
    setManualRate,
    formatBs,
  };
}
