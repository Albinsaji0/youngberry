import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Send,
  MessageSquare,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
} from "lucide-react-native";
import { supabase } from "@/integrations/supabase/client";
import { useBusiness } from "@/hooks/useBusiness";
import { format } from "date-fns";

interface SupportRequest {
  id: string;
  subject: string;
  message: string;
  status: string;
  admin_response: string | null;
  created_at: string;
  resolved_at: string | null;
}

export function SupportScreen() {
  const { business, loading: businessLoading } = useBusiness();
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const fetchRequests = useCallback(async () => {
    if (!business?.id) return;

    try {
      const { data, error } = await supabase
        .from("support_request")
        .select("*")
        .eq("business_id", business.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRequests(data ?? []);
    } catch (err) {
      console.error("Error fetching support requests:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [business?.id]);

  useEffect(() => {
    if (business?.id) {
      fetchRequests();
    }
  }, [business?.id, fetchRequests]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchRequests();
  }, [fetchRequests]);

  const handleSubmit = async () => {
    if (!subject.trim() || !message.trim()) {
      Alert.alert("Error", "Please fill in both subject and message.");
      return;
    }

    if (!business?.id) {
      Alert.alert("Error", "Business not found.");
      return;
    }

    setSubmitting(true);

    try {
      const { error } = await supabase.from("support_request").insert({
        business_id: business.id,
        subject: subject.trim(),
        message: message.trim(),
        role: "business",
        status: "open",
      });

      if (error) throw error;

      Alert.alert("Success", "Your support request has been submitted.");
      setSubject("");
      setMessage("");
      fetchRequests();
    } catch (err) {
      console.error("Error submitting support request:", err);
      Alert.alert("Error", "Failed to submit request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open":
        return {
          icon: <Clock size={14} color="#f59e0b" />,
          text: "Open",
          bgColor: "bg-amber-500/10",
          textColor: "text-amber-500",
        };
      case "in_progress":
        return {
          icon: <AlertCircle size={14} color="#3b82f6" />,
          text: "In Progress",
          bgColor: "bg-blue-500/10",
          textColor: "text-blue-500",
        };
      case "resolved":
        return {
          icon: <CheckCircle size={14} color="#22c55e" />,
          text: "Resolved",
          bgColor: "bg-green-500/10",
          textColor: "text-green-500",
        };
      case "closed":
        return {
          icon: <XCircle size={14} color="#71717a" />,
          text: "Closed",
          bgColor: "bg-zinc-500/10",
          textColor: "text-zinc-500",
        };
      default:
        return {
          icon: <Clock size={14} color="#71717a" />,
          text: status,
          bgColor: "bg-zinc-500/10",
          textColor: "text-zinc-500",
        };
    }
  };

  const renderRequest = ({ item }: { item: SupportRequest }) => {
    const badge = getStatusBadge(item.status);

    return (
      <View className="bg-card rounded-xl p-4 border border-border mb-3">
        <View className="flex-row items-start justify-between mb-2">
          <Text className="text-foreground font-medium flex-1 mr-2" numberOfLines={2}>
            {item.subject}
          </Text>
          <View className={`flex-row items-center px-2 py-1 rounded-full ${badge.bgColor}`}>
            {badge.icon}
            <Text className={`text-xs ml-1 ${badge.textColor}`}>{badge.text}</Text>
          </View>
        </View>
        
        <Text className="text-muted-foreground text-sm" numberOfLines={3}>
          {item.message}
        </Text>

        {item.admin_response && (
          <View className="mt-3 bg-primary/5 rounded-lg p-3">
            <Text className="text-primary text-xs font-medium mb-1">Admin Response:</Text>
            <Text className="text-foreground text-sm">{item.admin_response}</Text>
          </View>
        )}

        <Text className="text-muted-foreground text-xs mt-2">
          {format(new Date(item.created_at), "MMM d, yyyy 'at' h:mm a")}
        </Text>
      </View>
    );
  };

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
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View className="px-4 py-3 border-b border-border">
          <Text className="text-2xl font-bold text-foreground">Support</Text>
          <Text className="text-muted-foreground text-sm">
            Get help from our team
          </Text>
        </View>

        <FlatList
          data={requests}
          renderItem={renderRequest}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListHeaderComponent={
            <View className="bg-card rounded-2xl p-4 border border-border mb-4">
              <View className="flex-row items-center mb-4">
                <View className="bg-primary/10 rounded-full p-2 mr-3">
                  <MessageSquare size={20} color="#8b5cf6" />
                </View>
                <Text className="text-foreground font-semibold">
                  New Support Request
                </Text>
              </View>

              <TextInput
                className="bg-muted rounded-xl px-4 py-3 text-foreground mb-3"
                placeholder="Subject"
                placeholderTextColor="#71717a"
                value={subject}
                onChangeText={setSubject}
              />

              <TextInput
                className="bg-muted rounded-xl px-4 py-3 text-foreground mb-4"
                placeholder="Describe your issue or question..."
                placeholderTextColor="#71717a"
                value={message}
                onChangeText={setMessage}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                style={{ minHeight: 100 }}
              />

              <TouchableOpacity
                className={`rounded-xl py-3 flex-row items-center justify-center ${
                  submitting ? "bg-primary/50" : "bg-primary"
                }`}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.8}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Send size={18} color="#fff" />
                    <Text className="text-primary-foreground font-semibold ml-2">
                      Submit Request
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          }
          ListEmptyComponent={
            <View className="items-center justify-center p-8">
              <Text className="text-muted-foreground text-center">
                No support requests yet.
              </Text>
            </View>
          }
          contentContainerStyle={{ padding: 16 }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default SupportScreen;
