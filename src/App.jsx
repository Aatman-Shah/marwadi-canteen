import { Routes, Route } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import CustomerLayout from './components/CustomerLayout.jsx'
import OwnerLayout from './components/OwnerLayout.jsx'
import Landing from './pages/Landing.jsx'
import NotFound from './pages/NotFound.jsx'
import CustomerLogin from './pages/customer/CustomerLogin.jsx'
import Menu from './pages/customer/Menu.jsx'
import Checkout from './pages/customer/Checkout.jsx'
import Payment from './pages/customer/Payment.jsx'
import Track from './pages/customer/Track.jsx'
import History from './pages/customer/History.jsx'
import Receipt from './pages/customer/Receipt.jsx'
import OwnerLogin from './pages/owner/OwnerLogin.jsx'
import Dashboard from './pages/owner/Dashboard.jsx'
import Orders from './pages/owner/Orders.jsx'
import Kitchen from './pages/owner/Kitchen.jsx'
import MenuManage from './pages/owner/MenuManage.jsx'
import Inventory from './pages/owner/Inventory.jsx'
import Payments from './pages/owner/Payments.jsx'
import Reports from './pages/owner/Reports.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/customer/login" element={<CustomerLogin />} />
      <Route path="/owner/login" element={<OwnerLogin />} />

      <Route element={<ProtectedRoute type="customer"><CustomerLayout /></ProtectedRoute>}>
        <Route path="/customer" element={<Menu />} />
        <Route path="/customer/checkout" element={<Checkout />} />
        <Route path="/customer/payment" element={<Payment />} />
        <Route path="/customer/track" element={<Track />} />
        <Route path="/customer/history" element={<History />} />
        <Route path="/customer/receipt" element={<Receipt />} />
      </Route>

      <Route element={<ProtectedRoute type="owner"><OwnerLayout /></ProtectedRoute>}>
        <Route path="/owner" element={<Dashboard />} />
        <Route path="/owner/orders" element={<Orders />} />
        <Route path="/owner/kitchen" element={<Kitchen />} />
        <Route path="/owner/menu" element={<MenuManage />} />
        <Route path="/owner/inventory" element={<Inventory />} />
        <Route path="/owner/payments" element={<Payments />} />
        <Route path="/owner/reports" element={<Reports />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
