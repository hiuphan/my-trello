import axios from "axios";

export const API_URL = "http://localhost:4000";

export const signup = async (email) => {
  return axios.post(`${API_URL}/auth/signup`, { email });
};

export const signin = async (email, code) => {
  return axios.post(`${API_URL}/auth/signin`, { email, verificationCode: code });
};

export const getBoards = async (token) => {
  return axios.get(`${API_URL}/boards`, { headers: { Authorization: `Bearer ${token}` } });
};
