import { Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Collections } from "./pages/Collections";
import { Dashboard } from "./pages/Dashboard";
import { DocumentChat } from "./pages/DocumentChat";
import { Landing } from "./pages/Landing";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { Settings } from "./pages/Settings";

export function App(): JSX.Element {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/collections" element={<Collections />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/chat" element={<DocumentChat />} />
          <Route path="/chat/:documentId" element={<DocumentChat />} />
        </Route>
      </Route>
    </Routes>
  );
}
