import { CollectionSkeleton } from '@/components/primitives/Collection'

export default function Loading() {
  return <CollectionSkeleton maxWidth="max-w-6xl" cols={5} metricCount={3} />
}
