import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MenuSectionChips } from "./MenuSectionChips";
import { MenuItemCard } from "./MenuItemCard";
import { Skeleton } from "@/components/ui/skeleton";
import { UtensilsCrossed } from "lucide-react";

interface MenuItem {
  id: string;
  business_id: string;
  section_name: string;
  name: string;
  description: string | null;
  price: number;
  tags: string[] | null;
  position: number | null;
  is_available: boolean;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

interface MenuTabContentProps {
  businessId: string;
}

export function MenuTabContent({ businessId }: MenuTabContentProps) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>("");
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadMenu();
  }, [businessId]);

  // Scroll-spy: observe sections to update active chip
  useEffect(() => {
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id.replace("section-", ""));
          }
        });
      },
      { 
        root: containerRef.current,
        rootMargin: "-80px 0px -60% 0px",
        threshold: 0 
      }
    );

    Object.entries(sectionRefs.current).forEach(([name, ref]) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, [menuItems]);

  const loadMenu = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from("menu_item")
        .select("*")
        .eq("business_id", businessId)
        .order("section_name", { ascending: true })
        .order("position", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true });

      if (fetchError) throw fetchError;
      
      setMenuItems(data || []);
      
      // Set initial active section
      if (data && data.length > 0) {
        const firstSection = data[0].section_name;
        setActiveSection(firstSection);
      }
    } catch (err) {
      console.error("Error loading menu:", err);
      setError("Couldn't load menu");
    } finally {
      setLoading(false);
    }
  };

  // Group items by section
  const sections: MenuSection[] = menuItems.reduce((acc, item) => {
    const existingSection = acc.find(s => s.title === item.section_name);
    if (existingSection) {
      existingSection.items.push(item);
    } else {
      acc.push({ title: item.section_name, items: [item] });
    }
    return acc;
  }, [] as MenuSection[]);

  const scrollToSection = (sectionName: string) => {
    const ref = sectionRefs.current[sectionName];
    if (ref) {
      ref.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (loading) {
    return <MenuSkeleton />;
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-muted-foreground mb-2">{error}</p>
          <button onClick={loadMenu} className="text-primary underline text-sm">
            Tap to retry
          </button>
        </div>
      </div>
    );
  }

  if (sections.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="text-center text-muted-foreground">
          <UtensilsCrossed className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p className="font-medium">Menu not available yet</p>
          <p className="text-sm mt-1">Check back later</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Sticky section chips */}
      <MenuSectionChips
        sections={sections.map(s => s.title)}
        activeSection={activeSection}
        onSectionTap={scrollToSection}
      />

      {/* Scrollable menu content */}
      <div ref={containerRef} className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-6">
          {sections.map((section) => (
            <div
              key={section.title}
              id={`section-${section.title}`}
              ref={(el) => { sectionRefs.current[section.title] = el; }}
            >
              <h3 className="font-semibold text-lg mb-3 pb-2 border-b sticky top-0 bg-background z-[5]">
                {section.title}
              </h3>
              <div className="space-y-3">
                {section.items.map((item) => (
                  <MenuItemCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MenuSkeleton() {
  return (
    <div className="p-4 space-y-4">
      {/* Chips skeleton */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-8 w-20 rounded-full flex-shrink-0" />
        ))}
      </div>

      {/* Section skeleton */}
      <div className="space-y-4">
        <Skeleton className="h-6 w-24" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex justify-between gap-4">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-full" />
            </div>
            <Skeleton className="h-5 w-12" />
          </div>
        ))}
      </div>

      <div className="space-y-4 pt-4">
        <Skeleton className="h-6 w-20" />
        {[1, 2].map((i) => (
          <div key={i} className="flex justify-between gap-4">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-4 w-3/4" />
            </div>
            <Skeleton className="h-5 w-12" />
          </div>
        ))}
      </div>
    </div>
  );
}
