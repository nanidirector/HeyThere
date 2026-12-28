import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import AuthLayout from "../layouts/AuthLayout";

import Landing from "../pages/landing";
import Signup from "../pages/Signup";
import Login from "../pages/Login";
import Chat from "../pages/Chat";

export default function AppRoutes() {
  return (
    <Routes>

      <Route
        path="/chat"
        element={<Chat />}
      />

      <Route element={<AuthLayout />}>

        <Route
          index
          element={<Landing />}
        />

        <Route
          path="signup"
          element={<Signup />}
        />

        <Route
          path="login"
          element={<Login />}
        />

      </Route>

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}