import { useState } from 'react'
import { applyDiscount } from '../utils/sale'

const NAVY = '#1B2E70'
const RUST = '#8B3A2A'
const TOPPER_FEE = 10
const TOPPER_OPTIONS = ['Happy Birthday', 'Happy Anniversary']

export default function ProductOptionsForm({ product, onAdd, submitLabel = 'Add to Order' }) {
  const hasRealPricing = Array.isArray(product.options) && product.options.length > 0
  const sizes = hasRealPricing ? product.options : []
  const dietaryOptions = Array.isArray(product.dietaryOptions) && product.dietaryOptions.length > 0
    ? product.dietaryOptions
    : ['Contains Egg', 'Eggless']
  const [size, setSize] = useState(sizes[0])
  const [dietaryPreference, setDietaryPreference] = useState(dietaryOptions[0])
  const [topper, setTopper] = useState('')
  const [quantity, setQuantity] = useState(1)

  if (product.isAvailable === false) {
    return <p style={styles.outOfStock}>This product is currently out of stock.</p>
  }

  // Never invent a price. A product with no real sizes/prices yet just
  // means the real data hasn't loaded — show that honestly instead of
  // letting someone order at a guessed price.
  if (!hasRealPricing || !size) {
    return <p style={styles.outOfStock}>Pricing for this item isn&apos;t available right now. Please try again in a moment.</p>
  }

  // Sale discount applies to the product's price only — never to the
  // topper add-on or (elsewhere) the delivery fee.
  const discountedSizePrice = applyDiscount(size.price, product.discountPercent)
  const onSale = discountedSizePrice < size.price
  const unitPrice = discountedSizePrice + (topper ? TOPPER_FEE : 0)

  function handleAdd() {
    onAdd({
      name: product.name,
      category: product.category,
      size: size.label,
      price: unitPrice,
      quantity,
      dietaryPreference,
      message: topper,
    })
  }

  return (
    <div style={styles.wrap}>
      {onSale ? (
        <p style={styles.price}>
          <span style={styles.priceStrike}>₹{size.price + (topper ? TOPPER_FEE : 0)}</span>
          ₹{unitPrice}
          <span style={styles.saleBadge}>{product.discountPercent}% OFF</span>
        </p>
      ) : (
        <p style={styles.price}>₹{unitPrice}</p>
      )}

      <div style={styles.field}>
        <span style={styles.label}>{sizes.length === 1 ? 'Size' : `Weight: ${size.label}`}</span>
        {sizes.length === 1 ? (
          <span style={styles.singleOption}>{size.label}</span>
        ) : (
          <div style={styles.pillRow}>
            {sizes.map((s) => {
              const active = s.label === size.label
              return (
                <button
                  key={s.label}
                  type="button"
                  style={{ ...styles.pill, ...(active ? styles.pillActive : {}) }}
                  onClick={() => setSize(s)}
                >
                  {s.label}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div style={styles.field}>
        <span style={styles.label}>Dietary Preference: {dietaryPreference}</span>
        <div style={styles.pillRow}>
          {dietaryOptions.map((opt) => {
            const active = opt === dietaryPreference
            return (
              <button
                key={opt}
                type="button"
                style={{ ...styles.pill, ...(active ? styles.pillActive : {}) }}
                onClick={() => setDietaryPreference(opt)}
              >
                {opt}
              </button>
            )
          })}
        </div>
      </div>

      {product.messageOnCake !== false && (
        <div style={styles.field}>
          <span style={styles.label}>Add a topper + ₹10</span>
          <div style={styles.pillRow}>
            {TOPPER_OPTIONS.map((opt) => {
              const active = opt === topper
              return (
                <button
                  key={opt}
                  type="button"
                  style={{ ...styles.pill, ...(active ? styles.pillActive : {}) }}
                  onClick={() => setTopper(active ? '' : opt)}
                >
                  {opt}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div style={styles.field}>
        <span style={styles.label}>Quantity{quantity >= 5 ? ' (max 5 per order)' : ''}</span>
        <div style={styles.qtyRow}>
          <button type="button" style={styles.qtyBtn} onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
          <span style={styles.qtyNum}>{quantity}</span>
          <button
            type="button"
            style={{ ...styles.qtyBtn, ...(quantity >= 5 ? styles.qtyBtnDisabled : {}) }}
            onClick={() => setQuantity((q) => Math.min(5, q + 1))}
            aria-label="Increase quantity"
            disabled={quantity >= 5}
          >
            +
          </button>
        </div>
      </div>

      <button type="button" style={styles.addBtn} onClick={handleAdd}>
        {submitLabel}
      </button>
    </div>
  )
}

const styles = {
  wrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    fontFamily: 'Georgia, serif',
  },
  price: {
    fontFamily: "'Playfair Display', Georgia, serif",
    fontWeight: 700,
    fontSize: 26,
    color: NAVY,
    margin: 0,
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  priceStrike: {
    color: '#999',
    fontWeight: 500,
    fontSize: 16,
    textDecoration: 'line-through',
  },
  saleBadge: {
    background: RUST,
    color: '#fff',
    fontFamily: 'Georgia, serif',
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.04em',
    padding: '3px 9px',
    borderRadius: 999,
  },
  outOfStock: {
    color: '#8B3A2A',
    border: '1px solid #8B3A2A',
    borderRadius: 6,
    padding: 12,
    margin: 0,
    fontWeight: 600,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: NAVY,
  },
  pillRow: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
  },
  pill: {
    background: 'transparent',
    border: `1.5px solid ${NAVY}`,
    color: NAVY,
    borderRadius: 999,
    padding: '7px 14px',
    fontFamily: 'Georgia, serif',
    fontSize: 12,
    cursor: 'pointer',
    transition: 'background 0.2s, color 0.2s',
  },
  pillActive: {
    background: NAVY,
    color: '#fff',
  },
  singleOption: {
    color: NAVY,
    fontSize: 13,
    fontWeight: 600,
  },
  input: {
    padding: 10,
    borderRadius: 6,
    border: '1px solid #ccc',
    fontFamily: 'Georgia, serif',
    fontSize: 14,
    boxSizing: 'border-box',
  },
  qtyRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: '50%',
    border: `2px solid ${NAVY}`,
    background: 'transparent',
    color: NAVY,
    fontSize: 18,
    cursor: 'pointer',
    lineHeight: 1,
  },
  qtyBtnDisabled: {
    opacity: 0.35,
    cursor: 'not-allowed',
  },
  qtyNum: {
    fontWeight: 700,
    fontSize: 16,
    minWidth: 20,
    textAlign: 'center',
  },
  addBtn: {
    background: NAVY,
    color: '#fff',
    border: 'none',
    borderRadius: 999,
    padding: '13px 28px',
    fontFamily: "'Playfair Display', Georgia, serif",
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    cursor: 'pointer',
    marginTop: 4,
  },
}
