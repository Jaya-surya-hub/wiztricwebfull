import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./index.css";
import App from "./App";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Reports from "./pages/Reports";
import Alerts from "./pages/Alerts";
import Inverters from "./pages/Inverters";
import Weather from "./pages/Weather";
import Performance from "./pages/Performance";
import LiveMonitoring from "./pages/LiveMonitoring";
import Generation from "./pages/Generation";
import AICopilot from "./pages/AICopilot";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from "./context/AuthContext";

export { useAuth };

const Router = () => (
  <BrowserRouter>
    <AuthProvider>
      <Toaster position="top-right" reverseOrder={false} />
      <Routes>
        <Route path="/" element={<App />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="login" element={<Login />} />
          <Route
            path="dashboard"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="live"
            element={
              <ProtectedRoute>
                <Layout>
                  <LiveMonitoring />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="generation"
            element={
              <ProtectedRoute>
                <Layout>
                  <Generation />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="inverters"
            element={
              <ProtectedRoute>
                <Layout>
                  <Inverters />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="performance"
            element={
              <ProtectedRoute>
                <Layout>
                  <Performance />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="weather"
            element={
              <ProtectedRoute>
                <Layout>
                  <Weather />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="alerts"
            element={
              <ProtectedRoute>
                <Layout>
                  <Alerts />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="reports"
            element={
              <ProtectedRoute>
                <Layout>
                  <Reports />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="copilot"
            element={
              <ProtectedRoute>
                <Layout>
                  <AICopilot />
                </Layout>
              </ProtectedRoute>
            }
          />
        </Route>
      </Routes>
    </AuthProvider>
  </BrowserRouter>
);

const container = document.getElementById("root")!;
createRoot(container).render(<Router />);
