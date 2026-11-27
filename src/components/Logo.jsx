export default function Logo({ size = 38 }) {
  return (
    <img
      src="/assets/img/logo.jpg"
      alt="Marwadi Canteen"
      width={size}
      height={size}
      style={{ objectFit: 'contain' }}
    />
  )
}
