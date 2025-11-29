import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import MasterKontrak from "@/pages/MasterKontrak";
import InputDataTruk from "@/pages/InputDataTruk";
import InputBiaya from "@/pages/InputBiaya";
import LaporanRHUP from "@/pages/LaporanRHUP";
import HistoryPeriode from "@/pages/HistoryPeriode";
import Layout from "@/components/Layout";
import { Toaster } from "@/components/ui/sonner";

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      setIsAuthenticated(true);
    }
  }, []);

  const ProtectedRoute = ({ children }) => {
    return isAuthenticated ? children : <Navigate to="/login" />;
  };

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login setIsAuthenticated={setIsAuthenticated} />} />
          <Route path="/" element={
            <ProtectedRoute>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/master-kontrak" element={
            <ProtectedRoute>
              <Layout>
                <MasterKontrak />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/input-data-truk" element={
            <ProtectedRoute>
              <Layout>
                <InputDataTruk />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/input-biaya" element={
            <ProtectedRoute>
              <Layout>
                <InputBiaya />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/laporan-rhup" element={
            <ProtectedRoute>
              <Layout>
                <LaporanRHUP />
              </Layout>
            </ProtectedRoute>
          } />
          <Route path="/history" element={
            <ProtectedRoute>
              <Layout>
                <HistoryPeriode />
              </Layout>
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </div>
  );
}

export default App;