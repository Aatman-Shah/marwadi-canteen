import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { getOrderHistory } from '../../lib/customer.js'
import { money, shortDate } from '../../lib/format.js'

export default function History() {
  const { customer } = useAuth()
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!customer?.phone) return
    getOrderHistory(customer.phone).then(setOrders).catch((e) => setError(e.message))
  }, [customer?.phone])

  return (
    <>
      <div className="page-title"><div><h1>Order History</h1><p className="muted">Your previous orders from this number.</p></div></div>
      {error && <div className="error">{error}</div>}
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Token</th><th>Date</th><th>Status</th><th>Total</th><th></th></tr></thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.token_no}</td>
                <td>{shortDate(order.created_at)}</td>
                <td>{order.order_status}</td>
                <td>{money(order.total_amount)}</td>
                <td><Link className="btn btn-secondary btn-sm" to={`/customer/track?order_id=${order.id}`}>Track</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length && !error && <p className="muted">No orders yet.</p>}
      </div>
    </>
  )
}
