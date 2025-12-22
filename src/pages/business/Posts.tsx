import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/hooks/use-toast";
import { Plus, Image, Video, Trash2, Eye, Tag, Calendar, Heart, AlertCircle, Loader2 } from "lucide-react";
import { formatDistanceToNow, format, startOfDay, isToday } from "date-fns";

interface Deal {
  id: string;
  title: string;
  status: string;
  discount_percent: number | null;
  discount_amount: number | null;
}

interface Post {
  id: string;
  caption: string | null;
  media_url: string;
  media_type: "image" | "video";
  video_duration_seconds: number | null;
  deal_id: string | null;
  city: string;
  reaction_count: number;
  created_at: string;
  deal?: Deal | null;
}

const MAX_POSTS_PER_DAY = 2;
const MAX_VIDEO_DURATION = 30; // seconds

export default function BusinessPosts() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [activeDeals, setActiveDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState<{ id: string; city: string | null } | null>(null);
  const [postsToday, setPostsToday] = useState(0);
  
  // Create post state
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [caption, setCaption] = useState("");
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("other");
  
  // Delete state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);
  
  const { toast } = useToast();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get business
      const { data: businessData, error: businessError } = await supabase
        .from("business")
        .select("id, city")
        .eq("owner_user_id", user.id)
        .single();

      if (businessError) throw businessError;
      setBusiness(businessData);

      // Get posts
      const { data: postsData, error: postsError } = await supabase
        .from("merchant_post")
        .select(`
          *,
          deal:deal_id (
            id,
            title,
            status,
            discount_percent,
            discount_amount
          )
        `)
        .eq("business_id", businessData.id)
        .order("created_at", { ascending: false });

      if (postsError) throw postsError;
      setPosts((postsData || []).map((p: any) => ({
        ...p,
        media_type: p.media_type as "image" | "video",
      })));

      // Count today's posts
      const todayStart = startOfDay(new Date()).toISOString();
      const todayPosts = (postsData || []).filter(
        p => new Date(p.created_at) >= new Date(todayStart)
      ).length;
      setPostsToday(todayPosts);

      // Get active deals
      const { data: dealsData, error: dealsError } = await supabase
        .from("deal")
        .select("id, title, status, discount_percent, discount_amount")
        .eq("business_id", businessData.id)
        .eq("status", "active");

      if (dealsError) throw dealsError;
      setActiveDeals(dealsData || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Error",
        description: "Couldn't load posts. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVideo = file.type.startsWith("video/");
    setMediaType(isVideo ? "video" : "image");
    setMediaFile(file);

    // Create preview
    const url = URL.createObjectURL(file);
    setMediaPreview(url);

    // Get video duration
    if (isVideo) {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        setVideoDuration(Math.round(video.duration));
        URL.revokeObjectURL(url);
      };
      video.src = url;
    } else {
      setVideoDuration(null);
    }
  };

  const resetCreateForm = () => {
    setMediaFile(null);
    setMediaPreview(null);
    setMediaType("image");
    setVideoDuration(null);
    setCaption("");
    setSelectedDealId(null);
    setSelectedCategory("other");
  };

  // Check for URLs in text
  const containsUrl = (text: string): boolean => {
    const urlPattern = /(https?:\/\/[^\s]+)|(www\.[^\s]+)|([a-zA-Z0-9-]+\.[a-zA-Z]{2,})/gi;
    return urlPattern.test(text);
  };

  const handleCreatePost = async () => {
    if (!business || !mediaFile) return;

    // Check daily limit
    if (postsToday >= MAX_POSTS_PER_DAY) {
      toast({
        title: "Daily limit reached",
        description: `You can only post ${MAX_POSTS_PER_DAY} times per day.`,
        variant: "destructive",
      });
      return;
    }

    // Check for external links in caption
    if (caption && containsUrl(caption)) {
      toast({
        title: "Links not allowed",
        description: "External links are not permitted in post captions.",
        variant: "destructive",
      });
      return;
    }

    // Check video duration
    if (mediaType === "video" && videoDuration && videoDuration > MAX_VIDEO_DURATION) {
      toast({
        title: "Video too long",
        description: `Maximum video duration is ${MAX_VIDEO_DURATION} seconds.`,
        variant: "destructive",
      });
      return;
    }

    setCreating(true);
    try {
      // Upload media
      const fileExt = mediaFile.name.split(".").pop();
      const fileName = `${business.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from("post-media")
        .upload(fileName, mediaFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("post-media")
        .getPublicUrl(fileName);

      // Create post
      const { error: insertError } = await supabase
        .from("merchant_post")
        .insert({
          business_id: business.id,
          caption: caption.trim() || null,
          media_url: publicUrl,
          media_type: mediaType,
          video_duration_seconds: videoDuration,
          deal_id: selectedDealId,
          city: business.city || "Cambridge",
          category: selectedCategory,
        });

      if (insertError) throw insertError;

      toast({
        title: "Post created",
        description: "Your post is now live in the feed!",
      });

      setCreateDialogOpen(false);
      resetCreateForm();
      fetchData();
    } catch (error) {
      console.error("Error creating post:", error);
      toast({
        title: "Error",
        description: "Couldn't create post. Please try again.",
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleDeletePost = async () => {
    if (!postToDelete) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from("merchant_post")
        .delete()
        .eq("id", postToDelete.id);

      if (error) throw error;

      toast({
        title: "Post deleted",
        description: "Your post has been removed.",
      });

      setDeleteDialogOpen(false);
      setPostToDelete(null);
      fetchData();
    } catch (error) {
      console.error("Error deleting post:", error);
      toast({
        title: "Error",
        description: "Couldn't delete post. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  const canPost = postsToday < MAX_POSTS_PER_DAY;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Posts</h1>
          <p className="text-muted-foreground">
            Share updates with students in your area
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button disabled={!canPost}>
              <Plus className="h-4 w-4 mr-2" />
              New Post
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Post</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {/* Media Upload */}
              <div className="space-y-2">
                <Label>Photo or Video</Label>
                <div className="border-2 border-dashed rounded-lg p-4">
                  {mediaPreview ? (
                    <div className="relative">
                      {mediaType === "video" ? (
                        <video
                          src={mediaPreview}
                          className="w-full rounded-lg max-h-64 object-cover"
                          controls
                        />
                      ) : (
                        <img
                          src={mediaPreview}
                          alt="Preview"
                          className="w-full rounded-lg max-h-64 object-cover"
                        />
                      )}
                      <Button
                        variant="destructive"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={() => {
                          setMediaFile(null);
                          setMediaPreview(null);
                          setVideoDuration(null);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      {videoDuration && (
                        <Badge 
                          variant={videoDuration > MAX_VIDEO_DURATION ? "destructive" : "secondary"}
                          className="absolute bottom-2 right-2"
                        >
                          {videoDuration}s
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center cursor-pointer py-8">
                      <div className="flex gap-2 mb-2">
                        <Image className="h-8 w-8 text-muted-foreground" />
                        <Video className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <span className="text-sm text-muted-foreground">
                        Click to upload image or video
                      </span>
                      <span className="text-xs text-muted-foreground mt-1">
                        Max video: {MAX_VIDEO_DURATION} seconds
                      </span>
                      <input
                        type="file"
                        accept="image/*,video/*"
                        className="hidden"
                        onChange={handleMediaChange}
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Caption */}
              <div className="space-y-2">
                <Label>Caption (optional)</Label>
                <Textarea
                  placeholder="What's happening?"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  maxLength={280}
                />
                <p className="text-xs text-muted-foreground text-right">
                  {caption.length}/280
                </p>
              </div>

              {/* Attach Deal */}
              <div className="space-y-2">
                <Label>Attach a deal (optional)</Label>
                <Select
                  value={selectedDealId || "none"}
                  onValueChange={(v) => setSelectedDealId(v === "none" ? null : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="No deal attached" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No deal attached</SelectItem>
                    {activeDeals.map((deal) => (
                      <SelectItem key={deal.id} value={deal.id}>
                        <div className="flex items-center gap-2">
                          <Tag className="h-3 w-3" />
                          <span>{deal.title}</span>
                          {deal.discount_percent && (
                            <Badge variant="secondary" className="ml-1">
                              {deal.discount_percent}% off
                            </Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Category */}
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={selectedCategory}
                  onValueChange={setSelectedCategory}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="other">General</SelectItem>
                    <SelectItem value="food">Food</SelectItem>
                    <SelectItem value="coffee">Coffee</SelectItem>
                    <SelectItem value="entertainment">Entertainment</SelectItem>
                    <SelectItem value="groceries">Groceries</SelectItem>
                    <SelectItem value="beauty">Hair & Beauty</SelectItem>
                    <SelectItem value="tech">Tech</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button
                onClick={handleCreatePost}
                disabled={!mediaFile || creating || (videoDuration !== null && videoDuration > MAX_VIDEO_DURATION)}
              >
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Posting...
                  </>
                ) : (
                  "Post"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Daily Limit Banner */}
      {!canPost && (
        <Card className="bg-amber-50 border-amber-200">
          <CardContent className="flex items-center gap-3 py-3">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <p className="text-sm text-amber-800">
              You've reached your daily posting limit ({MAX_POSTS_PER_DAY} posts per day).
              Come back tomorrow!
            </p>
          </CardContent>
        </Card>
      )}

      {/* Posts Grid */}
      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="aspect-square w-full" />
              <CardContent className="p-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3 mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Image}
          title="No posts yet"
          description="Create your first post to show up in students' feeds"
          action={
            <Button onClick={() => setCreateDialogOpen(true)} disabled={!canPost}>
              <Plus className="h-4 w-4 mr-2" />
              Create Post
            </Button>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {posts.map((post) => (
            <Card key={post.id} className="overflow-hidden">
              <div className="relative aspect-square bg-muted">
                {post.media_type === "video" ? (
                  <video
                    src={post.media_url}
                    className="h-full w-full object-cover"
                    controls
                  />
                ) : (
                  <img
                    src={post.media_url}
                    alt={post.caption || "Post"}
                    className="h-full w-full object-cover"
                  />
                )}
                {post.deal && (
                  <Badge className="absolute top-2 left-2 bg-primary/90">
                    <Tag className="h-3 w-3 mr-1" />
                    Deal attached
                  </Badge>
                )}
              </div>
              <CardContent className="p-4 space-y-3">
                {post.caption && (
                  <p className="text-sm line-clamp-2">{post.caption}</p>
                )}
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Heart className="h-4 w-4" />
                      {post.reaction_count}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {isToday(new Date(post.created_at))
                        ? formatDistanceToNow(new Date(post.created_at), { addSuffix: true })
                        : format(new Date(post.created_at), "MMM d")
                      }
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      setPostToDelete(post);
                      setDeleteDialogOpen(true);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete post?</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            This will permanently remove the post from the feed. This action cannot be undone.
          </p>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button variant="destructive" onClick={handleDeletePost} disabled={deleting}>
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
