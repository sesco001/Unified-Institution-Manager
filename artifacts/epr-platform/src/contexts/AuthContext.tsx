import { createContext, useContext } from "react";
import { useGetMe } from "@workspace/api-client-react";
import type { User } from "@workspace/api-client-react";

function getHomeRoute(user: User | null): string {
  if (!user) return "/";
  if (user.role === "super_admin") return "/dashboard";
  if (user.role === "student" || user.role === "parent") return "/portal";
  if (user.institutionId) return `/institutions/${user.institutionId}`;
  return "/dashboard";
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  refetch: () => void;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isTeacher: boolean;
  canManage: boolean;
  homeRoute: string;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  refetch: () => {},
  isAdmin: false,
  isSuperAdmin: false,
  isTeacher: false,
  canManage: false,
  homeRoute: "/",
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data, isLoading, refetch } = useGetMe({ query: { retry: false } });
  const user = (data as User) ?? null;

  const isSuperAdmin = user?.role === "super_admin";
  const isAdmin = user?.role === "admin" || isSuperAdmin;
  const isTeacher = user?.role === "teacher";
  const canManage = isAdmin;
  const homeRoute = getHomeRoute(user);

  return (
    <AuthContext.Provider value={{ user, isLoading, refetch, isAdmin, isSuperAdmin, isTeacher, canManage, homeRoute }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
