import httpClient from "@/services/httpClient";

export interface AuthResponse {
  id: string;
  uid?: string;
  email: string;
  token?: string;
  role?: string;
  name?: string;
  bio?: string;
  profile_picture?: string | null;
  profileCompleted?: boolean;
  onboardingCompleted?: boolean;
  onboardingDismissed?: boolean;
  onboardingProgress?: number;
  activity?: Array<Record<string, unknown>>;
  travelerProfile?: Record<string, unknown> | null;
  organizationProfile?: Record<string, unknown> | null;
  guideProfile?: Record<string, unknown> | null;
  socialLinks?: {
    instagramUsername?: string | null;
    instagramProfileUrl?: string | null;
    isInstagramLinked?: boolean;
  };
  gender?: string | null;
  dateOfBirth?: string | null;
  residentialAddress?: string | null;
  emergencyContact?: {
    name: string;
    phone: string;
    relation: string;
  };
}

const persistToken = (token?: string) => {
  if (token) {
    localStorage.setItem("jwt_token", token);
  }
};

export const registerUser = async (
  email: string,
  password: string
): Promise<AuthResponse> => {
  try {
    const response = await httpClient.post<AuthResponse>("/register", {
      email,
      password,
    });
    persistToken(response.data.token);
    return response.data;
  } catch (error: unknown) {
    const axiosError = error as { response?: { data?: { error?: string } } };
    if (axiosError.response?.data?.error) {
      throw new Error(axiosError.response.data.error);
    }
    throw new Error("Registration failed");
  }
};

export const signInUser = async (
  email: string,
  password: string
): Promise<AuthResponse> => {
  try {
    const response = await httpClient.post<AuthResponse>("/login", {
      email,
      password,
    });
    persistToken(response.data.token);
    return response.data;
  } catch (error: unknown) {
    const axiosError = error as { response?: { data?: { error?: string } } };
    if (axiosError.response?.data?.error) {
      throw new Error(axiosError.response.data.error);
    }
    throw new Error("Sign in failed");
  }
};

export const googleOneTapLogin = async (
  credential: string
): Promise<AuthResponse> => {
  try {
    const response = await httpClient.post<AuthResponse>("/google/one-tap", {
      credential,
    });
    persistToken(response.data.token);
    return response.data;
  } catch (error: unknown) {
    const axiosError = error as { response?: { data?: { error?: string } } };
    if (axiosError.response?.data?.error) {
      throw new Error(axiosError.response.data.error);
    }
    throw new Error("Google One-Tap login failed");
  }
};

export const exchangeOAuthCode = async (code: string): Promise<string | null> => {
  try {
    const response = await httpClient.post<{ token?: string }>("/google/exchange", { code });
    if (response.data?.token) {
      persistToken(response.data.token);
      return response.data.token;
    }
    return null;
  } catch {
    return null;
  }
};

export const logoutUser = async () => {
  try {
    await httpClient.post("/logout");
  } catch (e) {
    console.error("Logout error", e);
  } finally {
    localStorage.removeItem("jwt_token");
  }
};

export const fetchCurrentUser = async (): Promise<AuthResponse> => {
  try {
    const response = await httpClient.get<AuthResponse>("/me");
    return response.data;
  } catch {
    throw new Error("Not authenticated");
  }
};
