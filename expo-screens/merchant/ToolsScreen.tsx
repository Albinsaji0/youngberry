import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Calculator, Copy, Tag, Percent, PoundSterling } from "lucide-react-native";

interface DealTemplate {
  id: string;
  name: string;
  description: string;
  discountType: string;
  discountValue: string;
}

const DEAL_TEMPLATES: DealTemplate[] = [
  {
    id: "1",
    name: "Student Happy Hour",
    description: "20% off all drinks between 4-7pm",
    discountType: "percent",
    discountValue: "20",
  },
  {
    id: "2",
    name: "Lunch Deal",
    description: "£2 off any main meal before 2pm",
    discountType: "fixed",
    discountValue: "2",
  },
  {
    id: "3",
    name: "Weekend Special",
    description: "15% off entire bill on Saturdays",
    discountType: "percent",
    discountValue: "15",
  },
  {
    id: "4",
    name: "First Visit Offer",
    description: "25% off for first-time customers",
    discountType: "percent",
    discountValue: "25",
  },
  {
    id: "5",
    name: "Coffee & Cake Combo",
    description: "Buy any coffee, get cake half price",
    discountType: "percent",
    discountValue: "50",
  },
];

export function ToolsScreen() {
  const [originalPrice, setOriginalPrice] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");

  const numOriginal = parseFloat(originalPrice) || 0;
  const numDiscount = parseFloat(discountPercent) || 0;

  const savings = (numOriginal * numDiscount) / 100;
  const finalPrice = numOriginal - savings;

  const handleCopyTemplate = (template: DealTemplate) => {
    Alert.alert(
      "Template Copied",
      `"${template.name}" template details have been copied. You can now use this as a starting point for your new deal.`,
      [{ text: "OK" }]
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <View className="px-4 py-3 border-b border-border">
        <Text className="text-2xl font-bold text-foreground">Tools</Text>
        <Text className="text-muted-foreground text-sm">
          Helpful utilities for your business
        </Text>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Discount Calculator */}
        <View className="mx-4 mt-4 bg-card rounded-2xl p-4 border border-border">
          <View className="flex-row items-center mb-4">
            <View className="bg-primary/10 rounded-full p-2 mr-3">
              <Calculator size={24} color="#8b5cf6" />
            </View>
            <View>
              <Text className="text-foreground font-semibold text-lg">
                Discount Calculator
              </Text>
              <Text className="text-muted-foreground text-sm">
                Calculate final price & savings
              </Text>
            </View>
          </View>

          {/* Original Price Input */}
          <View className="mb-3">
            <Text className="text-foreground text-sm mb-1">Original Price</Text>
            <View className="flex-row items-center bg-muted rounded-xl px-3">
              <PoundSterling size={18} color="#71717a" />
              <TextInput
                className="flex-1 py-3 px-2 text-foreground text-lg"
                placeholder="0.00"
                placeholderTextColor="#71717a"
                keyboardType="decimal-pad"
                value={originalPrice}
                onChangeText={setOriginalPrice}
              />
            </View>
          </View>

          {/* Discount Percent Input */}
          <View className="mb-4">
            <Text className="text-foreground text-sm mb-1">Discount Percent</Text>
            <View className="flex-row items-center bg-muted rounded-xl px-3">
              <Percent size={18} color="#71717a" />
              <TextInput
                className="flex-1 py-3 px-2 text-foreground text-lg"
                placeholder="0"
                placeholderTextColor="#71717a"
                keyboardType="decimal-pad"
                value={discountPercent}
                onChangeText={setDiscountPercent}
                maxLength={3}
              />
            </View>
          </View>

          {/* Results */}
          <View className="bg-primary/5 rounded-xl p-4">
            <View className="flex-row justify-between mb-2">
              <Text className="text-muted-foreground">You Save:</Text>
              <Text className="text-green-500 font-bold text-lg">
                £{savings.toFixed(2)}
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-muted-foreground">Final Price:</Text>
              <Text className="text-foreground font-bold text-xl">
                £{finalPrice.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        {/* Deal Templates */}
        <View className="mx-4 mt-6 mb-6">
          <View className="flex-row items-center mb-4">
            <Tag size={20} color="#8b5cf6" />
            <Text className="text-foreground font-semibold text-lg ml-2">
              Deal Templates
            </Text>
          </View>
          <Text className="text-muted-foreground text-sm mb-4">
            Quick-start templates for popular deal types
          </Text>

          {DEAL_TEMPLATES.map((template) => (
            <View
              key={template.id}
              className="bg-card rounded-xl p-4 border border-border mb-3"
            >
              <View className="flex-row items-start justify-between">
                <View className="flex-1 mr-3">
                  <Text className="text-foreground font-medium">
                    {template.name}
                  </Text>
                  <Text className="text-muted-foreground text-sm mt-1">
                    {template.description}
                  </Text>
                  <View className="flex-row items-center mt-2">
                    <View className="bg-primary/10 rounded-full px-2 py-1">
                      <Text className="text-primary text-xs font-medium">
                        {template.discountType === "percent"
                          ? `${template.discountValue}% off`
                          : `£${template.discountValue} off`}
                      </Text>
                    </View>
                  </View>
                </View>
                <TouchableOpacity
                  className="bg-primary/10 rounded-full p-2"
                  onPress={() => handleCopyTemplate(template)}
                  activeOpacity={0.7}
                >
                  <Copy size={18} color="#8b5cf6" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default ToolsScreen;
