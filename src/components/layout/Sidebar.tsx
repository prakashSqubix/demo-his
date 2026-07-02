import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useNavigationItems } from '@/hooks/useNavigationItems';
import { cn } from '@/lib/utils';
import {
  ChevronLeft,
  ChevronRight,
  Menu
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider
} from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import brandImage from '@/assets/brand.png';
import logoImage from '@/assets/logo.svg';

interface SidebarContentProps {
  collapsed?: boolean;
  setCollapsed?: (collapsed: boolean) => void;
  mobile?: boolean;
  onNavigate?: () => void;
}

const SidebarContent = ({ collapsed = false, setCollapsed, mobile = false, onNavigate }: SidebarContentProps) => {
  const location = useLocation();
  const menuItems = useNavigationItems();

  const filteredItems = menuItems.filter(item => item.show);

  return (
    <div className="flex flex-col h-full bg-card border-r border-border">
      <div className={cn("flex items-center border-b border-border transition-all duration-300", collapsed && !mobile ? "h-14 px-1 justify-center gap-1" : "h-14 px-4 justify-between")}>
        {collapsed && !mobile ? null : (
          <img
            src={brandImage}
            alt="Brand Logo"
            className="h-auto w-32 object-contain transition-all duration-300"
          />
        )}
        {!mobile && setCollapsed && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            className={cn("shrink-0", collapsed && !mobile ? "h-7 w-7" : "h-8 w-8")}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        )}
      </div>


      <ScrollArea className="flex-1 py-4">
        <nav className="grid gap-1 px-2">
          <TooltipProvider delayDuration={0}>
            {filteredItems.map((item, index) => {
              const isActive = location.pathname === item.path;
              const isCollapsed = collapsed && !mobile;

              if (isCollapsed) {
                return (
                  <Tooltip key={index}>
                    <TooltipTrigger asChild>
                      <NavLink
                        to={item.path}
                        onClick={onNavigate}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                          isActive ? "bg-primary/10 text-primary" : "text-muted-foreground",
                          "justify-center px-2"
                        )}
                      >
                        <item.icon className={cn("h-4 w-4 flex-shrink-0", isActive && "text-primary")} />
                      </NavLink>
                    </TooltipTrigger>
                    <TooltipContent side="right" className="flex flex-col gap-1 z-[100]">
                      <p className="font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return (
                <NavLink
                  key={index}
                  to={item.path}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                    isActive ? "bg-primary/10 text-primary" : "text-muted-foreground"
                  )}
                >
                  <item.icon className={cn("h-4 w-4 flex-shrink-0", isActive && "text-primary")} />
                  <span>{item.title}</span>
                </NavLink>
              );
            })}
            {filteredItems.length === 0 && (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                No items found
              </div>
            )}
          </TooltipProvider>
        </nav>
      </ScrollArea>



    </div >
  );
};

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(() => {
    const saved = localStorage.getItem("sidebarCollapsed");
    return saved === "true";
  });

  useEffect(() => {
    localStorage.setItem("sidebarCollapsed", collapsed.toString());
  }, [collapsed]);

  return (
    <div
      className={cn(
        "hidden md:block h-full border-r border-border bg-card z-40 flex-shrink-0 transition-all duration-300",
        collapsed ? "w-16" : "w-64",
        className
      )}
    >
      <SidebarContent collapsed={collapsed} setCollapsed={setCollapsed} />
    </div>
  );
}

export function MobileSidebar() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-72">
        <SidebarContent mobile onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
