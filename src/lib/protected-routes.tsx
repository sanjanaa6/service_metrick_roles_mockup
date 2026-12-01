import { useDispatch, useSelector } from "react-redux";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { paths } from "@/config/paths";
import {
  ACCOUNTS_EXEC_MOCK_USER,
  DEFAULT_MOCK_USER,
  TEAM_LEAD_MOCK_USER,
  logout as logoutRedux,
  setMockUser,
} from "@/store/userSlice";
import type { AppDispatch, RootState } from "@/store/store";
import type { LoginInput } from "@/lib/auth-types";
import { useState } from "react";

export const useUser = () => {
  const user = useSelector((state: RootState) => state.user.data);
  return {
    data: user
      ? {
          user: {
            uid: String(user.id ?? "353"),
            email: user.email,
          },
        }
      : { user: null },
    isLoading: false,
  };
};

export const useLogin = () => {
  const dispatch = useDispatch<AppDispatch>();
  const [isPending, setIsPending] = useState(false);

  const mutateAsync = async (data: LoginInput) => {
    setIsPending(true);
    try {
      const email = data.email.trim().toLowerCase();
      const isAccountsExec =
        email.includes("kavya") || email.includes("account");
      const isTeamLead =
        email.includes("aravind") || email.includes("tl@") || email.includes("teamlead");
      if (
        (email === "sanjana@gmail.com" ||
          email === "kavya@nanditoyota.com" ||
          email === "aravind.tl@nanditoyota.com") &&
        data.password !== "sanjana_singh@6"
      ) {
        return { user: null, error: { message: "Invalid credentials" } };
      }
      const selectedUser = isAccountsExec
        ? {
            ...ACCOUNTS_EXEC_MOCK_USER,
            email: data.email.trim() || ACCOUNTS_EXEC_MOCK_USER.email,
          }
        : isTeamLead
          ? {
              ...TEAM_LEAD_MOCK_USER,
              email: data.email.trim() || TEAM_LEAD_MOCK_USER.email,
            }
          : {
              ...DEFAULT_MOCK_USER,
              email: data.email.trim() || DEFAULT_MOCK_USER.email,
            };
      dispatch(setMockUser(selectedUser));
      return {
        user: { uid: String(selectedUser.id), email: selectedUser.email },
        error: null,
      };
    } finally {
      setIsPending(false);
    }
  };

  return { mutateAsync, isPending };
};

export const useLogout = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const mutateAsync = async () => {
    dispatch(logoutRedux());
    navigate(paths.auth.login.getHref(), { replace: true });
  };

  return {
    mutateAsync,
    mutate: () => {
      void mutateAsync();
    },
  };
};

export const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const user = useSelector((state: RootState) => state.user.data);
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        to={paths.auth.login.getHref(location.pathname)}
        replace
      />
    );
  }

  return <>{children}</>;
};
