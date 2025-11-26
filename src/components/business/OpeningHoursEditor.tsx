import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface OpeningHours {
  [key: string]: { open: string; close: string; closed: boolean } | null;
}

interface OpeningHoursEditorProps {
  value: OpeningHours | null;
  onChange: (value: OpeningHours) => void;
}

const DAYS = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
];

const DEFAULT_HOURS = {
  open: "09:00",
  close: "17:00",
  closed: false,
};

export function OpeningHoursEditor({ value, onChange }: OpeningHoursEditorProps) {
  const hours: OpeningHours = value || {};

  const updateDay = (day: string, updates: Partial<{ open: string; close: string; closed: boolean }>) => {
    const currentDay = hours[day] || DEFAULT_HOURS;
    onChange({
      ...hours,
      [day]: { ...currentDay, ...updates },
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Opening Hours</CardTitle>
        <CardDescription>Set your opening hours for each day of the week</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {DAYS.map(({ key, label }) => {
          const dayHours = hours[key] || DEFAULT_HOURS;
          return (
            <div key={key} className="flex items-center gap-4 p-3 border rounded-lg">
              <div className="w-28 font-medium">{label}</div>
              <div className="flex items-center gap-2 flex-1">
                <Switch
                  checked={!dayHours.closed}
                  onCheckedChange={(checked) => updateDay(key, { closed: !checked })}
                />
                {dayHours.closed ? (
                  <span className="text-sm text-muted-foreground">Closed</span>
                ) : (
                  <div className="flex items-center gap-2 flex-1">
                    <Input
                      type="time"
                      value={dayHours.open}
                      onChange={(e) => updateDay(key, { open: e.target.value })}
                      className="w-32"
                    />
                    <span className="text-muted-foreground">to</span>
                    <Input
                      type="time"
                      value={dayHours.close}
                      onChange={(e) => updateDay(key, { close: e.target.value })}
                      className="w-32"
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
