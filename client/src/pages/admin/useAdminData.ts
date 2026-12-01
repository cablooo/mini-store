import { useEffect, type DependencyList } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ApiError } from '../../api';
import { useAsync } from '../../lib/useAsync';

/** Like useAsync, but signs the admin out when the token is rejected. */
export function useAdminData<T>(loader: () => Promise<T>, deps: DependencyList) {
  const { logout } = useOutletContext<{ logout: () => void }>();
  const result = useAsync(loader, deps);
  useEffect(() => {
    if (result.error instanceof ApiError && result.error.status === 401) logout();
  }, [result.error, logout]);
  return result;
}
