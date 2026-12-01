//TODO: Refactor and improve code quality
import api from "@/config/axios-instance";
import type { ApiErrorResponse, ApiResponse } from "@/types/common-types";
import { AxiosError } from "axios";
import type { AxiosResponse } from "axios";

interface User {
  id: string;
  email: string;
  name: string;
  access: string;
  branch: string;
  role: string;
  role_name?: string | null;
  org_id: number;
  /**
   * The user's system-level role, resolved from the `system_roles` lookup.
   * "Admin" is the top level — the business role named "SuperAdmin" maps to it.
   * Already present in the /users/me payload; see `useIsAdmin` in @/lib/roles.
   */
  system_role: string | null;
}

export const getUserByEmail = async (): Promise<User> => {
  try {
    const response: AxiosResponse<ApiResponse<User>> = await api.get(
      "/users/me"
    );

    // Validate response structure
    if (!response.data) {
      throw new Error("Invalid response from server");
    }

    if (!response.data.success) {
      throw new Error(response.data.message || "Request failed");
    }

    if (!response.data.data) {
      throw new Error("No user data in response");
    }

    return response.data.data;
  } catch (error) {
    // Handle Axios errors
    if (error instanceof AxiosError) {
      const apiError = error.response?.data as ApiErrorResponse | undefined;

      if (error.response) {
        console.log("API Error:", apiError);
        // Server responded with error status
        throw new Error(
          apiError?.message ||
            `API Error: ${error.response.status} - ${error.response.statusText}`
        );
      } else if (error.request) {
        // Request was made but no response received
        console.log("Request Error:", error.request);
        throw new Error(
          "No response from server. Please check your connection."
        );
      }
    }

    // Re-throw validation errors or other errors
    if (error instanceof Error) {
      throw error;
    }

    // Unknown error
    throw new Error("An unexpected error occurred");
  }
};
