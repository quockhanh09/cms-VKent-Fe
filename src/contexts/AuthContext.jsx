import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api';
import { branchesApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [branches, setBranches] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeBranch, setActiveBranch] = useState(null);

  const loadUser = useCallback(async () => {
    try {
      const token = localStorage.getItem('vkent_token');
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      const data = await authApi.me();
      setUser(data.user);
      setBranches(data.branches || []);
      setRoles(data.roles || []);
      setPermissions(data.permissions || []);
      const defaultBranch = data.branches?.find((b) => b.is_default === 1) || data.branches?.[0];
      setActiveBranch(defaultBranch || null);
    } catch (err) {
      localStorage.removeItem('vkent_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (username, password) => {
    const data = await authApi.login(username, password);
    localStorage.setItem('vkent_token', data.token);
    setUser(data.user);
    setBranches(data.branches || []);
    setRoles(data.roles || []);
    setPermissions(data.permissions || []);
    setActiveBranch(data.defaultBranch || data.branches?.[0] || null);
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (e) {
      // ignore
    }
    localStorage.removeItem('vkent_token');
    setUser(null);
    setBranches([]);
    setRoles([]);
    setPermissions([]);
    setActiveBranch(null);
  };

  const hasPermission = (perm) => {
    return permissions.some((p) => p.perm_name === perm);
  };

  const hasRole = (roleName) => {
    return roles.some((r) => r.name === roleName);
  };

  const isSystemUser = () => {
    return user?.is_system === true;
  };

  const isImmutable = () => {
    return user?.is_immutable === true;
  };

  const switchBranch = async (branchId) => {
    const data = await branchesApi.switchBranch(branchId);
    setActiveBranch(data.data?.branch || branches.find((b) => b.id === branchId));
    return data;
  };

  const value = {
    user,
    branches,
    roles,
    permissions,
    loading,
    activeBranch,
    login,
    logout,
    hasPermission,
    hasRole,
    isSystemUser,
    isImmutable,
    switchBranch,
    reloadUser: loadUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
