import { useGetCurrentUser } from "@workspace/api-client-react";

export function useAuth() {
  const { data: user, isLoading } = useGetCurrentUser({
    query: { retry: false },
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    isAdmin: user?.role === "admin",
  };
}
