import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { useUser } from "./context/UserContext";

import Home from "./Home";
import About from "./About";
import MyLoans from "./MyLoans";
import AddUser from "./AddUser";
import ViewUsers from "./ViewUsers";
import AddEquipment from "./AddEquipment";
import ViewEquipment from "./ViewEquipment";
import Login from "./Login";
import Logout from "./Logout";

import EquipmentHistory from "./EquipmentHistory";
import UserHistory from "./UserHistory";
import ActiveUserLoans from "./ActiveUserLoans";

// Sprint 3 equipment checkout, check-in, and overdue features.
import Checkout from "./Checkout";
import CheckInEquipment from "./CheckInEquipment";
import OverdueEquipment from "./OverdueEquipment";
import Loans from "./Loans";
import Footer from "./Footer";
import Header from "./Header";

import "./App.css";

// Protect routes that require login.
function ProtectedRoute({ children }) {
  const { user, loading } = useUser();

  if (loading) {
    return <p>Checking session...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// Restrict staff functionality to authorized roles.
function StaffRoute({ children }) {
  const { user, loading } = useUser();

  if (loading) {
    return <p>Checking session...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!["lab_staff", "department_lead"].includes(user.role)) {
    return <p>Access denied.</p>;
  }

  return children;
}

// Restrict borrower loan information to borrower accounts.
function BorrowerRoute({ children }) {
  const { user, loading } = useUser();

  if (loading) {
    return <p>Checking session...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "borrower") {
    return <p>Access denied.</p>;
  }

  return children;
}

export default function App() {


  return (
    <BrowserRouter>
      
      <Header/>

      {/* Route Switchboard */}
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/login" element={<Login />} />

        {/* Authenticated user routes */}
        <Route
          path="/view-equipment"
          element={
            <ProtectedRoute>
              <ViewEquipment />
            </ProtectedRoute>
          }
        />

        <Route
          path="/logout"
          element={
            <ProtectedRoute>
              <Logout />
            </ProtectedRoute>
          }
        />

        {/* Staff-only routes */}
        <Route
          path="/add-user"
          element={
            <StaffRoute>
              <AddUser />
            </StaffRoute>
          }
        />

        <Route
          path="/view-users"
          element={
            <StaffRoute>
              <ViewUsers />
            </StaffRoute>
          }
        />
        <Route
          path="/user-history"
          element={
            <StaffRoute>
              <UserHistory />
            </StaffRoute>
          }
        />
        <Route
          path="/active-user-loans"
          element={
            <StaffRoute>
              <ActiveUserLoans />
            </StaffRoute>
          }
        />

        <Route
          path="/add-equipment"
          element={
            <StaffRoute>
              <AddEquipment />
            </StaffRoute>
          }
        />

        {/* Staff-only equipment history */}
        <Route
          path="/equipment-history"
          element={
            <StaffRoute>
              <EquipmentHistory />
            </StaffRoute>
          }
        />

        {/* Equipment checkout */}
        <Route
          path="/view-loans"
          element={
            <StaffRoute>
              <Loans />
            </StaffRoute>
          }
        />

        <Route
          path="/checkout-equipment"
          element={
            <StaffRoute>
              <Checkout />
            </StaffRoute>
          }
        />

        {/* Equipment check-in */}
        <Route
          path="/check-in-equipment"
          element={
            <StaffRoute>
              <CheckInEquipment />
            </StaffRoute>
          }
        />

        {/* Overdue equipment */}
        <Route
          path="/overdue-equipment"
          element={
            <StaffRoute>
              <OverdueEquipment />
            </StaffRoute>
          }
        />

        {/* Borrower-only routes */}
        <Route
          path="/my-loans"
          element={
            <BorrowerRoute>
              <MyLoans />
            </BorrowerRoute>
          }
        />
      </Routes>
      <Footer/>
    </BrowserRouter>
  );
}
