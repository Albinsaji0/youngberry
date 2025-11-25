import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Calculator, PoundSterling, Percent, TrendingDown, TrendingUp } from "lucide-react";

export function DealCalculator() {
  // Discount calculator state
  const [originalPrice, setOriginalPrice] = useState<string>("");
  const [discountPercent, setDiscountPercent] = useState<string>("");
  const [costPerUnit, setCostPerUnit] = useState<string>("");
  const [expectedRedemptions, setExpectedRedemptions] = useState<string>("");

  // Basic calculator state
  const [display, setDisplay] = useState("0");
  const [previousValue, setPreviousValue] = useState<number | null>(null);
  const [operation, setOperation] = useState<string | null>(null);
  const [newNumber, setNewNumber] = useState(true);

  // Discount calculator computations
  const price = parseFloat(originalPrice) || 0;
  const discount = parseFloat(discountPercent) || 0;
  const cost = parseFloat(costPerUnit) || 0;
  const redemptions = parseInt(expectedRedemptions) || 0;

  const discountAmount = price * (discount / 100);
  const newPrice = price - discountAmount;
  const grossProfit = cost > 0 ? newPrice - cost : 0;
  const profitMargin = cost > 0 && newPrice > 0 ? (grossProfit / newPrice) * 100 : 0;

  const monthlyRevenue = redemptions > 0 ? redemptions * newPrice : 0;
  const monthlyDiscountGiven = redemptions > 0 ? redemptions * discountAmount : 0;
  const monthlyProfit = redemptions > 0 && cost > 0 ? redemptions * grossProfit : 0;

  const hasValidInputs = price > 0 && discount > 0 && discount <= 100;
  const hasCost = cost > 0;
  const hasRedemptions = redemptions > 0;

  // Basic calculator functions
  const handleNumber = (num: string) => {
    if (newNumber) {
      setDisplay(num);
      setNewNumber(false);
    } else {
      setDisplay(display === "0" ? num : display + num);
    }
  };

  const handleDecimal = () => {
    if (newNumber) {
      setDisplay("0.");
      setNewNumber(false);
    } else if (!display.includes(".")) {
      setDisplay(display + ".");
    }
  };

  const handleOperation = (op: string) => {
    const currentValue = parseFloat(display);
    
    if (previousValue !== null && operation && !newNumber) {
      const result = calculateResult(previousValue, currentValue, operation);
      setDisplay(result.toString());
      setPreviousValue(result);
    } else {
      setPreviousValue(currentValue);
    }
    
    setOperation(op);
    setNewNumber(true);
  };

  const calculateResult = (prev: number, current: number, op: string): number => {
    switch (op) {
      case "+": return prev + current;
      case "-": return prev - current;
      case "×": return prev * current;
      case "÷": return current !== 0 ? prev / current : 0;
      case "%": return prev * (current / 100);
      default: return current;
    }
  };

  const handleEquals = () => {
    if (previousValue !== null && operation) {
      const currentValue = parseFloat(display);
      const result = calculateResult(previousValue, currentValue, operation);
      setDisplay(result.toString());
      setPreviousValue(null);
      setOperation(null);
      setNewNumber(true);
    }
  };

  const handleClear = () => {
    setDisplay("0");
    setPreviousValue(null);
    setOperation(null);
    setNewNumber(true);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5" />
          <CardTitle>Deal Calculator</CardTitle>
        </div>
        <CardDescription>Plan your discounts and do quick calculations</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="discount" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="discount">Discount Calculator</TabsTrigger>
            <TabsTrigger value="basic">Basic Calculator</TabsTrigger>
          </TabsList>

          {/* Discount Calculator Tab */}
          <TabsContent value="discount" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Inputs */}
              <div className="space-y-4">
                <div>
                  <Label htmlFor="originalPrice" className="flex items-center gap-1">
                    <PoundSterling className="h-3 w-3" />
                    Original Price
                  </Label>
                  <Input
                    id="originalPrice"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="10.00"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="discount" className="flex items-center gap-1">
                    <Percent className="h-3 w-3" />
                    Discount Percentage
                  </Label>
                  <Input
                    id="discount"
                    type="number"
                    step="1"
                    min="0"
                    max="100"
                    placeholder="12"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="cost" className="flex items-center gap-1 text-muted-foreground">
                    <PoundSterling className="h-3 w-3" />
                    Cost per Unit (optional)
                  </Label>
                  <Input
                    id="cost"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="5.00"
                    value={costPerUnit}
                    onChange={(e) => setCostPerUnit(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="redemptions" className="text-muted-foreground">
                    Expected Redemptions/Month (optional)
                  </Label>
                  <Input
                    id="redemptions"
                    type="number"
                    min="0"
                    placeholder="50"
                    value={expectedRedemptions}
                    onChange={(e) => setExpectedRedemptions(e.target.value)}
                  />
                </div>
              </div>

              {/* Outputs */}
              <div className="space-y-4">
                <div className="bg-muted/30 rounded-lg p-4 border">
                  <h4 className="text-sm font-semibold mb-3">Per Student</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">You're giving:</span>
                      <span className="font-bold text-destructive flex items-center gap-1">
                        <TrendingDown className="h-3 w-3" />
                        {hasValidInputs ? `£${discountAmount.toFixed(2)}` : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Student pays:</span>
                      <span className="font-bold text-primary">
                        {hasValidInputs ? `£${newPrice.toFixed(2)}` : "—"}
                      </span>
                    </div>
                    {hasCost && hasValidInputs && (
                      <>
                        <div className="border-t pt-2 mt-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Gross profit:</span>
                            <span className="font-semibold flex items-center gap-1">
                              <TrendingUp className="h-3 w-3 text-primary" />
                              £{grossProfit.toFixed(2)}
                            </span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Profit margin:</span>
                          <span className="font-semibold">
                            {profitMargin.toFixed(1)}%
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {hasRedemptions && hasValidInputs && (
                  <div className="bg-primary/5 rounded-lg p-4 border border-primary/20">
                    <h4 className="text-sm font-semibold mb-3">Monthly Estimates</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Est. revenue:</span>
                        <span className="font-bold text-primary">
                          £{monthlyRevenue.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Total discount given:</span>
                        <span className="font-semibold text-destructive">
                          £{monthlyDiscountGiven.toFixed(2)}
                        </span>
                      </div>
                      {hasCost && (
                        <div className="border-t pt-2 mt-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Est. profit:</span>
                            <span className="font-bold">
                              £{monthlyProfit.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <p className="text-xs text-muted-foreground italic">
                  These are estimates to help you plan your offer. For exact figures, use your own cost data.
                </p>
              </div>
            </div>
          </TabsContent>

          {/* Basic Calculator Tab */}
          <TabsContent value="basic" className="mt-4">
            <div className="max-w-xs mx-auto">
              <div className="bg-muted/30 rounded-lg p-4 mb-4 text-right border">
                <div className="text-3xl font-mono break-all">{display}</div>
              </div>
              
              <div className="grid grid-cols-4 gap-2">
                <Button variant="outline" onClick={handleClear} className="col-span-2">C</Button>
                <Button variant="outline" onClick={() => handleOperation("%")}>%</Button>
                <Button variant="outline" onClick={() => handleOperation("÷")}>÷</Button>

                <Button variant="outline" onClick={() => handleNumber("7")}>7</Button>
                <Button variant="outline" onClick={() => handleNumber("8")}>8</Button>
                <Button variant="outline" onClick={() => handleNumber("9")}>9</Button>
                <Button variant="outline" onClick={() => handleOperation("×")}>×</Button>

                <Button variant="outline" onClick={() => handleNumber("4")}>4</Button>
                <Button variant="outline" onClick={() => handleNumber("5")}>5</Button>
                <Button variant="outline" onClick={() => handleNumber("6")}>6</Button>
                <Button variant="outline" onClick={() => handleOperation("-")}>−</Button>

                <Button variant="outline" onClick={() => handleNumber("1")}>1</Button>
                <Button variant="outline" onClick={() => handleNumber("2")}>2</Button>
                <Button variant="outline" onClick={() => handleNumber("3")}>3</Button>
                <Button variant="outline" onClick={() => handleOperation("+")}>+</Button>

                <Button variant="outline" onClick={() => handleNumber("0")} className="col-span-2">0</Button>
                <Button variant="outline" onClick={handleDecimal}>.</Button>
                <Button variant="default" onClick={handleEquals}>=</Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
