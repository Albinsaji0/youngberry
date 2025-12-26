import { Home, Tag, Map, Bookmark, User } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const location = useLocation();

  const navItems = [
    { path: "/student/home", icon: Home, label: "Home" },
    { path: "/student/deals", icon: Tag, label: "Deals" },
    { path: "/student/map", icon: Map, label: "Map", isCenter: true },
    { path: "/student/favourites", icon: Bookmark, label: "My Stuff" },
    { path: "/student/profile", icon: User, label: "Profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50">
      <div className="flex justify-around items-center h-16 max-w-2xl mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || 
            (item.path === "/student/deals" && location.pathname.startsWith("/student/deals")) ||
            (item.path === "/student/map" && location.pathname.startsWith("/student/map"));
          
          // Center tab (Map) gets special styling
          if (item.isCenter) {
            return (
              <Link
                key={item.path}
                to={item.path}
                className="flex flex-col items-center justify-center flex-1 h-full"
              >
                <div
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center -mt-4 shadow-lg transition-all",
                    isActive 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  )}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <span className={cn(
                  "text-xs mt-0.5",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}>{item.label}</span>
              </Link>
            );
          }
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center justify-center flex-1 h-full transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-xs mt-1">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
