import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Lightbulb, Clock, Calendar, Percent } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface DealTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  data: {
    title: string;
    description: string;
    discount_type: 'percent' | 'fixed';
    discount_value: number;
    days_of_week?: number[];
    start_time?: string;
    end_time?: string;
  };
}

const templates: DealTemplate[] = [
  {
    id: 'lunch-special',
    name: 'Lunchtime Deal',
    description: '10% off mains Mon-Thu, 12pm-3pm',
    icon: Clock,
    data: {
      title: 'Lunchtime 10% Off',
      description: 'Get 10% off all mains during lunch hours',
      discount_type: 'percent',
      discount_value: 10,
      days_of_week: [0, 1, 2, 3], // Mon-Thu
      start_time: '12:00',
      end_time: '15:00',
    },
  },
  {
    id: 'student-night',
    name: 'Student Night',
    description: 'Free drink with any main on Thursdays',
    icon: Calendar,
    data: {
      title: 'Student Night - Free Drink',
      description: 'Free drink with purchase of any main course',
      discount_type: 'fixed',
      discount_value: 3,
      days_of_week: [3], // Thursday
      start_time: '17:00',
      end_time: '23:00',
    },
  },
  {
    id: 'happy-hour',
    name: 'Happy Hour',
    description: '20% off drinks, 5pm-7pm daily',
    icon: Percent,
    data: {
      title: 'Happy Hour - 20% Off Drinks',
      description: 'Get 20% off all drinks during happy hour',
      discount_type: 'percent',
      discount_value: 20,
      start_time: '17:00',
      end_time: '19:00',
    },
  },
];

export function DealTemplates() {
  const navigate = useNavigate();

  const handleUseTemplate = (template: DealTemplate) => {
    // Navigate to new deal page with template data in state
    navigate('/business/deals/new', { state: { template: template.data } });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5" />
          Deal Templates
        </CardTitle>
        <CardDescription>
          Quick-start templates to create common student offers
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {templates.map((template) => (
            <Card key={template.id} className="border-2 hover:border-primary transition-colors">
              <CardHeader>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <template.icon className="h-4 w-4 text-primary" />
                  </div>
                  <CardTitle className="text-base">{template.name}</CardTitle>
                </div>
                <CardDescription className="text-sm">
                  {template.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => handleUseTemplate(template)}
                >
                  Use Template
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}