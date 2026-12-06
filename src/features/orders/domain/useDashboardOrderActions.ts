'use client'

import { useQuery } from '@tanstack/react-query'
import { manualOrderAvailabilityOptions } from '../api/manualOrderQueries'

export function useDashboardOrderActions() {
  const { data } = useQuery(manualOrderAvailabilityOptions())
  return {
    easyOrders:
      data?.status === 'ready' &&
      data.sourcePlatform === 'easyorders' &&
      data.sourceConnected,
    standalone:
      data?.status === 'ready' && data.sourcePlatform === 'standalone',
  }
}
