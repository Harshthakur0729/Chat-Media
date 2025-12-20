import axios from "axios";

const API = axios.create({
    // Point 9: env se URL le raha hai
    baseURL: import.meta.env.VITE_BACKEND_URL,
    withCredentials: true, // Taaki login cookies backend tak jayein
});

// Har request ke saath token bhejne ke liye interceptor
API.interceptors.request.use((config) => {
    const token = localStorage.getItem("Token"); // Aapka save kiya hua Token
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default API;