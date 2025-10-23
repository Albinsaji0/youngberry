import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, Mail, GraduationCap, Calendar, LogOut, Crown } from "lucide-react";

const MyID = () => {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">My Student ID</h1>
          <p className="text-muted-foreground">
            Your verified student credentials
          </p>
        </div>

        {/* Student ID Card */}
        <Card className="p-6 bg-gradient-hero text-white relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-start justify-between mb-6">
              <div>
                <p className="text-white/80 text-sm mb-1">STUDENT ID</p>
                <h2 className="text-2xl font-bold">Alex Johnson</h2>
              </div>
              <div className="bg-white/20 backdrop-blur-sm p-3 rounded-full">
                <User className="w-8 h-8" />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5" />
                <div>
                  <p className="text-white/80 text-xs">University</p>
                  <p className="font-medium">State University</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5" />
                <div>
                  <p className="text-white/80 text-xs">Email</p>
                  <p className="font-medium">alex.johnson@university.edu</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                <div>
                  <p className="text-white/80 text-xs">Valid Until</p>
                  <p className="font-medium">June 2026</p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/20">
              <p className="text-white/80 text-xs">Student ID Number</p>
              <p className="font-mono font-bold text-lg">SU-2024-8472</p>
            </div>
          </div>

          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full -ml-16 -mb-16" />
        </Card>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button className="w-full bg-card text-foreground hover:bg-muted border border-border justify-start" size="lg">
            <User className="w-5 h-5 mr-2" />
            Edit Profile
          </Button>

          <Button className="w-full bg-gradient-to-r from-boost to-secondary text-white hover:opacity-90 justify-start" size="lg">
            <Crown className="w-5 h-5 mr-2" />
            Upgrade to Premium
          </Button>

          <Button variant="destructive" className="w-full justify-start" size="lg">
            <LogOut className="w-5 h-5 mr-2" />
            Logout
          </Button>
        </div>

        {/* Stats */}
        <Card className="p-6">
          <h3 className="font-bold mb-4">Account Stats</h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-primary">42</p>
              <p className="text-sm text-muted-foreground">Deals Used</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-secondary">$847</p>
              <p className="text-sm text-muted-foreground">Saved</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-success">24</p>
              <p className="text-sm text-muted-foreground">Favorites</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default MyID;
