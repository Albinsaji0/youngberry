import { Card } from "@/components/ui/card";
import { DollarSign, TrendingUp, Award, Users } from "lucide-react";

const Insights = () => {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Your Insights</h1>
          <p className="text-muted-foreground">
            Track your savings and discover trends
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-muted-foreground mb-1">Total Savings</p>
                <h2 className="text-4xl font-bold text-primary">$847</h2>
              </div>
              <div className="bg-primary/20 p-3 rounded-full">
                <DollarSign className="w-6 h-6 text-primary" />
              </div>
            </div>
            <p className="text-sm text-success flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              +23% from last month
            </p>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-secondary/10 to-secondary/5 border-secondary/20">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-muted-foreground mb-1">Deals Used</p>
                <h2 className="text-4xl font-bold text-secondary">42</h2>
              </div>
              <div className="bg-secondary/20 p-3 rounded-full">
                <Award className="w-6 h-6 text-secondary" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              This semester
            </p>
          </Card>
        </div>

        <Card className="p-6">
          <h3 className="text-xl font-bold mb-4">Favorite Categories</h3>
          <div className="space-y-3">
            {[
              { name: "Food & Drink", percentage: 45, color: "bg-primary" },
              { name: "Fashion", percentage: 30, color: "bg-secondary" },
              { name: "Technology", percentage: 15, color: "bg-boost" },
              { name: "Beauty", percentage: 10, color: "bg-success" },
            ].map((category) => (
              <div key={category.name}>
                <div className="flex justify-between mb-1">
                  <span className="text-sm font-medium">{category.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {category.percentage}%
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className={`${category.color} h-2 rounded-full transition-all duration-500`}
                    style={{ width: `${category.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-primary" />
            <h3 className="text-xl font-bold">Top Savers at Your University</h3>
          </div>
          <div className="space-y-3">
            {[
              { rank: 1, name: "Sarah M.", savings: "$1,234", badge: "🥇" },
              { rank: 2, name: "John D.", savings: "$1,156", badge: "🥈" },
              { rank: 3, name: "Emma L.", savings: "$982", badge: "🥉" },
              { rank: 4, name: "You", savings: "$847", badge: "" },
            ].map((user) => (
              <div
                key={user.rank}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  user.name === "You" ? "bg-primary/10 border border-primary/20" : "bg-muted"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{user.badge || user.rank}</span>
                  <span className="font-medium">{user.name}</span>
                </div>
                <span className="font-bold text-primary">{user.savings}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Insights;
