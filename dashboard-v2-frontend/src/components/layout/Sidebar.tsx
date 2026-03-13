import { } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  TrendingUp,
  Lightbulb,
  GitCompare,
  Settings,
  HelpCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'

interface SidebarProps {
  collapsed?: boolean
  onToggle?: () => void
}

export function Sidebar({ collapsed = false, onToggle }: SidebarProps) {
  const location = useLocation()

  const navigationItems = [
    {
      title: 'Dashboard',
      href: '/',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      title: 'Previsões',
      href: '/predictions',
      icon: TrendingUp,
      badge: 'IA',
    },
    {
      title: 'Recomendações',
      href: '/recommendations',
      icon: Lightbulb,
      badge: 'Novo',
    },
    {
      title: 'Comparação V1 vs V2',
      href: '/comparison',
      icon: GitCompare,
      badge: null,
    },
  ]

  const secondaryItems = [
    {
      title: 'Configurações',
      href: '/settings',
      icon: Settings,
    },
    {
      title: 'Ajuda',
      href: '/help',
      icon: HelpCircle,
    },
  ]

  const isActive = (href: string) => location.pathname === href

  return (
    <div
      className={cn(
        'flex flex-col border-r bg-background transition-all duration-300 ease-in-out',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Header */}
      <div className="flex h-16 items-center border-b px-4">
        {!collapsed && (
          <div className="flex items-center space-x-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <LayoutDashboard className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Sales V2</h2>
              <p className="text-xs text-muted-foreground">MCP Powered</p>
            </div>
          </div>
        )}

        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "ml-auto h-8 w-8",
            collapsed && "mx-auto"
          )}
          onClick={onToggle}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 space-y-2 p-4">
        <div className="space-y-1">
          {navigationItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)

            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
                  active && 'bg-accent text-accent-foreground',
                  collapsed && 'justify-center px-2'
                )}
              >
                <Icon className={cn('h-4 w-4', !collapsed && 'mr-3')} />
                {!collapsed && (
                  <>
                    <span className="flex-1">{item.title}</span>
                    {item.badge && (
                      <Badge variant="secondary" className="text-xs">
                        {item.badge}
                      </Badge>
                    )}
                  </>
                )}
                {collapsed && active && (
                  <div className="absolute left-12 rounded-md bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md">
                    {item.title}
                  </div>
                )}
              </Link>
            )
          })}
        </div>

        <Separator className="my-4" />

        {/* Secondary Navigation */}
        <div className="space-y-1">
          {secondaryItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)

            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
                  active && 'bg-accent text-accent-foreground',
                  collapsed && 'justify-center px-2'
                )}
              >
                <Icon className={cn('h-4 w-4', !collapsed && 'mr-3')} />
                {!collapsed && <span>{item.title}</span>}
                {collapsed && active && (
                  <div className="absolute left-12 rounded-md bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md">
                    {item.title}
                  </div>
                )}
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="border-t p-4">
          <div className="flex items-center space-x-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
              <span className="text-xs font-medium">V2</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Dashboard V2</p>
              <p className="text-xs text-muted-foreground">
                Powered by MCP + IA
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}