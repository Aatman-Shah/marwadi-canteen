import { publicGet, publicPost } from './publicApi.js'

export function getOrderReviews(orderId, phone) {
  return publicGet('reviews', { order_id: orderId, phone })
}

export function submitReview({ customerId, orderId, menuItemId, rating, comment }) {
  return publicPost('submit_review', {
    customer_id: Number(customerId),
    order_id: Number(orderId),
    menu_item_id: Number(menuItemId),
    rating: Number(rating),
    comment: String(comment || '').trim(),
  })
}
