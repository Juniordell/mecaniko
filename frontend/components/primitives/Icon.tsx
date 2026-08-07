'use client'

/**
 * The single icon source (redesign 2026-07-30). Wraps lucide-react with
 * the app's size/stroke conventions so every glyph shares one visual
 * language — replacing the 90+ per-file inline SVGs, the Design.Icon
 * factory, and every `×`/`‹`/`✓` text-glyph "icon".
 *
 * Usage: <Icon name="plus" size={14} />
 * - Decorative by default (aria-hidden). Pass aria-label to make one
 *   meaningful — but prefer labeling the surrounding button instead.
 * - Registry is curated on purpose: named imports keep the bundle
 *   tree-shaken (never import lucide's `icons` barrel). Add icons here
 *   as screens migrate; don't import lucide directly from pages.
 * - Brand glyphs (WhatsApp, Pix, …) stay bespoke components — lucide
 *   ships no trademarks. See WhatsAppStatusIcon.
 */

import type { ComponentProps } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Banknote,
  BarChart3,
  Bell,
  Calendar,
  Camera,
  Car,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Copy,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Filter,
  Flag,
  Inbox,
  Info,
  LayoutGrid,
  List,
  Loader2,
  LogOut,
  MessageCircle,
  MessageSquare,
  Mic,
  Minus,
  Moon,
  MoreHorizontal,
  Package,
  Paperclip,
  Pencil,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShoppingCart,
  SquareKanban,
  Star,
  Sun,
  Trash2,
  Upload,
  User,
  Users,
  Wrench,
  X,
  XCircle,
} from 'lucide-react'

const REGISTRY = {
  'alert-circle': AlertCircle,
  'alert-triangle': AlertTriangle,
  'arrow-left': ArrowLeft,
  banknote: Banknote,
  bell: Bell,
  calendar: Calendar,
  camera: Camera,
  car: Car,
  chart: BarChart3,
  check: Check,
  'check-check': CheckCheck,
  'check-circle': CheckCircle2,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  clipboard: ClipboardList,
  clock: Clock,
  copy: Copy,
  dollar: DollarSign,
  download: Download,
  'external-link': ExternalLink,
  eye: Eye,
  'eye-off': EyeOff,
  file: FileText,
  filter: Filter,
  flag: Flag,
  grid: LayoutGrid,
  inbox: Inbox,
  info: Info,
  kanban: SquareKanban,
  list: List,
  loader: Loader2,
  logout: LogOut,
  message: MessageSquare,
  'message-circle': MessageCircle,
  mic: Mic,
  minus: Minus,
  moon: Moon,
  more: MoreHorizontal,
  package: Package,
  paperclip: Paperclip,
  pencil: Pencil,
  phone: Phone,
  plus: Plus,
  printer: Printer,
  refresh: RefreshCw,
  search: Search,
  send: Send,
  settings: Settings,
  'shopping-cart': ShoppingCart,
  star: Star,
  sun: Sun,
  trash: Trash2,
  upload: Upload,
  user: User,
  users: Users,
  wrench: Wrench,
  x: X,
  'x-circle': XCircle,
} as const

export type IconName = keyof typeof REGISTRY

export type IconSize = 12 | 14 | 16 | 20 | 24 | 32

interface IconProps extends Omit<ComponentProps<typeof Plus>, 'size'> {
  name: IconName
  /** Token sizes only — matches the control-height scale. Default 16. */
  size?: IconSize
}

export function Icon({ name, size = 16, strokeWidth, ...rest }: IconProps) {
  const Cmp = REGISTRY[name]
  // Small glyphs need a relatively heavier stroke to stay legible.
  const stroke = strokeWidth ?? (size <= 14 ? 1.75 : 1.5)
  return <Cmp size={size} strokeWidth={stroke} aria-hidden="true" {...rest} />
}
