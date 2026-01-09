import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Save,
  Store,
  MapPin,
  Phone,
  Tag,
  LogOut,
  ChevronRight,
} from "lucide-react-native";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness } from "@/hooks/useBusiness";
import { useAuth } from "@/hooks/useAuth";

interface BusinessProfile {
  name: string;
  category: string;
  tags: string[];
  address: string;
  phone_number: string;
}

export function SettingsScreen() {
  const { business, loading: businessLoading, refresh } = useBusiness();
  const { signOut } = useAuth();
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState<BusinessProfile>({
    name: "",
    category: "",
    tags: [],
    address: "",
    phone_number: "",
  });

  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    if (business) {
      setProfile({
        name: business.name ?? "",
        category: business.category ?? "",
        tags: business.tags ?? [],
        address: business.address ?? "",
        phone_number: business.phone_number ?? "",
      });
    }
  }, [business]);

  const handleSave = async () => {
    if (!business?.id) return;

    if (!profile.name.trim()) {
      Alert.alert("Error", "Business name is required.");
      return;
    }

    setSaving(true);

    try {
      const { error } = await supabase
        .from("business")
        .update({
          name: profile.name.trim(),
          category: profile.category.trim(),
          tags: profile.tags,
          address: profile.address.trim(),
          phone_number: profile.phone_number.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", business.id);

      if (error) throw error;

      Alert.alert("Success", "Your profile has been updated.");
      refresh();
    } catch (err) {
      console.error("Error saving profile:", err);
      Alert.alert("Error", "Failed to save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !profile.tags.includes(tag) && profile.tags.length < 5) {
      setProfile((prev) => ({
        ...prev,
        tags: [...prev.tags, tag],
      }));
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setProfile((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tagToRemove),
    }));
  };

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: () => signOut(),
      },
    ]);
  };

  if (businessLoading) {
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
      <View className="px-4 py-3 border-b border-border flex-row items-center justify-between">
        <View>
          <Text className="text-2xl font-bold text-foreground">Settings</Text>
          <Text className="text-muted-foreground text-sm">
            Manage your business profile
          </Text>
        </View>
        <TouchableOpacity
          className={`rounded-full px-4 py-2 flex-row items-center ${
            saving ? "bg-primary/50" : "bg-primary"
          }`}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Save size={16} color="#fff" />
              <Text className="text-primary-foreground font-medium ml-1">Save</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Business Info Section */}
        <View className="mx-4 mt-4 bg-card rounded-2xl border border-border overflow-hidden">
          <View className="p-4 border-b border-border flex-row items-center">
            <Store size={20} color="#8b5cf6" />
            <Text className="text-foreground font-semibold ml-2">
              Business Information
            </Text>
          </View>

          <View className="p-4">
            {/* Name */}
            <View className="mb-4">
              <Text className="text-muted-foreground text-sm mb-1">
                Business Name *
              </Text>
              <TextInput
                className="bg-muted rounded-xl px-4 py-3 text-foreground"
                placeholder="Your business name"
                placeholderTextColor="#71717a"
                value={profile.name}
                onChangeText={(text) =>
                  setProfile((prev) => ({ ...prev, name: text }))
                }
              />
            </View>

            {/* Category */}
            <View className="mb-4">
              <Text className="text-muted-foreground text-sm mb-1">Category</Text>
              <TextInput
                className="bg-muted rounded-xl px-4 py-3 text-foreground"
                placeholder="e.g., restaurant, cafe, retail"
                placeholderTextColor="#71717a"
                value={profile.category}
                onChangeText={(text) =>
                  setProfile((prev) => ({ ...prev, category: text }))
                }
              />
            </View>

            {/* Tags */}
            <View className="mb-4">
              <Text className="text-muted-foreground text-sm mb-1">
                Tags ({profile.tags.length}/5)
              </Text>
              <View className="flex-row flex-wrap mb-2">
                {profile.tags.map((tag) => (
                  <TouchableOpacity
                    key={tag}
                    className="bg-primary/10 rounded-full px-3 py-1 mr-2 mb-2 flex-row items-center"
                    onPress={() => handleRemoveTag(tag)}
                  >
                    <Text className="text-primary text-sm">{tag}</Text>
                    <Text className="text-primary ml-1">×</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {profile.tags.length < 5 && (
                <View className="flex-row">
                  <TextInput
                    className="flex-1 bg-muted rounded-xl px-4 py-3 text-foreground mr-2"
                    placeholder="Add a tag"
                    placeholderTextColor="#71717a"
                    value={tagInput}
                    onChangeText={setTagInput}
                    onSubmitEditing={handleAddTag}
                  />
                  <TouchableOpacity
                    className="bg-primary rounded-xl px-4 items-center justify-center"
                    onPress={handleAddTag}
                  >
                    <Tag size={18} color="#fff" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Contact Section */}
        <View className="mx-4 mt-4 bg-card rounded-2xl border border-border overflow-hidden">
          <View className="p-4 border-b border-border flex-row items-center">
            <MapPin size={20} color="#8b5cf6" />
            <Text className="text-foreground font-semibold ml-2">
              Contact & Location
            </Text>
          </View>

          <View className="p-4">
            {/* Address */}
            <View className="mb-4">
              <Text className="text-muted-foreground text-sm mb-1">Address</Text>
              <TextInput
                className="bg-muted rounded-xl px-4 py-3 text-foreground"
                placeholder="Street address"
                placeholderTextColor="#71717a"
                value={profile.address}
                onChangeText={(text) =>
                  setProfile((prev) => ({ ...prev, address: text }))
                }
              />
            </View>

            {/* Phone */}
            <View>
              <Text className="text-muted-foreground text-sm mb-1">
                Phone Number
              </Text>
              <View className="flex-row items-center bg-muted rounded-xl px-4">
                <Phone size={18} color="#71717a" />
                <TextInput
                  className="flex-1 py-3 px-2 text-foreground"
                  placeholder="07123 456789"
                  placeholderTextColor="#71717a"
                  keyboardType="phone-pad"
                  value={profile.phone_number}
                  onChangeText={(text) =>
                    setProfile((prev) => ({ ...prev, phone_number: text }))
                  }
                />
              </View>
            </View>
          </View>
        </View>

        {/* Account Section */}
        <View className="mx-4 mt-4 mb-8 bg-card rounded-2xl border border-border overflow-hidden">
          <View className="p-4 border-b border-border">
            <Text className="text-foreground font-semibold">Account</Text>
          </View>

          <TouchableOpacity
            className="p-4 flex-row items-center justify-between border-b border-border"
            onPress={() => Alert.alert("Terms", "Terms of Service would open here.")}
          >
            <Text className="text-foreground">Terms of Service</Text>
            <ChevronRight size={20} color="#71717a" />
          </TouchableOpacity>

          <TouchableOpacity
            className="p-4 flex-row items-center justify-between border-b border-border"
            onPress={() => Alert.alert("Privacy", "Privacy Policy would open here.")}
          >
            <Text className="text-foreground">Privacy Policy</Text>
            <ChevronRight size={20} color="#71717a" />
          </TouchableOpacity>

          <TouchableOpacity
            className="p-4 flex-row items-center"
            onPress={handleLogout}
          >
            <LogOut size={20} color="#ef4444" />
            <Text className="text-red-500 font-medium ml-2">Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default SettingsScreen;
