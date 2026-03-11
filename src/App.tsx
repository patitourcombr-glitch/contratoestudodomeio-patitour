import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './views/Login';
import Dashboard from './views/Admin/Dashboard';
import NewTrip from './views/Admin/NewTrip';
import ManageStudents from './views/Admin/ManageStudents';
import AsaasUpload from './views/Admin/AsaasUpload';
import ContractForm from './views/Public/ContractForm';
import ContractSuccess from './views/Public/ContractSuccess';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const auth = localStorage.getItem('patitour_auth');
    if (auth === 'true') setIsAuthenticated(true);
  }, []);

  const handleLogin = (success: boolean) => {
    if (success) {
      setIsAuthenticated(true);
      localStorage.setItem('patitour_auth', 'true');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('patitour_auth');
  };

  return (
    <Router>
      <Routes>
        <Route path="/contract/:tripId" element={<ContractForm />} />
        <Route path="/success/:tripId" element={<ContractSuccess />} />
        <Route path="/login" element={isAuthenticated ? <Navigate to="/admin" /> : <Login onLogin={handleLogin} />} />
        <Route path="/admin" element={isAuthenticated ? <Dashboard onLogout={handleLogout} /> : <Navigate to="/login" />} />
        <Route path="/admin/new-trip" element={isAuthenticated ? <NewTrip /> : <Navigate to="/login" />} />
        <Route path="/admin/edit-trip/:tripId" element={isAuthenticated ? <NewTrip /> : <Navigate to="/login" />} />
        <Route path="/admin/manage/:tripId" element={isAuthenticated ? <ManageStudents /> : <Navigate to="/login" />} />
        <Route path="/admin/upload-asaas" element={isAuthenticated ? <AsaasUpload /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to="/admin" />} />
      </Routes>
    </Router>
  );
};

export default App;
