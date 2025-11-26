import { toast } from "@/hooks/use-toast";

/**
 * Handle API errors with user-friendly messages
 * @param error - The error object
 * @param context - Context about what was being attempted
 */
export const handleApiError = (error: any, context: string = "operation") => {
  console.error(`Error during ${context}:`, error);
  
  // Extract meaningful error message
  let message = "An unexpected error occurred. Please try again.";
  
  if (error?.message) {
    // Only show Supabase errors if they're user-friendly
    if (error.message.includes("row-level security") || error.message.includes("permission")) {
      message = "You don't have permission to perform this action.";
    } else if (error.message.includes("duplicate") || error.message.includes("unique")) {
      message = "This item already exists.";
    } else if (error.message.includes("foreign key") || error.message.includes("violates")) {
      message = "Cannot complete this action due to related data.";
    } else if (error.message.includes("network") || error.message.includes("fetch")) {
      message = "Network error. Please check your connection.";
    } else if (!error.message.includes("Error:")) {
      // Show the message if it doesn't look like a technical error
      message = error.message;
    }
  }
  
  toast({
    title: "Something went wrong",
    description: message,
    variant: "destructive"
  });
};

/**
 * Wrap async operations with error handling
 * @param operation - The async function to execute
 * @param context - Context about what's being attempted
 * @param onError - Optional custom error handler
 */
export const withErrorHandling = async <T>(
  operation: () => Promise<T>,
  context: string = "operation",
  onError?: (error: any) => void
): Promise<T | null> => {
  try {
    return await operation();
  } catch (error) {
    if (onError) {
      onError(error);
    } else {
      handleApiError(error, context);
    }
    return null;
  }
};
