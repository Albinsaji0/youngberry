import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Image, Video, Trash2, Loader2, Tag } from "lucide-react";

const MAX_VIDEO_DURATION = 30; // seconds

interface Deal {
  id: string;
  title: string;
  discount_percent: number | null;
  discount_amount: number | null;
}

interface CreatePostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessId: string;
  businessCity: string;
  activeDeals: Deal[];
  onPostCreated: (post: {
    id: string;
    media_url: string;
    media_type: string;
    created_at: string;
    deal_id: string | null;
  }) => void;
}

export function CreatePostDialog({
  open,
  onOpenChange,
  businessId,
  businessCity,
  activeDeals,
  onPostCreated,
}: CreatePostDialogProps) {
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [caption, setCaption] = useState("");
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const resetForm = () => {
    setMediaFile(null);
    setMediaPreview(null);
    setMediaType("image");
    setVideoDuration(null);
    setCaption("");
    setSelectedDealId(null);
  };

  const handleClose = () => {
    if (!creating) {
      resetForm();
      onOpenChange(false);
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
      };
      video.src = url;
    } else {
      setVideoDuration(null);
    }
  };

  const handleRemoveMedia = () => {
    if (mediaPreview) {
      URL.revokeObjectURL(mediaPreview);
    }
    setMediaFile(null);
    setMediaPreview(null);
    setVideoDuration(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    if (!mediaFile) {
      toast({
        title: "No media selected",
        description: "Please upload an image or video.",
        variant: "destructive",
      });
      return;
    }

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
      // Upload media to Supabase Storage
      const fileExt = mediaFile.name.split(".").pop();
      const fileName = `${businessId}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("post-media")
        .upload(fileName, mediaFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("post-media")
        .getPublicUrl(fileName);

      // Create post in database
      const { data: newPost, error: insertError } = await supabase
        .from("merchant_post")
        .insert({
          business_id: businessId,
          caption: caption.trim() || null,
          media_url: publicUrl,
          media_type: mediaType,
          video_duration_seconds: videoDuration,
          deal_id: selectedDealId,
          city: businessCity || "Unknown",
          category: "other",
        })
        .select("id, media_url, media_type, created_at, deal_id")
        .single();

      if (insertError) throw insertError;

      toast({
        title: "Post created",
        description: "Your post is now live!",
      });

      // Optimistically update parent
      onPostCreated(newPost);

      resetForm();
      onOpenChange(false);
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

  const isVideoTooLong = mediaType === "video" && videoDuration !== null && videoDuration > MAX_VIDEO_DURATION;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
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
                    onClick={handleRemoveMedia}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  {videoDuration !== null && (
                    <Badge
                      variant={isVideoTooLong ? "destructive" : "secondary"}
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
                    ref={fileInputRef}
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
          {activeDeals.length > 0 && (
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
          )}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={creating}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            onClick={handleSubmit}
            disabled={!mediaFile || creating || isVideoTooLong}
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
  );
}
