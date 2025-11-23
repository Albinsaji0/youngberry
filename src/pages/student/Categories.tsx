import { BottomNav } from "@/components/student/BottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const categories = [
  "Food & Restaurants",
  "Entertainment",
  "Groceries",
  "Hair & Beauty",
  "Tech & Electronics",
  "Travel",
  "Fitness & Health",
  "Education",
];

export default function StudentCategories() {
  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-6">Categories</h1>
        <div className="grid gap-3">
          {categories.map((category) => (
            <Card key={category} className="cursor-pointer hover:border-primary transition-colors">
              <CardContent className="p-4">
                <h3 className="font-semibold">{category}</h3>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
