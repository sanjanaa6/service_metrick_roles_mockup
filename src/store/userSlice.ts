import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { User } from "@/types/common-types";
import { getUserByEmail } from "@/services/queries/getCurrentUser";
import { mockStore } from "@/data/mock-store";

export const DEFAULT_MOCK_USER: User = {
  id: "353",
  name: "Sanjana",
  email: "sanjana@gmail.com",
  role_name: "SuperAdmin",
  system_role: "Admin",
  org_id: 1,
};

export const ACCOUNTS_EXEC_MOCK_USER: User = {
  id: "354",
  name: "Kavya",
  email: "kavya@nanditoyota.com",
  role_name: "Accounts Executive",
  system_role: "Finance",
  org_id: 1,
};

export const TEAM_LEAD_MOCK_USER: User = {
  id: "355",
  name: "Aravind Menon",
  email: "aravind.tl@nanditoyota.com",
  role_name: "Team Lead",
  system_role: "Manager",
  org_id: 1,
};

interface UserState {
  data: User | null;
  loading: boolean;
  error: string | null;
}

const initialState: UserState = {
  data: DEFAULT_MOCK_USER,
  loading: false,
  error: null,
};

export const fetchCurrentUser = createAsyncThunk<User>(
  "user/fetchCurrentUser",
  async () => {
    const user = await getUserByEmail();
    return user;
  },
);

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setMockUser(state, action: PayloadAction<User>) {
      mockStore.activeRoleId =
        action.payload.role_name === "Accounts Executive"
          ? 15
          : action.payload.role_name === "Team Lead"
            ? 16
            : 1;
      state.data = action.payload;
      state.error = null;
      state.loading = false;
    },
    logout(state) {
      state.data = null;
      state.error = null;
      state.loading = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchCurrentUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Failed to fetch user";
      });
  },
});

export const { setMockUser, logout } = userSlice.actions;
export default userSlice.reducer;
