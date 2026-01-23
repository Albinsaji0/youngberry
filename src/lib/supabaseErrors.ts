/**
 * Supabase error handling utilities
 * Provides user-friendly error messages for common database errors
 */

export interface ParsedSupabaseError {
  title: string;
  message: string;
  isRLS: boolean;
  isAuth: boolean;
  isNotFound: boolean;
  isNetwork: boolean;
  code?: string;
}

/**
 * Common Supabase/PostgreSQL error codes and their meanings
 */
const ERROR_CODES: Record<string, { title: string; message: string }> = {
  // RLS errors
  "42501": {
    title: "Permission Denied",
    message: "You don't have permission to perform this action. Please ensure you're logged in with the correct account.",
  },
  // Unique violation
  "23505": {
    title: "Duplicate Entry",
    message: "This record already exists. Please check for duplicates.",
  },
  // Foreign key violation
  "23503": {
    title: "Reference Error",
    message: "This record is linked to other data and cannot be modified.",
  },
  // Not null violation
  "23502": {
    title: "Missing Required Field",
    message: "A required field is missing. Please fill in all required fields.",
  },
  // Check constraint violation
  "23514": {
    title: "Invalid Data",
    message: "The data provided doesn't meet the required criteria.",
  },
  // Invalid text representation (e.g., bad UUID)
  "22P02": {
    title: "Invalid Format",
    message: "The data format is invalid. Please check your input.",
  },
  // Connection errors
  "08000": {
    title: "Connection Error",
    message: "Unable to connect to the server. Please check your internet connection.",
  },
  "08003": {
    title: "Connection Lost",
    message: "The connection was lost. Please try again.",
  },
};

/**
 * Parse a Supabase error and return user-friendly details
 */
export function parseSupabaseError(error: unknown): ParsedSupabaseError {
  // Default error
  const defaultError: ParsedSupabaseError = {
    title: "Error",
    message: "An unexpected error occurred. Please try again.",
    isRLS: false,
    isAuth: false,
    isNotFound: false,
    isNetwork: false,
  };

  if (!error) return defaultError;

  // Handle string errors
  if (typeof error === "string") {
    if (error.includes("row-level security") || error.includes("RLS")) {
      return {
        title: "Access Denied",
        message: "You don't have permission to access this data. Please ensure you're logged in.",
        isRLS: true,
        isAuth: false,
        isNotFound: false,
        isNetwork: false,
      };
    }
    return { ...defaultError, message: error };
  }

  // Handle Error objects
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();

    // Network errors
    if (msg.includes("fetch") || msg.includes("network") || msg.includes("failed to fetch")) {
      return {
        title: "Network Error",
        message: "Unable to connect. Please check your internet connection and try again.",
        isRLS: false,
        isAuth: false,
        isNotFound: false,
        isNetwork: true,
      };
    }

    // RLS errors
    if (msg.includes("row-level security") || msg.includes("rls") || msg.includes("policy")) {
      return {
        title: "Access Denied",
        message: "You don't have permission to access this data. Please ensure you're logged in with the correct account.",
        isRLS: true,
        isAuth: false,
        isNotFound: false,
        isNetwork: false,
      };
    }

    // Auth errors
    if (msg.includes("jwt") || msg.includes("token") || msg.includes("auth") || msg.includes("not authenticated")) {
      return {
        title: "Authentication Required",
        message: "Your session has expired or you're not logged in. Please log in again.",
        isRLS: false,
        isAuth: true,
        isNotFound: false,
        isNetwork: false,
      };
    }

    // Not found
    if (msg.includes("not found") || msg.includes("no rows")) {
      return {
        title: "Not Found",
        message: "The requested item could not be found.",
        isRLS: false,
        isAuth: false,
        isNotFound: true,
        isNetwork: false,
      };
    }
  }

  // Handle Supabase error objects with code
  const supabaseError = error as { code?: string; message?: string; details?: string; hint?: string };
  
  if (supabaseError.code && ERROR_CODES[supabaseError.code]) {
    const knownError = ERROR_CODES[supabaseError.code];
    return {
      ...knownError,
      isRLS: supabaseError.code === "42501",
      isAuth: false,
      isNotFound: false,
      isNetwork: supabaseError.code.startsWith("08"),
      code: supabaseError.code,
    };
  }

  // Check message for RLS patterns
  if (supabaseError.message) {
    const msg = supabaseError.message.toLowerCase();
    if (msg.includes("row-level security") || msg.includes("violates row-level security policy")) {
      return {
        title: "Access Denied",
        message: "You don't have permission to perform this action. This may be because the data belongs to another user.",
        isRLS: true,
        isAuth: false,
        isNotFound: false,
        isNetwork: false,
        code: supabaseError.code,
      };
    }
  }

  // Return default with original message if available
  return {
    ...defaultError,
    message: supabaseError.message || defaultError.message,
    code: supabaseError.code,
  };
}

/**
 * Get a toast-friendly error object
 */
export function getErrorToast(error: unknown): { title: string; description: string; variant: "destructive" } {
  const parsed = parseSupabaseError(error);
  return {
    title: parsed.title,
    description: parsed.message,
    variant: "destructive",
  };
}

/**
 * Check if an error is an RLS/permission error
 */
export function isRLSError(error: unknown): boolean {
  return parseSupabaseError(error).isRLS;
}

/**
 * Check if an error is an authentication error
 */
export function isAuthError(error: unknown): boolean {
  return parseSupabaseError(error).isAuth;
}
