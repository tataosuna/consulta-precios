// src/context/AuthContext.js
import React, { createContext, useState, useContext } from 'react';
import { loginApi, fetchAllProducts } from '../services/api';
import axios from 'axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // Intentamos leer el estado de autenticación de sessionStorage
  const stored = JSON.parse(sessionStorage.getItem('auth')) || {};
  const [user, setUser] = useState(stored.user || null);
  const [token, setToken] = useState(stored.token || null);
  const [isAuthenticated, setIsAuthenticated] = useState(!!stored.token);

  // Si hay token en sessionStorage, lo inyectamos en axios por defecto
  if (stored.token) {
    axios.defaults.headers.common['Authorization'] = `${stored.token}`;
  }

  // onProgress opcional: callback (current, total) que se usa durante prefetch de productos
  const login = async (rut, username, password) => {
    try {
      const response = await loginApi(rut, username, password);
      // response puede contener token y user según la API real
      const respUser = response.user || { name: response.user } || { name: username };
      const respToken = response.token || response.accessToken || response.jwt || null;
      setUser(respUser);
      setToken(respToken);
      
      // Configurar axios con el token si está presente
      if (respToken) axios.defaults.headers.common['Authorization'] = `${respToken}`;

      // Prefetch de todos los productos si hay un callback de progreso (y si la API está disponible)
      try {
          sessionStorage.setItem('auth', JSON.stringify({ user: respUser, token: respToken }));
          setIsAuthenticated(!!respToken);
      } catch (e) {
        // Propagar el error para que la UI lo muestre (LoginForm captura errores)
        // Conservamos la información adicional (status, serverData, url, params)
        if (e && typeof e === 'object' && 'message' in e) {
          // Prefix the message but keep the original error object so callers can inspect additional fields
          e.message = `Error al descargar productos después del login: ${e.message}`;
          throw e;
        }
        // Fallback: rethrow
        throw e;
      }
      return response;
    } catch (error) {
      throw error; // Propaga el error para que el componente de login pueda manejarlo
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
    // Limpiamos sessionStorage y header de axios
    sessionStorage.removeItem('auth');
    delete axios.defaults.headers.common['Authorization'];
  };

  const value = { isAuthenticated, user, token, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Hook personalizado para usar el contexto fácilmente
export const useAuth = () => {
  return useContext(AuthContext);
};

export default AuthContext;
//