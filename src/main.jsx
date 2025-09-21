import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import {
  Route,
  RouterProvider,
  createBrowserRouter,
  createRoutesFromElements,
} from "react-router-dom";
import Layout from "./Layout.jsx";
import SmartTimetableApp from "./Components/SmartTimetable/SmartTimetableApp.jsx";
import LoginPage from "./Components/Header/LoginPage.jsx";
import Home from "./Components/Header/Home.jsx";
import SignUpPage from "./Components/Header/SignUpPage.jsx";

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/" element={<Layout />}>
      <Route path="" element={<Home />} />
      <Route path="Login" element={<LoginPage />} />
      <Route path="signup" element={<SignUpPage />} />
      <Route path="SmartTimetableApp" element={<SmartTimetableApp />} />
    </Route>
  )
);
createRoot(document.getElementById("root")).render(
  <StrictMode>
      <RouterProvider router={router} />
  </StrictMode>
);
