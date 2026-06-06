/** @fileoverview Custom hook for all API calls with loading/error/data state */
import { useState, useCallback } from 'react';
import axios from 'axios';
import BACKEND_URL from '../config/api.js';

const BASE_URL = `${BACKEND_URL}/api`;

const api = axios.create({ baseURL: BASE_URL, timeout: 30000 });


/**
 * Generic API hook — returns { data, loading, error, execute }
 * @param {string} method - HTTP method
 * @param {string} url - Endpoint path
 */
export function useApi(method, url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(async (body = null, params = null) => {
    setLoading(true);
    setError(null);
    try {
      const config = { method, url, params };
      if (body) config.data = body;
      const res = await api.request(config);
      setData(res.data);
      return res.data;
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Something went wrong';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, [method, url]);

  return { data, loading, error, execute };
}

// ── Named convenience exports ──────────────────────────────

export const apiPost = (url, body) => api.post(url, body).then(r => r.data);
export const apiGet = (url, params) => api.get(url, { params }).then(r => r.data);

export default api;
