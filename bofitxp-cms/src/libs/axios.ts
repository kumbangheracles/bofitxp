import axios, { type AxiosResponse } from "axios";
import Cookies from "js-cookie";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:3000/api",
});

console.log("API URL: ", api.getUri());

api.interceptors.request.use((config) => {
  const token = Cookies.get("_auth");
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      Cookies.remove("_auth");
      Cookies.remove("_auth_state");
      window.location.replace("/login");
    }
    return Promise.reject(error);
  },
);

export const unwrap = <T>(res: AxiosResponse): T => res.data.data as T;

export const unwrapPaginated = <T>(res: AxiosResponse) =>
  ({ data: res.data.data, pagination: res.data.pagination }) as {
    data: T[];
    pagination: { current: number; total: number; totalPages: number };
  };

export const getErrorMessage = (
  e: unknown,
  fallback = "Something went wrong",
) =>
  axios.isAxiosError(e)
    ? (e.response?.data?.message ?? fallback)
    : e instanceof Error
      ? e.message
      : fallback;
