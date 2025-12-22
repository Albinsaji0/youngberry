import { ReactNode, isValidElement, createElement } from "react";
import { Button } from "./button";
import { Card, CardContent } from "./card";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon | ReactNode;
  title: string;
  description?: string;
  action?: ReactNode | {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  // Render the icon - handle both Lucide icons (components) and ReactNode
  const renderIcon = () => {
    if (!icon) return null;
    
    // If it's already a valid React element, render it directly
    if (isValidElement(icon)) {
      return icon;
    }
    
    // If it's a component (function or forwardRef object with $$typeof)
    if (typeof icon === 'function' || (typeof icon === 'object' && icon !== null && '$$typeof' in icon)) {
      return createElement(icon as LucideIcon, { className: "h-12 w-12" });
    }
    
    return null;
  };
  
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-12 px-6 text-center">
        {icon && (
          <div className="mb-4 text-muted-foreground opacity-50">
            {renderIcon()}
          </div>
        )}
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        {description && (
          <p className="text-sm text-muted-foreground mb-4 max-w-md">
            {description}
          </p>
        )}
        {action && (
          typeof action === 'object' && !isValidElement(action) && 'label' in action && 'onClick' in action ? (
            <Button onClick={(action as { label: string; onClick: () => void }).onClick}>
              {(action as { label: string; onClick: () => void }).label}
            </Button>
          ) : (
            action as ReactNode
          )
        )}
      </CardContent>
    </Card>
  );
}
