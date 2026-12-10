import { lazy, Suspense } from 'react';
import { Outlet, Route, Routes } from 'react-router-dom';
import Layout, { ProtectedRoute, ScrollToTop } from './components/layout/Layout';
import { PageLoader } from './components/ui';
import { AdminAuthProvider } from './context/AdminAuthContext';
import Home from './pages/Home';
import Shop from './pages/Shop';
import Categories from './pages/Categories';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import Wishlist from './pages/Wishlist';
import About from './pages/About';
import Contact from './pages/Contact';
import NotFound from './pages/NotFound';
import { Login, Register } from './pages/Auth';
import Profile, { AccountLayout } from './pages/account/Account';
import Orders, { OrderDetail } from './pages/account/Orders';

// The admin panel (and its chart library) loads only when an admin visits it.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminProducts = lazy(() => import('./pages/admin/Products'));
const ProductForm = lazy(() => import('./pages/admin/Products').then((m) => ({ default: m.ProductForm })));
const AdminCategories = lazy(() => import('./pages/admin/Categories'));
const AdminOrders = lazy(() => import('./pages/admin/Orders'));
const AdminOrderDetail = lazy(() => import('./pages/admin/Orders').then((m) => ({ default: m.AdminOrderDetail })));
const AdminCustomers = lazy(() => import('./pages/admin/Customers'));
const AdminMessages = lazy(() => import('./pages/admin/Customers').then((m) => ({ default: m.AdminMessages })));

const protect = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

function AdminRoot() {
  return (
    <AdminAuthProvider>
      <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
    </AdminAuthProvider>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="offers" element={<Shop offers />} />
          <Route path="categories" element={<Categories />} />
          <Route path="product/:slug" element={<ProductDetail />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={protect(<Checkout />)} />
          <Route path="order-success/:code" element={protect(<OrderSuccess />)} />
          <Route path="wishlist" element={protect(<Wishlist />)} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="account" element={protect(<AccountLayout />)}>
            <Route index element={<Profile />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:code" element={<OrderDetail />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="admin" element={<AdminRoot />}>
          <Route path="login" element={<AdminLogin />} />
          <Route element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id/edit" element={<ProductForm />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="orders/:id" element={<AdminOrderDetail />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="messages" element={<AdminMessages />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
