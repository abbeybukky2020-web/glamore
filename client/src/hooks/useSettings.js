import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '../api/endpoints';
import { DEFAULT_SETTINGS } from '../lib/constants';

/** Public store settings with sensible defaults while loading. */
export function useSettings() {
  const query = useQuery({
    queryKey: ['settings'],
    queryFn: settingsApi.get,
    staleTime: 5 * 60 * 1000,
    placeholderData: DEFAULT_SETTINGS,
  });
  return { settings: { ...DEFAULT_SETTINGS, ...(query.data || {}) }, isLoading: query.isLoading };
}

export default useSettings;
