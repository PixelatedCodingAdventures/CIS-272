
import { createContext, useContext, useState, useEffect } from "react";

const UserContext = createContext(null);

import { api } from "../api";


export const UserProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkSession = async () => {
           try {
    const data = await api("/session");

    setUser(data.loggedIn ? data.user : null);

} catch (error) {
    console.error(error);
    setUser(null);

} finally {
    setLoading(false);
}
        };

        checkSession();
    }, []);

    return (
        <UserContext.Provider value={{
            user,
            setUser,
            loading
        }}>
            {children}
        </UserContext.Provider>
    );
};

// Custom hook to access user information
export const useUser = () => {
    return useContext(UserContext);
};
