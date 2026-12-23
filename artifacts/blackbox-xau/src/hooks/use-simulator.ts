import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_CONFIG, TICK_MS } from "@/engine/constants";
import {
  closeManual,
  createInitialState,
  emergencyStop,
  logConfigChange,
  manualOrder,
  newsSpike,
  pause,
  start,
  step,
} from "@/engine/engine";
import type { Config, SimState, Side } from "@/engine/types";

export function useSimulator() {
  const [state, setState] = useState<SimState>(() => createInitialState());
  const [config, setConfigState] = useState<Config>(DEFAULT_CONFIG);
  const configRef = useRef(config);
  configRef.current = config;

  useEffect(() => {
    if (!state.running) return;
    const id = window.setInterval(() => {
      setState((s) => step(s, configRef.current));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [state.running]);

  const setConfig = useCallback(<K extends keyof Config>(key: K, value: Config[K], note?: string) => {
    setConfigState((c) => ({ ...c, [key]: value }));
    if (note) setState((s) => logConfigChange(s, note));
  }, []);

  const actions = {
    start: useCallback(() => setState((s) => start(s)), []),
    pause: useCallback(() => setState((s) => pause(s)), []),
    reset: useCallback(() => {
      setState(createInitialState());
    }, []),
    spike: useCallback(() => setState((s) => newsSpike(s)), []),
    emergency: useCallback(() => setState((s) => emergencyStop(s)), []),
    order: useCallback((side: Side, count = 1) => setState((s) => manualOrder(s, configRef.current, side, count)), []),
    close: useCallback(() => setState((s) => closeManual(s, configRef.current)), []),
  };

  return { state, config, setConfig, actions };
}
