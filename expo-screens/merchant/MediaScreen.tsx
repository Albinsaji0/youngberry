import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { X, Heart, Tag } from "lucide-react-native";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness } from "@/hooks/useBusiness";

interface MerchantPost {
  id: string;
  media_url: string;
  media_type: string;
  deal_id: string | null;
  reaction_count: number;
  created_at: string;
}

const { width } = Dimensions.get("window");
const TILE_SIZE = (width - 8) / 3;

export function MediaScreen() {
  const { business, loading: businessLoading } = useBusiness();
  const [posts, setPosts] = useState<MerchantPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPost, setSelectedPost] = useState<MerchantPost | null>(null);

  const fetchPosts = useCallback(async () => {
    if (!business?.id) return;

    try {
      const { data, error } = await supabase
        .from("merchant_post")
        .select("id, media_url, media_type, deal_id, reaction_count, created_at")
        .eq("business_id", business.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPosts(data ?? []);
    } catch (err) {
      console.error("Error fetching posts:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [business?.id]);

  useEffect(() => {
    if (business?.id) {
      fetchPosts();
    }
  }, [business?.id, fetchPosts]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchPosts();
  }, [fetchPosts]);

  const renderItem = ({ item }: { item: MerchantPost }) => (
    <TouchableOpacity
      className="m-0.5"
      onPress={() => setSelectedPost(item)}
      activeOpacity={0.8}
    >
      <View style={{ width: TILE_SIZE, height: TILE_SIZE }} className="relative">
        <Image
          source={{ uri: item.media_url }}
          style={{ width: TILE_SIZE, height: TILE_SIZE }}
          className="bg-muted"
          resizeMode="cover"
        />
        
        {/* Deal badge */}
        {item.deal_id && (
          <View className="absolute top-1 left-1 bg-primary rounded-full p-1">
            <Tag size={12} color="#fff" />
          </View>
        )}
        
        {/* Reaction count overlay */}
        <View className="absolute bottom-1 right-1 bg-black/60 rounded-full px-2 py-0.5 flex-row items-center">
          <Heart size={10} color="#fff" fill="#fff" />
          <Text className="text-white text-xs ml-1">{item.reaction_count}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (businessLoading || loading) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#8b5cf6" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <View className="px-4 py-3 border-b border-border">
        <Text className="text-2xl font-bold text-foreground">Media</Text>
        <Text className="text-muted-foreground text-sm">
          {posts.length} posts
        </Text>
      </View>

      {posts.length === 0 ? (
        <View className="flex-1 items-center justify-center p-8">
          <Text className="text-muted-foreground text-center">
            No posts yet. Create your first post to see it here!
          </Text>
        </View>
      ) : (
        <FlatList
          data={posts}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          numColumns={3}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={{ paddingVertical: 2 }}
        />
      )}

      {/* Full Preview Modal */}
      <Modal
        visible={!!selectedPost}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPost(null)}
      >
        <View className="flex-1 bg-black">
          <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
            <TouchableOpacity
              className="absolute top-4 right-4 z-10 bg-white/20 rounded-full p-2"
              onPress={() => setSelectedPost(null)}
            >
              <X size={24} color="#fff" />
            </TouchableOpacity>

            {selectedPost && (
              <View className="flex-1 items-center justify-center">
                <Image
                  source={{ uri: selectedPost.media_url }}
                  style={{ width: width, height: width }}
                  resizeMode="contain"
                />
                <View className="absolute bottom-8 flex-row items-center bg-black/60 rounded-full px-4 py-2">
                  <Heart size={16} color="#fff" fill="#fff" />
                  <Text className="text-white ml-2">
                    {selectedPost.reaction_count} reactions
                  </Text>
                  {selectedPost.deal_id && (
                    <View className="flex-row items-center ml-4">
                      <Tag size={16} color="#8b5cf6" />
                      <Text className="text-primary ml-1">Has Deal</Text>
                    </View>
                  )}
                </View>
              </View>
            )}
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default MediaScreen;
