import { Link, useLocation } from "react-router-dom";
import { User } from "lucide-react";
import { cn } from "@/lib/utils";

const Navigation = () => {
  const location = useLocation();
  
  const tabs = [
    { name: "Local Deals", path: "/" },
    { name: "Brand Deals", path: "/brand-deals" },
    { name: "Map", path: "/map" },
    { name: "Insights", path: "/insights" },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-card border-b border-border shadow-soft">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-1">
            <h1 className="text-2xl font-bold bg-gradient-hero bg-clip-text text-transparent mr-6">
              UniDeals
            </h1>
            {tabs.map((tab) => (
              <Link
                key={tab.path}
                to={tab.path}
                className={cn(
                  "px-4 py-2 rounded-lg font-medium transition-all duration-200",
                  location.pathname === tab.path
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                {tab.name}
              </Link>
            ))}
          </div>
          <Link
            to="/myid"
            className={cn(
              "p-2 rounded-full transition-all duration-200",
              location.pathname === "/myid"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            <User className="w-6 h-6" />
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
