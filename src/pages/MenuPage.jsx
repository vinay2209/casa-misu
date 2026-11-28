import { useState, useEffect } from 'react'
import '../components/FeaturedDesserts.css'
import '../components/OrderButtons.css'
import SectionHeading from '../components/SectionHeading'
import ProductOptionsModal from '../components/ProductOptionsModal'
import { minPriceForCategory } from '../constants/sizeOptions'
import { applyDiscount } from '../utils/sale'
import { fetchJsonWithRetry } from '../utils/fetchWithRetry'
import tiramisuIcon from '../assets/tiramisu-maroon.svg'
import cookieIcon from '../assets/cookie-maroon.svg'
import cakeIcon from '../assets/cake-maroon.svg'

const CATEGORY_ICONS = {
  tiramisu: tiramisuIcon,
  cookies: cookieIcon,
  desserts: cakeIcon,
}

const initialProducts = [
  { id: 1, category: 'tiramisu', title: 'Classic Tiramisu', desc: 'Layers of espresso-soaked ladyfingers and rich mascarpone cream', price: '₹450 (250g) / ₹590 (350g) / ₹1040 (700g)' },
  { id: 2, category: 'tiramisu', title: 'Pistachio Tiramisu', desc: 'Signature creamy mascarpone infused with roasted pistachio paste, topped with crushed pistachios', price: '₹520 (250g) / ₹660 (350g) / ₹1130 (700g)' },
  { id: 3, category: 'tiramisu', title: 'Seasonal Flavoured Tiramisu', desc: 'Fresh seasonal ingredients perfectly layered into our classic tiramisu', price: '₹710 (350g) / ₹1290 (700g)' },
  { id: 4, category: 'cookies', title: 'Brown Butter & Sea Salt Cookie', desc: 'Eggless. Nutty brown butter with a hint of sea salt', price: '₹290 (pack of 2) / ₹560 (pack of 4) / ₹830 (pack of 6)' },
  { id: 5, category: 'cookies', title: 'Tiramisu Cookie', desc: 'All the flavour of tiramisu in a soft chewy cookie', price: '₹320 (pack of 2) / ₹620 (pack of 4) / ₹920 (pack of 6)' },
  { id: 6, category: 'cookies', title: 'Nutella Cookie Tin', desc: 'Rich Nutella-filled cookies in a beautiful gifting tin', price: '₹460 (small) / ₹740 (medium) / ₹1290 (large)' },
  { id: 7, category: 'desserts', title: 'Seasonal Dessert', desc: 'Ask us about our rotating seasonal dessert specials', price: 'Price on request' },
]

export default function MenuPage() {
  const [category, setCategory] = useState('all')
  const [products, setProducts] = useState(initialProducts)
  const [selectedProduct, setSelectedProduct] = useState(null)

  useEffect(() => {
    // Pull the real, admin-managed menu; fall back to the demo list only
    // if the backend has nothing yet, so the page is never empty.
    // Retried because Render's free-tier backend can fail the very first
    // request after being idle (cold start) — without a retry that one
    // failure left visitors stuck on this demo list looking like stale data.
    fetchJsonWithRetry('https://casa-misu.onrender.com/api/menu', { cache: 'no-store' })
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setProducts(
            data.map((item) => ({
              id: item._id,
              category: item.category,
              title: item.name,
              desc: item.description || '',
              image: item.image,
              options: item.options,
              dietaryOptions: item.dietaryOptions,
              messageOnCake: item.messageOnCake,
              ingredients: item.ingredients,
              shelfLife: item.shelfLife,
              isAvailable: item.isAvailable,
              discountPercent: item.discountPercent,
            }))
          )
        }
      })
      .catch((err) => console.error(err))

    // read URL param
    const params = new URLSearchParams(window.location.search)
    const cat = params.get('category') || 'all'
    setCategory(cat)
  }, [])

  const filtered = products.filter(p => category === 'all' ? true : p.category === category)
  const categories = ['all', ...new Set(products.map(p => p.category).filter(Boolean))]

  return (
    <main className="site-body" style={{ padding: 36 }}>
      <SectionHeading title="OUR MENU" subtitle="Something sweet for every craving" />

      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginBottom: 18, flexWrap: 'wrap' }}>
        {categories.map(c => (
          <button key={c} onClick={() => setCategory(c)} style={{ padding: '8px 14px', borderRadius: 999, border: category===c ? 'none' : '1.5px solid var(--navy)', background: category===c ? 'var(--navy)' : 'transparent', color: category===c ? '#fff' : 'var(--navy)', fontWeight:600, letterSpacing:'0.08em' }}>{c.toUpperCase()}</button>
        ))}
      </div>

      <div className="featured-grid">
        {filtered.map(p => (
          <article key={p.id} className="featured-card">
            {p.image ? (
              <div className="featured-card-img" style={{ backgroundImage: `url(${p.image})`, backgroundSize:'cover', backgroundPosition:'center' }} />
            ) : (
              <div className="featured-card-img" style={{ background: 'linear-gradient(180deg,#FAF6EE,#fff)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img src={CATEGORY_ICONS[p.category] || cakeIcon} alt="" style={{ width: '48%', height: 'auto', opacity: 0.55 }} />
              </div>
            )}
            <div className="featured-card-body">
              <h3>{p.title}</h3>
              <p className="featured-card-desc">{p.desc}</p>
              <div className="featured-card-footer">
                {p.discountPercent > 0 ? (
                  <span className="featured-card-price" style={{ display:'flex', alignItems:'center', gap:6, flexWrap:'wrap' }}>
                    From <span style={{ color:'#999', fontWeight:500, fontSize:12, textDecoration:'line-through' }}>₹{minimumProductPrice(p)}</span>
                    ₹{applyDiscount(minimumProductPrice(p), p.discountPercent)}
                    <span style={{ background:'#8B3A2A', color:'#fff', fontFamily:'Georgia, serif', fontSize:10, fontWeight:700, letterSpacing:'0.04em', padding:'2px 7px', borderRadius:999 }}>{p.discountPercent}% OFF</span>
                  </span>
                ) : (
                  <span className="featured-card-price">From ₹{minimumProductPrice(p)}</span>
                )}
                {p.isAvailable === false ? (
                  <span style={{ display:'inline-block', color:'#8B3A2A', border:'1px solid #8B3A2A', borderRadius:999, padding:'8px 14px', fontFamily:'Georgia, serif', fontSize:12, fontWeight:700, letterSpacing:'0.06em' }}>OUT OF STOCK</span>
                ) : (
                  <button
                    type="button"
                    className="btn-order-now"
                    onClick={() => setSelectedProduct({ name: p.title, category: p.category, image: p.image, options: p.options, dietaryOptions: p.dietaryOptions, messageOnCake: p.messageOnCake, isAvailable: p.isAvailable, discountPercent: p.discountPercent })}
                  >
                    SELECT OPTIONS
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {selectedProduct && (
        <ProductOptionsModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      )}
    </main>
  )
}

function minimumProductPrice(product) {
  if (Array.isArray(product.options) && product.options.length > 0) {
    return Math.min(...product.options.map((option) => Number(option.price)))
  }
  return minPriceForCategory(product.category)
}
