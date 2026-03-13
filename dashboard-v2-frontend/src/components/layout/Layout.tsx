import React from 'react'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { cn } from '@/lib/utils'

interface LayoutProps {
  children: React.ReactNode
}

export function Layout({ children }: LayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed)
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <Header sidebarCollapsed={sidebarCollapsed} />

        <main className="flex-1 overflow-auto">
          <div className={cn(
            "container mx-auto p-6 space-y-8",
            sidebarCollapsed && "max-w-none"
          )}>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}