import { useEffect, useState } from 'react';
import { getAppConfig } from '../services/api';

// Server settings the UI adapts to (GET /api/config), fetched once per page load.
let cached = null;
let pending = null;

const loadConfig = () => {
  if (!pending) {
    pending = getAppConfig()
      .then((response) => {
        cached = response.data.config;
        return cached;
      })
      .catch(() => {
        pending = null; // try again next time
        return null;
      });
  }
  return pending;
};

export const useAppConfig = () => {
  const [config, setConfig] = useState(cached);

  useEffect(() => {
    if (cached) return undefined;
    let active = true;
    loadConfig().then((value) => {
      if (active && value) setConfig(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return config;
};

export default useAppConfig;
