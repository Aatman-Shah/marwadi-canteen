import { publicPost } from './publicApi.js'

export async function placeOrder({ customer, items, paymentMethod, specialNote = '', subtotal, tax, total }) {
  const payload = {
    customer_id: Number(customer.id),
    customer_name: customer.name,
    customer_phone: customer.phone,
    payment_method: paymentMethod,
    special_note: specialNote,
    subtotal: Number(subtotal),
    tax: Number(tax),
    total: Number(total),
    items: items.map((item) => ({
      menu_item_id: Number(item.id),
      qty: Number(item.qty),
      price: Number(item.price),
    })),
  }

  const { result } = await publicPost('place_order', payload)
  return result
}
