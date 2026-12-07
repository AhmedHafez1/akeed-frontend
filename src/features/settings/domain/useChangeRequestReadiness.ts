'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/query/keys'
import { fetchChangeRequestReadiness } from '@/features/settings/api/settingsApi'

/**
 * The change-request readiness the Message tab shows. Saving settings
 * invalidates it, since it depends on the selected languages and styles.
 */
export function useChangeRequestReadiness(enabled = true) {
  return useQuery({
    queryKey: queryKeys.settings.changeRequestReadiness(),
    queryFn: fetchChangeRequestReadiness,
    enabled,
  }).data
}
