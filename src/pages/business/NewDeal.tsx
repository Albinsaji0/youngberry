import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { ImagePlus, X, Sparkles, Loader2, ArrowLeft } from "lucide-react";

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
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountPercent, setDiscountPercent] = useState("");
  const [discountAmount, setDiscountAmount] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [averageOrderValue, setAverageOrderValue] = useState("");
  const [fulfilmentType, setFulfilmentType] = useState("pickup");
  const [deliveryUrl, setDeliveryUrl] = useState("");
  const [boostCredits, setBoostCredits] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Load business boost credits on mount
  useEffect(() => {
    const loadBusinessCredits = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: businessData } = await supabase
          .from("business")
          .select("boost_credits")
          .eq("owner_user_id", user.id)
          .maybeSingle();

        if (businessData) {
          setBoostCredits(businessData.boost_credits || 0);
        }
      } catch (error) {
        console.error("Error loading boost credits:", error);
      }
    };

    loadBusinessCredits();
  }, []);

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

      // Handle boost logic
      let boostExpiresAt: string | null = null;
      
      if (isBoosted) {
        // Check if business has boost credits
        const { data: businessBoostData, error: boostCheckError } = await supabase
          .from("business")
          .select("boost_credits")
          .eq("id", businessData.id)
          .single();

        if (boostCheckError) throw boostCheckError;

        if (!businessBoostData || businessBoostData.boost_credits <= 0) {
          toast({
            variant: "destructive",
            title: "No Boost credits available",
            description: "Please purchase Boost credits first to create a boosted deal.",
          });
          setLoading(false);
          return;
        }

        // Un-boost any other deals from this business
        await supabase
          .from("deal")
          .update({ is_boosted: false, boost_expires_at: null })
          .eq("business_id", businessData.id)
          .eq("is_boosted", true);

        // Set boost expiry to 24 hours from now
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);
        boostExpiresAt = expiresAt.toISOString();
      }

      const { data, error } = await supabase.from("deal").insert({
        business_id: businessData.id,
        title,
        description,
        category,
        is_boosted: isBoosted,
        boost_expires_at: boostExpiresAt,
        deal_image_url: imageUrl,
        image_alt: imageAlt || null,
        start_date: startDate || null,
        end_date: endDate || null,
        days_of_week: daysOfWeek.length > 0 ? daysOfWeek : null,
        start_time: startTime || null,
        end_time: endTime || null,
        discount_type: discountType,
        discount_percent: discountType === "percent" && discountPercent ? parseFloat(discountPercent) : null,
        discount_amount: discountAmount ? parseFloat(discountAmount) : null,
        original_price: discountType === "fixed" && originalPrice ? parseFloat(originalPrice) : null,
        discount_price: discountType === "fixed" && discountPrice ? parseFloat(discountPrice) : null,
        average_order_value: averageOrderValue ? parseFloat(averageOrderValue) : 10.00,
        fulfilment_type: fulfilmentType,
        delivery_url: deliveryUrl || null,
      }).select().single();

      if (error) throw error;

      // If boosted, decrement credits and create transaction
      if (isBoosted && data) {
        // Get current credits to decrement
        const { data: businessBoostData } = await supabase
          .from("business")
          .select("boost_credits")
          .eq("id", businessData.id)
          .single();

        if (businessBoostData) {
          // Decrement credits
          const { error: updateCreditsError } = await supabase
            .from("business")
            .update({ boost_credits: businessBoostData.boost_credits - 1 })
            .eq("id", businessData.id);

          if (updateCreditsError) {
            console.error("Error updating boost credits:", updateCreditsError);
          }
        }

        // Create boost transaction
        const { error: transactionError } = await supabase
          .from("boost_transaction")
          .insert({
            business_id: businessData.id,
            type: "spend",
            credits: -1,
            related_deal_id: data.id,
          });

        if (transactionError) {
          console.error("Error creating boost transaction:", transactionError);
        }
      }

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
        title: "Deal created and now live",
        description: isBoosted ? "Your boosted deal is featured to students for 24 hours" : "Your deal is now visible to students"
      });
      
      // Short delay before navigating to show the toast
      setTimeout(() => {
        navigate("/business/dashboard");
      }, 500);
    } catch (error: any) {
      console.error("Error creating deal:", error);
      toast({
        variant: "destructive",
        title: "Failed to create deal",
        description: error.message || "Please try again."
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      <div className="max-w-3xl mx-auto px-4 py-6">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => navigate("/business/dashboard")} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
        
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
                    
                    {/* Discount Type Selection */}
                    <div className="space-y-3">
                      <Label>Deal Type</Label>
                      <RadioGroup
                        value={discountType}
                        onValueChange={(value) => setDiscountType(value as "percent" | "fixed")}
                        className="flex gap-4"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="percent" id="discount-percent" />
                          <Label htmlFor="discount-percent" className="cursor-pointer">
                            Percent discount
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="fixed" id="discount-fixed" />
                          <Label htmlFor="discount-fixed" className="cursor-pointer">
                            Special price
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>

                    {/* Percent Discount Fields */}
                    {discountType === "percent" && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label htmlFor="discountPercent">Discount %</Label>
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
                          <Label htmlFor="discountAmount">Or fixed £ off (optional)</Label>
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
                    )}

                    {/* Price Deal Fields */}
                    {discountType === "fixed" && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label htmlFor="originalPrice">Original price (£)</Label>
                          <Input
                            id="originalPrice"
                            type="number"
                            step="0.01"
                            placeholder="e.g., 15.00"
                            value={originalPrice}
                            onChange={(e) => setOriginalPrice(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="discountPrice">Student price (£)</Label>
                          <Input
                            id="discountPrice"
                            type="number"
                            step="0.01"
                            placeholder="e.g., 10.00"
                            value={discountPrice}
                            onChange={(e) => setDiscountPrice(e.target.value)}
                          />
                        </div>
                      </div>
                    )}

                    <p className="text-xs text-muted-foreground">
                      {discountType === "percent" 
                        ? "Students will see the percentage discount they get."
                        : "Students will see the crossed-out original price and the special student price."}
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

              <div className="space-y-4 pt-4 border-t">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="boosted"
                    checked={isBoosted}
                    onCheckedChange={(checked) => setIsBoosted(checked as boolean)}
                  />
                  <div className="flex-1">
                    <Label htmlFor="boosted" className="cursor-pointer font-medium">
                      Boost this deal (featured placement)
                    </Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      Uses 1 Boost credit. Deal will be featured to students for 24 hours. 
                      {boostCredits > 0 ? ` You have ${boostCredits} credit${boostCredits !== 1 ? 's' : ''} available.` : ' No credits available - purchase in Boosts tab.'}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex gap-3 pt-4">
                <Button type="submit" disabled={loading} className="flex-1">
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
