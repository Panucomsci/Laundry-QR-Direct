import axios from 'axios';

const API_URL = process.env.NODE_ENV === "development" ? "http://localhost:3000" : process.env.NEXT_PUBLIC_DOMAIN_URL;

const api = axios.create({
    baseURL: API_URL,
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
    },
    timeout: 30000
});

api.interceptors.request.use((config) => {
    // console.log("[REQUEST]", config.url, config.data);
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.data) return Promise.resolve(error.response);
        return Promise.reject(error);
    }
);

export { api };