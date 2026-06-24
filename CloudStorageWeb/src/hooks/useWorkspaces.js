/**
 * hooks/useWorkspaces.js
 * React hook for workspace data fetching.
 * Automatically includes JWT via the axios interceptor.
 */
import { useState, useEffect, useCallback } from 'react';
import { workspacesApi } from '../api/workspaces.js';

export function useWorkspaces() {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);

  const fetchWorkspaces = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await workspacesApi.getAll();
      setWorkspaces(res.data?.data ?? res.data ?? []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load workspaces');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchWorkspaces(); }, [fetchWorkspaces]);

  return { workspaces, loading, error, refetch: fetchWorkspaces };
}
