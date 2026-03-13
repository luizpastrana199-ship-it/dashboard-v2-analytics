import React from 'react'
import { Link } from 'react-router-dom'
import {
  Sun,
  Moon,
  RefreshCw,
  ExternalLink,
  Bell,
  Search,
  User
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { theme } from '@/lib/utils'
import { MCPStatusIndicator } from '@/components/MCP/MCPStatus'

interface HeaderProps {
  sidebarCollapsed?: boolean
}

export function Header({ }: HeaderProps) {
  const [isDark, setIsDark] = React.useState(() => theme.isDark())
  const [isRefreshing, setIsRefreshing] = React.useState(false)

  const toggleTheme = () => {
    theme.toggle()
    setIsDark(theme.isDark())
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      // Simulate refresh delay
      await new Promise(resolve => setTimeout(resolve, 1000))
      window.location.reload()
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <header className="flex h-16 items-center border-b bg-background px-6">
      <div className="flex flex-1 items-center justify-between">
        {/* Left section - Search */}
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar deals, clientes..."
              className="h-9 w-64 rounded-md border border-input bg-background pl-10 pr-3 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
        </div>

        {/* Right section - Actions */}
        <div className="flex items-center space-x-2">
          {/* Notifications */}
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-4 w-4" />
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs"
            >
              3
            </Badge>
          </Button>

          <Separator orientation="vertical" className="h-6" />

          {/* MCP Status */}
          <div className="flex items-center space-x-2">
            <MCPStatusIndicator />
            <span className="text-xs text-muted-foreground">MCP</span>
          </div>

          <Separator orientation="vertical" className="h-6" />

          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            title={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>

          {/* Refresh */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleRefresh}
            disabled={isRefreshing}
            title="Atualizar dados"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>

          {/* V1 Comparison Link */}
          <Button variant="outline" size="sm" asChild>
            <Link to="/comparison" className="flex items-center space-x-1">
              <ExternalLink className="h-3 w-3" />
              <span>V1 vs V2</span>
            </Link>
          </Button>

          <Separator orientation="vertical" className="h-6" />

          {/* User Menu */}
          <Button variant="ghost" size="icon">
            <User className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  )
}