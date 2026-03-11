import { createContext, useState, useEffect, useContext } from 'react';
import api from '../api/axiosConfig';
import { jwtDecode } from "jwt-decode";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('jwt_token'));
    const [loading, setLoading] = useState(true);

    const isTokenValid = (jwt) => {
        try {
            const decoded = jwtDecode(jwt);
            const currentTime = Date.now() / 1000;
            return decoded.exp > currentTime;
        } catch (error) {
            return false;
        }
    };

    // --- NEW: Function to manually refresh user data ---
    const refreshUser = async () => {
        try {
            const response = await api.get('/api/users/me');
            setUser(response.data);
            
            // Optionally update companyId in local storage if it changed
            const companyId = response.data.company?.companyId || response.data.companyId;
            if (companyId) {
                localStorage.setItem('selectedCompanyId', companyId);
            }
            
            return response.data;
        } catch (error) {
            console.error("Failed to refresh user data", error);
            // If the token expired or user was deleted, log them out
            if (error.response?.status === 401) {
                logout();
            }
            return null;
        }
    };

    useEffect(() => {
        const initAuth = async () => {
            const storedToken = localStorage.getItem('jwt_token');
            
            if (storedToken && isTokenValid(storedToken)) {
                setToken(storedToken);
                try {
                    const response = await api.get('/api/users/me');
                    setUser(response.data);
                } catch (error) {
                    logout();
                }
            } else {
                logout();
            }
            setLoading(false);
        };
        initAuth();
    }, []);

    const login = async (email, password) => {
        try {
            const response = await api.post('/auth/login', { email, password });
            
            if (response.data.status === '2FA_REQUIRED') {
                return { 
                    success: false, 
                    status: '2FA_REQUIRED',
                    message: 'Please enter your 2FA code' 
                };
            }

            const newToken = response.data.token;

            // 1. Save Token & Attach to Axios
            localStorage.setItem('jwt_token', newToken);
            setToken(newToken);
            api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;

            // 2. EXTRACT THE REAL ROLE FROM THE TOKEN
            try {
                const payloadBase64 = newToken.split('.')[1];
                const decodedJson = atob(payloadBase64);
                const decodedPayload = JSON.parse(decodedJson);
                
                const realRole = decodedPayload.role || 'STAFF'; 
                localStorage.setItem('userRole', realRole.toUpperCase());
                
            } catch (decodeError) {
                console.error("Failed to decode JWT token:", decodeError);
                localStorage.setItem('userRole', 'STAFF'); 
            }

            // 3. Fetch User Profile to get the Company ID
            const profileResponse = await api.get('/api/users/me');
            const userData = profileResponse.data;
            
            const companyId = userData.company?.companyId || userData.companyId;
            if (companyId) {
                localStorage.setItem('selectedCompanyId', companyId);
            }

            setUser(userData);

            return { 
                success: true, 
                status: 'SUCCESS',
                role: localStorage.getItem('userRole'), 
                companyId: companyId 
            };

        } catch (error) {
            return { 
                success: false, 
                status: 'ERROR',
                message: error.response?.data?.message || "Invalid Credentials" 
            };
        }
    };

    const register = async (fullName, email, password) => {
        try {
            await api.post('/auth/register', { 
                fullName, 
                email, 
                password,
                role: 'ADMIN' 
            });
            return { success: true };
        } catch (error) {
            return { 
                success: false, 
                message: error.response?.data?.message || "Registration failed." 
            };
        }
    };

    const resetPasswordWith2FA = async (email, code, newPassword) => {
        try {
            await api.post('/auth/reset-password-2fa', { email, code, newPassword });
            return { success: true };
        } catch (error) {
            return { 
                success: false, 
                message: error.response?.data?.message || "Password reset failed." 
            };
        }
    };

    const logout = () => {
        localStorage.removeItem('jwt_token');
        localStorage.removeItem('userRole'); 
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, login, register, logout, resetPasswordWith2FA, loading, refreshUser }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);