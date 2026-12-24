import { Routes, Route, Navigate } from "react-router-dom";

import AuthLayout from "../layouts/AuthLayout";
import Signup from "../pages/Signup";
import Login from "../pages/Login";

function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route
          path="/"
          element={<Navigate to="/signup" replace />}
        />

        <Route path="/signup" element={<Signup />} />

        <Route path="/login" element={<Login />} />
      </Route>

      <Route
        path="*"
        element={<Navigate to="/signup" replace />}
      />
    </Routes>
  );
}

export default AppRoutes;