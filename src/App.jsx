import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Layouts & Components
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';

// Public Pages
import Landing from './pages/Landing';
import Register from './pages/Register';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import Onboarding from './components/Onboarding'; 

// Private Pages
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Categories from './pages/Categories';
import Users from './pages/Users';
import Roles from './pages/Roles';
import UserProfile from './pages/UserProfile';
import Branch from './pages/Branch';
import Suppliers from './pages/Suppliers';
import Customer from './pages/Customer';
import PurchaseOrder from './pages/PurchaseOrder';
import Sales from './pages/Sales';
import InvoiceModal from './pages/InvoiceModal';
import ProductTransfer from './pages/ProductTransfer';
import Reports from './pages/Reports';

function App() {
    return (
        <AuthProvider>
            <Routes>
                {/* --- 1. Public Routes --- */}
                <Route path="/" element={<Landing />} />
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                
                {/* Unauthorized Page */}
                <Route path="/unauthorized" element={<h3 className="text-center mt-5 text-danger">Unauthorized Access</h3>} />

                {/* --- 2. PROTECTED ROUTES (No Sidebar) --- */}
                {/* This group is for Setup and Branch Selection */}
                <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'STAFF']} />}>
                    <Route path="/setup" element={<Onboarding />} />
                    <Route path="/dashboard" element={<Dashboard />} /> 
                </Route>

                {/* --- 3. WORKSPACE ROUTES (With Sidebar) --- */}
                {/* This group requires a Branch to be selected */}
                <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'STAFF']} />}>
                    <Route element={<DashboardLayout />}>
                        <Route path="/products" element={<Products />} />
                        <Route path="/categories" element={<Categories />} />
                        <Route path="/suppliers" element={<Suppliers />} />  
                        <Route path="/customers" element={<Customer />} />
                        <Route path="/purchase" element={<PurchaseOrder />} />                  
                        <Route path="/orders" element={<Sales />} /> 
                        <Route path="/invoice-modal" element={<InvoiceModal />} />
                        <Route path="/profile" element={<UserProfile />} />
                        <Route path="/product-transfer" element={<ProductTransfer />} />
                        <Route path="/reports" element={<Reports />} />

                        {/* Admin Only inside Workspace */}
                        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                            <Route path="/branch" element={<Branch />} />
                            <Route path="/users" element={<Users />} />
                            <Route path="/roles" element={<Roles />} />
                        </Route>
                    </Route>
                </Route>

                {/* --- 4. Fallback --- */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </AuthProvider>
    );
}

export default App;