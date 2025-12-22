import { ReactNode } from "react";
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
  // Check if icon is a Lucide icon component (function)
  const isIconComponent = typeof icon === 'function';
  
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-12 px-6 text-center">
        {icon && (
          <div className="mb-4 text-muted-foreground opacity-50">
            {isIconComponent ? (() => {
              const IconComp = icon as LucideIcon;
              return <IconComp className="h-12 w-12" />;
            })() : (icon as ReactNode)}
          </div>
        )}
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        {description && (
          <p className="text-sm text-muted-foreground mb-4 max-w-md">
            {description}
          </p>
        )}
        {action && (
          typeof action === 'object' && 'label' in action && 'onClick' in action ? (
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
