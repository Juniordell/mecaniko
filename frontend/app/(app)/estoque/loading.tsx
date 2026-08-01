import { CollectionSkeleton } from '@/components/primitives/Collection'

export default function Loading() {
  return <CollectionSkeleton maxWidth="max-w-6xl" metricCount={4} cols={6} />
}
