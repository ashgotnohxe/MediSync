import { memo } from "react";

// Memoized card so unchanged medicine items don't re-render when other cart items change.
const MedCard = memo(function MedCard({ med, qty, onAdd, onRemove }) {
  return (
    <div className="med-card">
      <div className="med-card-cat">{med.category}</div>
      <div className="med-card-name">{med.name}</div>
      <div className="med-card-price">₹{med.price}</div>

      <div className="med-card-action">
        {qty === 0 ? (
          <button type="button" onClick={() => onAdd(med.id)} className="med-add-btn">
            + Add to Cart
          </button>
        ) : (
          <div className="med-qty-row">
            <button
              type="button"
              onClick={() => onRemove(med.id)}
              className="med-qty-btn"
              aria-label={`Remove one ${med.name}`}
            >
              −
            </button>
            <span className="med-qty-val">{qty}</span>
            <button
              type="button"
              onClick={() => onAdd(med.id)}
              className="med-qty-btn"
              aria-label={`Add one ${med.name}`}
            >
              +
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

export default MedCard;
