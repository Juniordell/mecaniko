import { BottomNav } from '@/components/layout/BottomNav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gunmetal text-offwhite pb-20">
      {children}
      <BottomNav />
    </div>
  )
}
