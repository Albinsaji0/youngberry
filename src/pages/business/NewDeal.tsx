import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { ImagePlus, X, Sparkles, Loader2 } from "lucide-react";

export default function NewDeal() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [isBoosted, setIsBoosted] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageAlt, setImageAlt] = useState("");
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [typicalPrice, setTypicalPrice] = useState("");
  const [costPerUnit, setCostPerUnit] = useState("");
  const [goal, setGoal] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([]);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [discountAmount, setDiscountAmount] = useState("");
  const [averageOrderValue, setAverageOrderValue] = useState("");
  const [fulfilmentType, setFulfilmentType] = useState("pickup");
  const [deliveryUrl, setDeliveryUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  const categories = ["Food", "Entertainment", "Groceries", "Hair & Beauty", "Tech", "Travel"];
  const daysOfWeekOptions = [
    { value: 0, label: "Mon" },
    { value: 1, label: "Tue" },
    { value: 2, label: "Wed" },
    { value: 3, label: "Thu" },
    { value: 4, label: "Fri" },
    { value: 5, label: "Sat" },
    { value: 6, label: "Sun" },
  ];

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      toast({
        variant: "destructive",
        title: "Invalid file type",
        description: "Please select a JPEG, PNG, or WebP image.",
      });
      return;
    }

    // Validate file size (5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        variant: "destructive",
        title: "File too large",
        description: "Image must be less than 5MB.",
      });
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setImageAlt("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAiSuggest = async () => {
    if (!businessName || !category) {
      toast({
        variant: "destructive",
        title: "Missing information",
        description: "Please provide at least business name and category to get AI suggestions.",
      });
      return;
    }

    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('suggest-deal', {
        body: {
          businessName,
          businessCategory: category,
          typicalPrice: typicalPrice ? parseFloat(typicalPrice) : undefined,
          costPerUnit: costPerUnit ? parseFloat(costPerUnit) : undefined,
          goal: goal || undefined,
          targetAudienceNotes: targetAudience || undefined,
        }
      });

      if (error) throw error;

      const suggestions = data.suggestions;
      setTitle(suggestions.title);
      setDescription(suggestions.description);
      
      toast({
        title: "AI suggestions applied!",
        description: "Review and edit the suggestions as needed.",
      });
    } catch (error: any) {
      console.error('AI suggestion error:', error);
      toast({
        variant: "destructive",
        title: "Failed to get AI suggestions",
        description: error.message || "Please try again later.",
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Look up business by owner_user_id
      let { data: businessData } = await supabase
        .from("business")
        .select("id")
        .eq("owner_user_id", user.id)
        .maybeSingle();

      // Auto-create business if it doesn't exist
      if (!businessData) {
        const { data: newBusiness, error: createError } = await supabase
          .from("business")
          .insert({
            owner_user_id: user.id,
            name: "My Business",
            address: "",
            city: "",
            postcode: "",
            postcode_prefix: "",
          })
          .select("id")
          .single();

        if (createError) throw createError;
        businessData = newBusiness;
      }

      // Check if business already has an active deal (ONE ACTIVE DEAL RULE)
      const { data: existingActiveDeals, error: checkError } = await supabase
        .from("deal")
        .select("id, title")
        .eq("business_id", businessData.id)
        .eq("status", "active")
        .limit(1);

      if (checkError) throw checkError;

      if (existingActiveDeals && existingActiveDeals.length > 0) {
        toast({
          variant: "destructive",
          title: "Cannot create deal",
          description: "You already have a live deal. Please pause or end your current deal before creating a new one.",
        });
        setLoading(false);
        return;
      }

      let imageUrl: string | null = null;

      // Upload image if one was selected
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${crypto.randomUUID()}.${fileExt}`;
        const filePath = `${businessData.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("deal-images")
          .upload(filePath, imageFile);

        if (uploadError) {
          throw new Error(`Image upload failed: ${uploadError.message}`);
        }

        const { data: { publicUrl } } = supabase.storage
          .from("deal-images")
          .getPublicUrl(filePath);

        imageUrl = publicUrl;
      }

      // Validate delivery URL if delivery is enabled
      if ((fulfilmentType === 'delivery' || fulfilmentType === 'both') && !deliveryUrl) {
        toast({
          variant: "destructive",
          title: "Delivery URL required",
          description: "Please provide a delivery website URL when delivery is available",
        });
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.from("deal").insert({
        business_id: businessData.id,
        title,
        description,
        category,
        is_boosted: isBoosted,
        deal_image_url: imageUrl,
        image_alt: imageAlt || null,
        start_date: startDate || null,
        end_date: endDate || null,
        days_of_week: daysOfWeek.length > 0 ? daysOfWeek : null,
        start_time: startTime || null,
        end_time: endTime || null,
        discount_percent: discountPercent ? parseFloat(discountPercent) : null,
        discount_amount: discountAmount ? parseFloat(discountAmount) : null,
        average_order_value: averageOrderValue ? parseFloat(averageOrderValue) : 10.00,
        fulfilment_type: fulfilmentType,
        delivery_url: deliveryUrl || null,
      }).select().single();

      if (error) throw error;

      // Track event
      import("@/lib/eventTracking").then(({ trackEvent }) => {
        trackEvent({
          eventType: "deal_create",
          entityType: "deal",
          entityId: data?.id,
          metadata: { title, category, is_boosted: isBoosted }
        });
      });

      toast({ 
        title: "Deal created successfully!",
        description: "Your deal is now live and visible to students"
      });
      navigate("/business/dashboard");
    } catch (error: any) {
      console.error("Error creating deal:", error);
      toast({
        variant: "destructive",
        title: "Failed to create deal",
        description: error.message || "Please try again"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <Card>
          <CardHeader>
            <CardTitle>Create New Deal</CardTitle>
            <CardDescription>Fill in deal details or use AI to generate suggestions</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* AI Assistant Section */}
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    AI Deal Assistant
                  </CardTitle>
                  <CardDescription>
                    Help me design a better offer with AI-powered suggestions
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="businessName">Business Name</Label>
                      <Input
                        id="businessName"
                        placeholder="e.g., Pizza Palace"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="typicalPrice">Typical Price (£)</Label>
                      <Input
                        id="typicalPrice"
                        type="number"
                        step="0.01"
                        placeholder="12.50"
                        value={typicalPrice}
                        onChange={(e) => setTypicalPrice(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="costPerUnit">Cost Per Unit (£)</Label>
                      <Input
                        id="costPerUnit"
                        type="number"
                        step="0.01"
                        placeholder="5.00"
                        value={costPerUnit}
                        onChange={(e) => setCostPerUnit(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="goal">Goal</Label>
                      <Input
                        id="goal"
                        placeholder="More weekday lunch traffic"
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="targetAudience">Target Audience Notes</Label>
                    <Input
                      id="targetAudience"
                      placeholder="First-year students, fresher week"
                      value={targetAudience}
                      onChange={(e) => setTargetAudience(e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={handleAiSuggest}
                    disabled={aiLoading || !businessName || !category}
                    className="w-full"
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating suggestions...
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-2 h-4 w-4" />
                        Get AI Suggestions
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Original Form Fields */}
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="e.g., 20% OFF all items"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe your deal..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select value={category} onValueChange={setCategory} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Deal Image (Optional)</Label>
                <div className="space-y-3">
                  {imagePreview ? (
                    <div className="relative">
                      <div className="aspect-video w-full rounded-lg overflow-hidden bg-muted">
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={handleRemoveImage}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="aspect-video w-full rounded-lg border-2 border-dashed border-muted-foreground/25 hover:border-muted-foreground/50 transition-colors cursor-pointer flex flex-col items-center justify-center gap-2 bg-muted/50"
                    >
                      <ImagePlus className="h-8 w-8 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Click to upload image
                      </p>
                      <p className="text-xs text-muted-foreground">
                        JPEG, PNG, or WebP (max 5MB)
                      </p>
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                  {imagePreview && (
                    <div className="space-y-2">
                      <Label htmlFor="imageAlt">Image Description</Label>
                      <Input
                        id="imageAlt"
                        placeholder="e.g., Margherita pizza with drink"
                        value={imageAlt}
                        onChange={(e) => setImageAlt(e.target.value)}
                      />
                    </div>
                   )}
                 </div>
               </div>

              {/* Fulfilment Options */}
              <Card className="border-primary/20">
                <CardHeader>
                  <CardTitle className="text-base">How is this deal fulfilled?</CardTitle>
                  <CardDescription>Choose pickup, delivery, or both</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Select value={fulfilmentType} onValueChange={setFulfilmentType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pickup">Pickup only</SelectItem>
                      <SelectItem value="delivery">Delivery available</SelectItem>
                      <SelectItem value="both">Pickup & delivery</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {(fulfilmentType === 'delivery' || fulfilmentType === 'both') && (
                    <div className="space-y-2">
                      <Label htmlFor="deliveryUrl">Delivery Website URL *</Label>
                      <Input
                        id="deliveryUrl"
                        type="url"
                        placeholder="https://your-restaurant.com/order"
                        value={deliveryUrl}
                        onChange={(e) => setDeliveryUrl(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Students will be redirected to this URL to complete their order
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Discount Information */}
              <Card className="border-primary/20">
                <CardHeader>
                  <CardTitle className="text-base">Discount Details</CardTitle>
                  <CardDescription>Help students see how much they'll save</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="averageOrderValue">Average Order Value (£)</Label>
                      <Input
                        id="averageOrderValue"
                        type="number"
                        step="0.01"
                        placeholder="e.g., 12.50"
                        value={averageOrderValue}
                        onChange={(e) => setAverageOrderValue(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Typical customer spend when using this deal (used for revenue calculations)
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="discountPercent">Discount % (Optional)</Label>
                        <Input
                          id="discountPercent"
                          type="number"
                          step="0.01"
                          placeholder="e.g., 20"
                          value={discountPercent}
                          onChange={(e) => setDiscountPercent(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="discountAmount">Discount £ (Optional)</Label>
                        <Input
                          id="discountAmount"
                          type="number"
                          step="0.01"
                          placeholder="e.g., 5.00"
                          value={discountAmount}
                          onChange={(e) => setDiscountAmount(e.target.value)}
                        />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Add either percentage or fixed amount discount. This helps students see their savings.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Valid Period */}
              <Card className="border-primary/20">
                <CardHeader>
                  <CardTitle className="text-base">When is this deal valid?</CardTitle>
                  <CardDescription>Set date range, days, and times (all optional)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="startDate">Start Date (Optional)</Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endDate">End Date (Optional)</Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Days of Week (Optional)</Label>
                    <div className="flex gap-2 flex-wrap">
                      {daysOfWeekOptions.map((day) => (
                        <div key={day.value} className="flex items-center space-x-2">
                          <Checkbox
                            id={`day-${day.value}`}
                            checked={daysOfWeek.includes(day.value)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setDaysOfWeek([...daysOfWeek, day.value]);
                              } else {
                                setDaysOfWeek(daysOfWeek.filter((d) => d !== day.value));
                              }
                            }}
                          />
                          <Label htmlFor={`day-${day.value}`} className="cursor-pointer text-sm">
                            {day.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Leave unchecked for "every day"
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="startTime">Start Time (Optional)</Label>
                      <Input
                        id="startTime"
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endTime">End Time (Optional)</Label>
                      <Input
                        id="endTime"
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Leave times empty for "all day"
                  </p>
                </CardContent>
              </Card>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="boosted"
                  checked={isBoosted}
                  onCheckedChange={(checked) => setIsBoosted(checked as boolean)}
                />
                <Label htmlFor="boosted" className="cursor-pointer">
                  Boosted (featured placement)
                </Label>
              </div>
              <div className="flex gap-3">
                <Button type="submit" disabled={loading}>
                  {loading ? "Creating..." : "Create Deal"}
                </Button>
                <Button type="button" variant="outline" onClick={() => navigate("/business/dashboard")}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
