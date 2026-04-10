import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const getUserFromStorage = () => JSON.parse(localStorage.getItem('user') || 'null');

export const fetchUserProfile = createAsyncThunk('user/fetchProfile', async () => {
  const token = localStorage.getItem('token');
  const response = await axios.get('/api/auth/profile', {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
});

const userSlice = createSlice({
  name: 'user',
  initialState: {
    profile: getUserFromStorage(),
    stats: {
      totalUsage: 0,
      remainingCredits: 0,
      monthlyUsage: 0,
    },
    isLoading: false,
    error: null,
  },
  reducers: {
    updateStats: (state, action) => {
      state.stats = { ...state.stats, ...action.payload };
    },
    clearUserError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserProfile.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.profile = action.payload;
        state.stats = action.payload.stats;
        localStorage.setItem('user', JSON.stringify(action.payload));
      })
      .addCase(fetchUserProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message;
      });
  },
});

export const { updateStats, clearUserError } = userSlice.actions;
export default userSlice.reducer;