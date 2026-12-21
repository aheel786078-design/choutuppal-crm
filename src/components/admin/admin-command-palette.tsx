'use client'

import React from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from '@/components/ui/command'
import { useAdminUI } from '@/components/admin/admin-ui-context'
import {
  LayoutDashboard,
  Store,
  CheckSquare,
  Landmark,
  Sparkles,
  Flame,
  Globe2,
  Users,
  Newspaper,
  Clapperboard,
  Image as ImageIcon,
  Radio,
  MessageSquare,
  Contact,
  Kanban,
  GitBranch,
  Send,
  Settings,
  Activity,
  PlusCircle,
  FileCheck,
  ShieldCheck,
  Search,
  Workflow,
  Zap,
  BarChart3,
  FileText,
  Bot,
} from 'lucide-react'

interface NavCommand {
  label: string
  href: string
  keywords: string[]
  icon: React.ComponentType<{ className?: string }>
  group: string
}

const ADMIN_COMMAND_ROUTES: NavCommand[] = [
  // Overview
  { label: 'Admin Dashboard Overview', href: '/admin/dashboard', keywords: ['analytics', 'metrics', 'stats', 'home', 'revenue'], icon: LayoutDashboard, group: 'Overview' },
  { label: 'System Health & Diagnostics', href: '/admin/health', keywords: ['status', 'memory', 'uptime', 'logs', 'check'], icon: Activity, group: 'Overview' },
  { label: 'Audit Logs & Governance', href: '/admin/audit-logs', keywords: ['audit', 'logs', 'security', 'governance', 'compliance', 'history'], icon: ShieldCheck, group: 'Overview' },

  // Directory & Listings
  { label: 'Listings & Businesses', href: '/admin/listings', keywords: ['stores', 'shops', 'vendors', 'directory', 'bulk'], icon: Store, group: 'Business Directory' },
  { label: 'Approval Queue', href: '/admin/approvals', keywords: ['review', 'pending', 'moderate', 'verify'], icon: CheckSquare, group: 'Business Directory' },
  { label: 'Government & Emergency Directory', href: '/admin/government-contacts', keywords: ['police', 'mro', 'collector', 'hospital', 'official'], icon: Landmark, group: 'Business Directory' },

  // Network & Monetization
  { label: 'Franchise Network', href: '/admin/franchise', keywords: ['tenants', 'territories', 'zones', 'mandal'], icon: Globe2, group: 'Network & Billing' },
  { label: 'Franchise Staff & Roles', href: '/admin/staff', keywords: ['rbac', 'users', 'permissions', 'team', 'employees'], icon: Users, group: 'Network & Billing' },
  { label: 'Monetization & Plans', href: '/admin/monetization', keywords: ['pricing', 'subscriptions', 'billing', 'payments'], icon: Sparkles, group: 'Network & Billing' },

  // Website Content
  { label: 'Stories & Offers', href: '/admin/stories-offers', keywords: ['promotions', 'deals', 'expiry'], icon: Flame, group: 'Website Content' },
  { label: 'News & Blog CMS', href: '/admin/news', keywords: ['articles', 'wordpress', 'blog', 'posts'], icon: Newspaper, group: 'Website Content' },
  { label: 'Video Shorts (Reels)', href: '/admin/shorts', keywords: ['videos', 'reels', 'instagram'], icon: Clapperboard, group: 'Website Content' },
  { label: 'Banners & Hero Media', href: '/admin/banners', keywords: ['carousel', 'sliders', 'images'], icon: ImageIcon, group: 'Website Content' },
  { label: 'Ticker Bar Notices', href: '/admin/ticker', keywords: ['headline', 'marquee', 'alert'], icon: Radio, group: 'Website Content' },
  { label: 'Admin, Instagram & R2 Settings', href: '/admin/settings', keywords: ['config', 'storage', 'instagram', 'credentials'], icon: Settings, group: 'Website Content' },

  // Workspace Switch
  { label: 'Open WhatsApp CRM Workspace', href: '/crm/dashboard', keywords: ['crm', 'whatsapp', 'inbox', 'leads', 'switch'], icon: Bot, group: 'Switch Workspace' },
]

const CRM_COMMAND_ROUTES: NavCommand[] = [
  { label: 'CRM Dashboard', href: '/crm/dashboard', keywords: ['crm', 'overview', 'home'], icon: LayoutDashboard, group: 'CRM Overview' },
  { label: 'Analytics & Lead Scoring', href: '/crm/analytics', keywords: ['analytics', 'hot', 'warm', 'cold', 'score', 'funnel'], icon: BarChart3, group: 'CRM Overview' },
  { label: 'WhatsApp Live Inbox', href: '/crm/inbox', keywords: ['chat', 'messages', 'whatsapp', 'support'], icon: MessageSquare, group: 'Messaging & Leads' },
  { label: 'Contacts & Segments', href: '/crm/contacts', keywords: ['customers', 'clients', 'crm', 'leads', 'csv'], icon: Contact, group: 'Messaging & Leads' },
  { label: 'Sales Pipelines (Kanban)', href: '/crm/pipelines', keywords: ['deals', 'funnel', 'sales', 'kanban'], icon: Kanban, group: 'Messaging & Leads' },
  { label: 'Follow-ups & Call Tasks', href: '/crm/tasks', keywords: ['tasks', 'reminders', 'calls', 'followup', 'schedule'], icon: CheckSquare, group: 'Messaging & Leads' },
  { label: 'Interactive Flows Builder', href: '/crm/flows', keywords: ['flows', 'canvas', 'builder', 'nodes', 'whatsapp'], icon: Workflow, group: 'Automation' },
  { label: 'Automation Rules', href: '/crm/automations', keywords: ['automations', 'rules', 'triggers', 'auto-reply'], icon: Zap, group: 'Automation' },
  { label: 'Quick Reply Templates', href: '/crm/templates', keywords: ['templates', 'canned', 'replies', 'snippets'], icon: FileText, group: 'Automation' },
  { label: 'Broadcast Campaigns', href: '/crm/broadcasts', keywords: ['bulk messaging', 'marketing', 'announcements'], icon: Send, group: 'Automation' },
  { label: 'CRM & WhatsApp API Settings', href: '/crm/settings', keywords: ['whatsapp', 'token', 'webhook', 'scoring'], icon: Settings, group: 'Configuration' },
  { label: 'Switch to Admin Portal', href: '/admin/dashboard', keywords: ['admin', 'website', 'listings', 'switch'], icon: ShieldCheck, group: 'Switch Workspace' },
]

export function AdminCommandPalette() {
  const router = useRouter()
  const pathname = usePathname()
  const isCrm = pathname?.startsWith('/crm')
  const COMMAND_ROUTES = isCrm ? CRM_COMMAND_ROUTES : ADMIN_COMMAND_ROUTES
  const { isCommandPaletteOpen, setCommandPaletteOpen } = useAdminUI()

  const handleSelect = (href: string) => {
    setCommandPaletteOpen(false)
    router.push(href)
  }

  return (
    <CommandDialog
      open={isCommandPaletteOpen}
      onOpenChange={setCommandPaletteOpen}
      title="Admin Command Palette"
      description="Quick search and keyboard navigation for all Choutuppal Franchise CRM modules"
      className="bg-white border border-slate-200 text-slate-900 max-w-xl w-full shadow-2xl rounded-2xl overflow-hidden"
    >
      <div className="flex items-center px-3 border-b border-slate-200">
        <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
        <CommandInput
          placeholder="Type a page, tool, or keyword (or press Esc)..."
          className="h-12 bg-transparent text-slate-900 placeholder:text-slate-500 text-sm focus:outline-none"
        />
        <kbd className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
          ESC
        </kbd>
      </div>

      <CommandList className="max-h-80 overflow-y-auto p-2 text-xs">
        <CommandEmpty className="py-8 text-center text-slate-500">
          <div className="flex flex-col items-center gap-2">
            <Search className="w-8 h-8 text-slate-400 stroke-[1.5]" />
            <p className="font-medium text-slate-800">No matching admin modules or actions</p>
            <p className="text-[11px] text-slate-500">Try searching for &quot;contacts&quot;, &quot;health&quot;, &quot;staff&quot;, or &quot;listings&quot;</p>
          </div>
        </CommandEmpty>

        {/* Quick Actions Group */}
        <CommandGroup heading="Quick Actions" className="text-slate-500 font-semibold px-2 py-1 text-[11px] uppercase tracking-wider">
          <CommandItem
            onSelect={() => handleSelect('/admin/contacts')}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
          >
            <PlusCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-slate-900">Go to Contacts Console</span>
              <span className="text-[10px] text-slate-500 ml-2">Open lead capture, CSV import, and duplicate management</span>
            </div>
            <kbd className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">↵ Enter</kbd>
          </CommandItem>

          <CommandItem
            onSelect={() => handleSelect('/admin/approvals')}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
          >
            <FileCheck className="w-4 h-4 text-amber-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-slate-900">Review Pending Approvals</span>
              <span className="text-[10px] text-slate-500 ml-2">Moderate pending business submissions in review queue</span>
            </div>
            <kbd className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">↵ Enter</kbd>
          </CommandItem>

          <CommandItem
            onSelect={() => handleSelect('/admin/listings')}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
          >
            <Store className="w-4 h-4 text-purple-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-slate-900">Manage Business Directory</span>
              <span className="text-[10px] text-slate-500 ml-2">Open listings table, safe bulk actions, and categories</span>
            </div>
            <kbd className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">↵ Enter</kbd>
          </CommandItem>

          <CommandItem
            onSelect={() => handleSelect('/admin/health')}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-slate-900">Inspect System Health &amp; Security</span>
              <span className="text-[10px] text-slate-500 ml-2">View diagnostic checks, uptime, and store hash</span>
            </div>
            <kbd className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">↵ Enter</kbd>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator className="my-1 border-slate-200" />

        {/* Navigation Groups */}
        {['Overview', 'Business Directory', 'CRM & Messaging', 'Automation & Network', 'Website Content'].map((grp) => {
          const groupRoutes = COMMAND_ROUTES.filter((r) => r.group === grp)
          return (
            <CommandGroup key={grp} heading={grp} className="text-slate-500 font-semibold px-2 py-1 text-[11px] uppercase tracking-wider">
              {groupRoutes.map((route) => {
                const Icon = route.icon
                return (
                  <CommandItem
                    key={route.href}
                    value={`${route.label} ${route.keywords.join(' ')}`}
                    onSelect={() => handleSelect(route.href)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 text-slate-500 shrink-0" />
                      <span className="font-medium truncate">{route.label}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">{route.href}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          )
        })}
      </CommandList>

      <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span>Navigate with <kbd className="font-mono text-slate-700 font-semibold">↑</kbd> <kbd className="font-mono text-slate-700 font-semibold">↓</kbd></span>
          <span>Select with <kbd className="font-mono text-slate-700 font-semibold">↵</kbd></span>
        </div>
        <span className="text-emerald-700 font-semibold">Choutuppal Admin Palette</span>
      </div>
    </CommandDialog>
  )
}
