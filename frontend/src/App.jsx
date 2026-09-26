import HomePage from "./pages/Home";
import "./App.css";
import Navigation from "./components/Navigation";
import Footer from "./components/Footer";
import OrdersPage from "./pages/Order";
import NotFoundPage from "./pages/404";
import { BrowserRouter as Router, Routes, Route, useParams } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import CartPage from "./pages/Cart";
import Auth from "./pages/Auth";
import Login from "./pages/Login";
import SuccessPage from "./pages/Suceess";
import ProductDetailPage from "./components/ProductDetails";
import CategoriesPage from "./pages/Categories";
import CategoryPage from "./components/Subcategory";
import ProjectList from "./pages/ProjectList";
import Account from "./pages/Account";
import ProfilePage from "./pages/Profile";
import AdminLogin from "./pages/Adlogin";
import AdminRegister from "./pages/Register";
import DeleteProject from "./pages/Editproject";
import ProjectAdminPanel from "./ProjectAdminPanel";
import EditProject from "./pages/Editproject";
import OrderSuccess from './pages/OrderSuccess';
import EngineeringKit from "./pages/EngineeringKit";
import DiyProjectKits from "./pages/DiyProjectKits";
import EngineeringKitDetails from "./pages/EngineeringKitDetails";
import DiyProjectKitsDetails from "./pages/DiyProjectKitsDetails";
import CheckoutPage from "./pages/Checkout";
import BlogDetails from "./pages/BlogDetails";
import DiyShortsPage from "./pages/DiyShortsPage";
import TutorialsPage from "./pages/TutorialsPage";
import ProtectedRoute from "./components/ProtectedRoute";
import UserRegister from "./pages/UserRegister";
import TrackOrder from "./pages/TrackOrder";

function App() {
  return (
    <>
      <Navigation />
      <Routes>
        {/* Public Browsing Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/engineering-kit" element={<EngineeringKit />} />
        <Route path="/engineering-kits" element={<EngineeringKit />} />
        <Route path="/engineering-kit/:id" element={<EngineeringKitDetails />} />
        <Route path="/engineering-kits/:id" element={<EngineeringKitDetails />} />
        <Route path="/diy-project-kits" element={<DiyProjectKits />} />
        <Route path="/diy-project-kit" element={<DiyProjectKits />} />
        <Route path="/diy-project-kits/:id" element={<DiyProjectKitsDetails />} />
        <Route path="/diy-project-kit/:id" element={<DiyProjectKitsDetails />} />
        <Route path="/shorts" element={<DiyShortsPage />} />
        <Route path="/diy-shorts" element={<DiyShortsPage />} />
        <Route path="/tutorials" element={<TutorialsPage />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/auth/login" element={<Login />} />
        <Route path="/auth/register" element={<UserRegister />} />
        <Route path="/register" element={<UserRegister />} />
        <Route path="/projects/:id" element={<ProductDetailPage />} />
        <Route path="/product/:id" element={<ProductDetailPage />} />
        <Route path="/categories" element={<CategoriesPage />} />
        <Route path="/categories/:category" element={<CategoryPage />} />
        <Route path="/projects" element={<ProjectList />} />
        <Route path="/projects/search" element={<ProjectList />} />
        <Route path="/blogs/:slug" element={<BlogDetails />} />
        <Route path="/projectscat/:category" element={<CategoryPage />} />
        <Route path="/track-order" element={<TrackOrder />} />
        <Route path="/track/:orderId" element={<TrackOrder />} />

        {/* Protected User Routes (Require Login / Registration) */}
        <Route path="/checkout" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
        <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Account /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
        <Route path="/cart" element={<ProtectedRoute><CartPage /></ProtectedRoute>} />
        <Route path="/order-success" element={<ProtectedRoute><OrderSuccess /></ProtectedRoute>} />
        <Route path="/success" element={<ProtectedRoute><SuccessPage /></ProtectedRoute>} />

        {/* Admin / Utility Routes */}
        <Route path="/delete/:id" element={<DeleteProject Id={1} />} />
        <Route path="/getproject" element={<ProjectAdminPanel />} />
        <Route path="/adlogin" element={<AdminLogin />} />
        <Route path="/adregister" element={<AdminRegister />} />
        <Route path="/pr" element={<EditProject />} />
        <Route path="/*" element={<NotFoundPage />} />
      </Routes>
      <Footer />
    </>
  );
}

export default App;
