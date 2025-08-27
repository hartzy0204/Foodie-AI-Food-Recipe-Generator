import React, { useState } from "react";
import { ScrollView, Alert, View, RefreshControl } from "react-native";
import {
  Text,
  TextInput,
  Button,
  Card,
  Divider,
  ActivityIndicator,
  IconButton,
} from "react-native-paper";
import { MaterialIcons } from "@expo/vector-icons";
import tw from "twrnc";
import { getRecipe, Recipe } from "../services/prompt";

// Define error types for better error handling
type AppError = {
  type: "network" | "parsing" | "api" | "validation" | "unknown";
  message: string;
};

export default function RecipeScreen() {
  const [ingredients, setIngredients] = useState("");
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRecipe = async () => {
    if (!ingredients.trim()) {
      Alert.alert("Error", "Please enter some ingredients or a dish name");
      return;
    }

    setLoading(true);
    setRecipe(null);
    setError(null);

    try {
      const result = await getRecipe(ingredients);
      if (result) {
        setRecipe(result);
      } else {
        setError({
          type: "api",
          message:
            "Could not generate a recipe with those ingredients. Please try different ones.",
        });
      }
    } catch (err: any) {
      const errorMessage =
        err.message || "Failed to fetch recipe. Please try again.";

      let errorType: AppError["type"] = "unknown";
      if (errorMessage.includes("JSON")) errorType = "parsing";
      else if (
        errorMessage.includes("network") ||
        errorMessage.includes("fetch")
      )
        errorType = "network";

      setError({
        type: errorType,
        message: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  const retryFetch = () => {
    if (ingredients.trim()) {
      fetchRecipe();
    }
  };

  const clearAll = () => {
    setIngredients("");
    setRecipe(null);
    setError(null);
  };

  const onRefresh = () => {
    if (recipe || error) {
      setRefreshing(true);
      setTimeout(() => {
        setRefreshing(false);
        retryFetch();
      }, 1000);
    }
  };

  return (
    <ScrollView
      style={tw`p-5 bg-gray-50 mb-4`}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#3B82F6"]}
        />
      }
    >
      {/* Header */}
      <View style={tw`items-center mb-6`}>
        <MaterialIcons
          name="restaurant"
          size={42}
          color="#3B82F6"
          style={tw`mb-2`}
        />
        <Text
          variant="headlineMedium"
          style={tw`font-bold text-blue-600 text-center mb-1`}
        >
          Foodie AI Recipe Generator
        </Text>
        <Text variant="bodyMedium" style={tw`text-gray-600 text-center`}>
          Enter ingredients or a dish name, and we'll create a delicious recipe!
        </Text>
      </View>

      {/* Input Section */}
      <Card style={tw`mb-6 shadow-md`}>
        <Card.Content>
          <Text
            variant="titleMedium"
            style={tw`mb-3 font-semibold text-gray-700`}
          >
            What would you like to cook?
          </Text>

          <View style={tw`relative`}>
            <TextInput
              label="Ingredients or dish name (e.g., chicken, rice, garlic or 'spaghetti carbonara')"
              value={ingredients}
              onChangeText={setIngredients}
              mode="outlined"
              multiline
              numberOfLines={2}
              style={tw`mb-4`}
              right={
                ingredients ? (
                  <TextInput.Icon icon="close" onPress={clearAll} />
                ) : null
              }
              outlineColor="#E5E7EB"
              activeOutlineColor="#3B82F6"
            />
          </View>

          <Button
            mode="contained"
            onPress={fetchRecipe}
            disabled={loading || !ingredients.trim()}
            loading={loading}
            icon="chef-hat"
            style={tw`rounded-lg shadow-sm`}
            contentStyle={tw`py-2`}
            labelStyle={tw`text-white font-bold`}
          >
            {loading ? "Cooking..." : "Generate Recipe"}
          </Button>
        </Card.Content>
      </Card>

      {/* Loading State */}
      {loading && (
        <View style={tw`items-center py-8`}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text variant="bodyMedium" style={tw`text-gray-600 mt-3`}>
            Cooking up something delicious...
          </Text>
        </View>
      )}

      {/* Error State */}
      {error && !loading && (
        <Card style={tw`mb-6 border-l-4 border-red-500`}>
          <Card.Content style={tw`py-6`}>
            <View style={tw`flex-row items-center mb-3`}>
              <MaterialIcons name="error-outline" size={24} color="#EF4444" />
              <Text
                variant="titleMedium"
                style={tw`font-semibold text-red-600 ml-2`}
              >
                Oops! Something went wrong
              </Text>
            </View>

            <Text variant="bodyMedium" style={tw`text-gray-700 mb-4`}>
              {error.message}
            </Text>

            <Button
              mode="outlined"
              onPress={retryFetch}
              icon="refresh"
              style={tw`mt-2`}
            >
              Try Again
            </Button>
          </Card.Content>
        </Card>
      )}

      {/* Recipe Display */}
      {recipe && !loading && (
        <Card style={tw`mb-6 shadow-md`}>
          <Card.Content>
            {/* Recipe Title */}
            <View style={tw`items-center mb-4`}>
              <MaterialIcons
                name="emoji-food-beverage"
                size={32}
                color="#10B981"
                style={tw`mb-2`}
              />
              <Text
                variant="headlineSmall"
                style={tw`font-bold text-green-600 text-center`}
              >
                {recipe.title}
              </Text>
            </View>

            {/* Metadata */}
            <View
              style={tw`flex-row justify-around mb-4 bg-gray-100 p-3 rounded-lg`}
            >
              <View style={tw`items-center`}>
                <MaterialIcons name="timer" size={20} color="#6B7280" />
                <Text variant="bodySmall" style={tw`text-gray-600 mt-1`}>
                  {recipe.cookTime}
                </Text>
              </View>
              <View style={tw`items-center`}>
                <MaterialIcons name="people" size={20} color="#6B7280" />
                <Text variant="bodySmall" style={tw`text-gray-600 mt-1`}>
                  {recipe.servings} servings
                </Text>
              </View>
              <View style={tw`items-center`}>
                <MaterialIcons name="list" size={20} color="#6B7280" />
                <Text variant="bodySmall" style={tw`text-gray-600 mt-1`}>
                  {recipe.ingredients.length} ingredients
                </Text>
              </View>
            </View>

            {/* Ingredients */}
            <View style={tw`mb-6`}>
              <View style={tw`flex-row items-center mb-3`}>
                <MaterialIcons name="list-alt" size={22} color="#EF4444" />
                <Text
                  variant="titleMedium"
                  style={tw`font-semibold text-red-600 ml-2`}
                >
                  Ingredients
                </Text>
              </View>

              <Divider style={tw`mb-3`} />

              {recipe.ingredients.map((ing: string, idx: number) => (
                <View key={idx} style={tw`flex-row items-start mb-2`}>
                  <MaterialIcons
                    name="circle"
                    size={8}
                    color="#3B82F6"
                    style={tw`mt-2 mr-3`}
                  />
                  <Text variant="bodyMedium" style={tw`flex-1 text-gray-700`}>
                    {ing}
                  </Text>
                </View>
              ))}
            </View>

            {/* Steps */}
            <View>
              <View style={tw`flex-row items-center mb-3`}>
                <MaterialIcons
                  name="format-list-numbered"
                  size={22}
                  color="#8B5CF6"
                />
                <Text
                  variant="titleMedium"
                  style={tw`font-semibold text-purple-600 ml-2`}
                >
                  Instructions
                </Text>
              </View>

              <Divider style={tw`mb-3`} />

              {recipe.steps.map((step: string, idx: number) => (
                <View key={idx} style={tw`flex-row items-start mb-3`}>
                  <View
                    style={tw`bg-blue-100 w-7 h-7 rounded-full items-center justify-center mr-3 mt-1`}
                  >
                    <Text
                      variant="labelSmall"
                      style={tw`text-blue-600 font-bold`}
                    >
                      {idx + 1}
                    </Text>
                  </View>
                  <Text variant="bodyMedium" style={tw`flex-1 text-gray-700`}>
                    {step}
                  </Text>
                </View>
              ))}
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Empty State */}
      {!recipe && !loading && !error && (
        <Card style={tw`mb-6`}>
          <Card.Content style={tw`items-center py-10`}>
            <MaterialIcons
              name="restaurant-menu"
              size={48}
              color="#9CA3AF"
              style={tw`mb-3`}
            />
            <Text
              variant="titleMedium"
              style={tw`text-gray-500 text-center mb-2`}
            >
              Let's get cooking!
            </Text>
            <Text variant="bodyLarge" style={tw`text-gray-400 text-center`}>
              Enter ingredients or a dish name above to generate a delicious
              recipe!
            </Text>
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
}
