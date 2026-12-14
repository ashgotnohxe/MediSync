// Cart summary panel for Medicine Store checkout
export default function MedicineCart({
  cartItems,
  total,
  totalItems,
  onAdd,
  onRemove,
  onCheckout,
}) {
  return (
    <div className="med-cart-panel">
      <h3 className="med-section-title">🛒 Your Cart ({totalItems} items)</h3>

      {cartItems.length === 0 ? (
        <p style={{ color: "#64748b" }}>
          Your cart is empty. Add medicines to get started.
        </p>
      ) : (
        <>
          {cartItems.map((item) => (
            <div
              key={item.id}
              className="med-cart-item"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                padding: "12px 0",
                borderBottom: "1px solid #e2e8f0",
              }}
            >
              <div>
                <strong>{item.name}</strong>
                <div style={{ color: "#64748b", fontSize: 13 }}>
                  ₹{item.price} × {item.qty} = ₹{item.price * item.qty}
                </div>
              </div>

              <div className="med-qty-row">
                <button
                  type="button"
                  className="med-qty-btn"
                  onClick={() => onRemove(item.id)}
                >
                  −
                </button>
                <span className="med-qty-val">{item.qty}</span>
                <button
                  type="button"
                  className="med-qty-btn"
                  onClick={() => onAdd(item.id)}
                >
                  +
                </button>
              </div>
            </div>
          ))}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              marginTop: 18,
            }}
          >
            <strong style={{ fontSize: 20 }}>Total: ₹{total}</strong>
            <button type="button" onClick={onCheckout} className="med-checkout-btn">
              Proceed to Payment · ₹{total} →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
