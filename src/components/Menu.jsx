import { useState } from 'react'
import './Menu.css'
import './OrderButtons.css'
import SectionHeading from './SectionHeading'
import ProductOptionsModal from './ProductOptionsModal'
import { applyDiscount } from '../utils/sale'
import { useLiveData } from '../utils/useLiveData'
import { LoadingState, ErrorState } from './DataState'
import tiramisuIcon from '../assets/tiramisu-maroon.svg'
import cookieIcon from '../assets/cookie-maroon.svg'
import cakeIcon from '../assets/cake-maroon.svg'

const CATEGORY_ICONS = {
  tiramisu: tiramisuIcon,
  cookies: cookieIcon,
  desserts: cakeIcon,
}

const MENU_URL = 'https://casa-misu.onrender.com/api/menu'

export default function Menu() {
  const { status, data, retry } = useLiveData(MENU_URL, { cache: 'no-store' })
  const [selectedProduct, setSelectedProduct] = useState(null)

  // Only ever the real, admin-managed menu — never a hardcoded placeholder
  // list standing in for live inventory.
  const products = status === 'success' && Array.isArray(data)
    ? data.map((item) => ({
        id: item._id,
        name: item.name,
        price: item.price,
        image: item.image,
        category: item.category,
        options: item.options,
        dietaryOptions: item.dietaryOptions,
        messageOnCake: item.messageOnCake,
        description: item.description,
        ingredients: item.ingredients,
        shelfLife: item.shelfLife,
        isAvailable: item.isAvailable,
        discountPercent: item.discountPercent,
      }))
    : []

  return (
    <section id="menu" className="menu-section">
      <div className="menu-bg-deco" aria-hidden="true">
        <svg className="menu-bg-sketch menu-bg-left" viewBox="0 0 120 120" fill="none">
          <path d="M20 100 Q60 20 100 100" stroke="#8B3A2A" strokeWidth="0.8" fill="none" opacity="0.25"/>
          <ellipse cx="60" cy="80" rx="30" ry="8" stroke="#8B3A2A" strokeWidth="0.8" fill="none" opacity="0.2"/>
        </svg>
        <svg className="menu-bg-sketch menu-bg-right" viewBox="0 0 120 120" fill="none">
          <rect x="30" y="40" width="60" height="8" rx="4" stroke="#8B3A2A" strokeWidth="0.8" fill="none" opacity="0.2"/>
          <line x1="40" y1="60" x2="80" y2="60" stroke="#8B3A2A" strokeWidth="0.8" opacity="0.2"/>
          <path d="M50 70 Q60 90 70 70" stroke="#8B3A2A" strokeWidth="0.8" fill="none" opacity="0.2"/>
        </svg>
      </div>

      <SectionHeading title="OUR MENU" subtitle="Something sweet for every craving" />

      {status === 'loading' && <LoadingState label="Loading our menu…" />}
      {status === 'error' && (
        <ErrorState message="We couldn't load the menu right now. Please try again." onRetry={retry} />
      )}

      {status === 'success' && (
        <div className="menu-product-grid">
          {products.map((p) => {
            const minPrice = minimumProductPrice(p)
            return (
              <article key={p.id} className="menu-product-card">
                {p.image ? (
                  <div className="menu-product-img" style={{ backgroundImage: `url(${p.image})` }} />
                ) : (
                  <div className="menu-product-img menu-product-img-placeholder">
                    <img src={CATEGORY_ICONS[p.category] || cakeIcon} alt="" />
                  </div>
                )}
                <div className="menu-product-body">
                  <h3>{p.name}</h3>
                  {minPrice == null ? (
                    <p className="menu-product-price">Price on request</p>
                  ) : p.discountPercent > 0 ? (
                    <p className="menu-product-price">
                      From <span className="menu-product-price-strike">₹{minPrice}</span>
                      ₹{applyDiscount(minPrice, p.discountPercent)}
                      <span className="menu-product-sale-badge">{p.discountPercent}% OFF</span>
                    </p>
                  ) : (
                    <p className="menu-product-price">From ₹{minPrice}</p>
                  )}
                  {p.isAvailable === false ? (
                    <span className="menu-product-out-of-stock">OUT OF STOCK</span>
                  ) : (
                    <button
                      type="button"
                      className="btn-order-now"
                      onClick={() => setSelectedProduct(p)}
                    >
                      SELECT OPTIONS
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {selectedProduct && (
        <ProductOptionsModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
    </section>
  )
}

function minimumProductPrice(product) {
  if (Array.isArray(product.options) && product.options.length > 0) {
    return Math.min(...product.options.map((option) => Number(option.price)))
  }
  return product.price ?? null
}
