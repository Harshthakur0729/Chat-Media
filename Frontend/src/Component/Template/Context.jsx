import React, { createContext, useState, useEffect } from "react";
import axios from "axios";

// Context create karein
export const UserDataContext = createContext(null);

const API = import.meta.env.VITE_BACKEND_URL;

export const UserDataProvider = ({ children }) => {
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!API) {
            console.error("❌ API URL missing in .env file!");
            return;
        }

        const fetchUser = async () => {
            try {
                const res = await axios.get(`${API}/user/profile`, {
                    withCredentials: true
                });
                setUserData(res.data.user || res.data);
            } catch (err) {
                console.error("❌ Error fetching user:", err);
                setUserData(null);
            } finally {
                setLoading(false);
            }
        };
        fetchUser();
    }, []);

    return (
        <UserDataContext.Provider value={{ userData, loading, setUserData }}>
            {children}
        </UserDataContext.Provider>
    );
};

export default UserDataProvider;