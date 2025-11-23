import { BottomNav } from "@/components/student/BottomNav";

export default function StudentIDPage() {
  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold mb-6">Your ID & Analytics</h1>
        <div className="flex items-center justify-center h-96 bg-muted rounded-lg">
          <p className="text-muted-foreground">Your savings & scanner coming soon</p>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
