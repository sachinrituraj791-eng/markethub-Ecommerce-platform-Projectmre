import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, UserStatus } from '../types';
import { api } from '../services/api';
import { useToast } from './ToastContext';
import { INITIAL_USERS } from '../data/mockData';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  users: User[];
  sessionId: string;
  isLoading: boolean;
  switchRole: (role: UserRole) => Promise<void>;
  login: (email: string) => Promise<boolean>;
  register: (name: string, email: string, role: UserRole, phone?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUserStatus: (id: string, status: UserStatus) => Promise<void>;
  updateUserRole: (id: string, newRole: UserRole) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  refreshUsers: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(INITIAL_USERS.find(u => u.role === 'buyer') || INITIAL_USERS[0]);
  const [role, setRole] = useState<UserRole>('buyer');
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [sessionId, setSessionId] = useState<string>('JSESSIONID_INIT');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { showToast } = useToast();

  const refreshUsers = async () => {
    try {
      const list = await api.getUsers();
      if (list && list.length > 0) {
        setUsers(list);
      }
    } catch (e) {
      console.warn('Could not fetch users list:', e);
    }
  };

  useEffect(() => {
    // Initial fetch of session and users
    const init = async () => {
      try {
        const uList = await api.getUsers();
        if (uList && uList.length) setUsers(uList);
        
        // Find default buyer
        const buyer = uList?.find(u => u.role === 'buyer') || INITIAL_USERS.find(u => u.role === 'buyer') || INITIAL_USERS[0];
        setUser(buyer);
        setRole(buyer.role);
      } catch (err) {
        console.warn('Auth init fallback:', err);
      }
    };
    init();
  }, []);

  const switchRole = async (targetRole: UserRole) => {
    setIsLoading(true);
    try {
      const switched = await api.switchRole(targetRole);
      setUser(switched);
      setRole(targetRole);
      showToast(`Switched active persona to ${targetRole.toUpperCase()} (${switched.name})`, 'info');
      await refreshUsers();
    } catch (err: any) {
      // Fallback
      const fallbackUser = users.find(u => u.role === targetRole) || {
        id: `user_${targetRole}_demo`,
        name: targetRole === 'admin' ? 'Admin Moderator' : targetRole === 'seller' ? 'AudioHub Innovations' : 'Rahul Sharma',
        email: `${targetRole}@markethub.in`,
        role: targetRole,
        status: 'active' as UserStatus,
        createdAt: new Date().toISOString(),
      };
      setUser(fallbackUser);
      setRole(targetRole);
      showToast(`Switched to ${targetRole.toUpperCase()}`, 'info');
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const loggedUser = await api.login(email);
      if (loggedUser.status === 'suspended') {
        showToast('Your account has been suspended by administration.', 'error', 'Access Denied');
        return false;
      }
      setUser(loggedUser);
      setRole(loggedUser.role);
      showToast(`Welcome back, ${loggedUser.name}!`, 'success', 'Login Successful');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Login failed', 'error');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, newRole: UserRole, phone?: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, role: newRole, phone }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Registration failed');
      }
      const data = await res.json();
      setUser(data.user);
      setRole(data.user.role);
      await refreshUsers();
      showToast(`Account registered as ${newRole.toUpperCase()}!`, 'success');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Registration failed', 'error');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    const prevEmail = user?.email;
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    setUser(null);
    setRole('buyer');
    showToast(prevEmail ? `Logged out of ${prevEmail}` : 'Signed out of session', 'info');
  };

  const updateUserStatus = async (id: string, status: UserStatus) => {
    try {
      await api.updateUser(id, { status });
      await refreshUsers();
      showToast(`User status set to ${status.toUpperCase()}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update user', 'error');
    }
  };

  const updateUserRole = async (id: string, newRole: UserRole) => {
    try {
      await api.updateUser(id, { role: newRole });
      await refreshUsers();
      showToast(`User role updated to ${newRole.toUpperCase()}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update user', 'error');
    }
  };

  const deleteUser = async (id: string) => {
    try {
      await api.deleteUser(id);
      await refreshUsers();
      showToast('User removed from platform', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to delete user', 'error');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        users,
        sessionId,
        isLoading,
        switchRole,
        login,
        register,
        logout,
        updateUserStatus,
        updateUserRole,
        deleteUser,
        refreshUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
