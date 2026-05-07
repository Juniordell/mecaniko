import { SkeletonBoard } from '@/components/primitives/Skeleton'

export default function Loading() {
  return (
    <div className="board-wrap">
      <div className="board-hero">
        <div className="board-hero__title-row">
          <h1>Workflow</h1>
        </div>
      </div>
      <SkeletonBoard />
    </div>
  )
}
