import { useState, useMemo, useCallback } from "react";
import PaymentModal from "./PaymentModal";
import DeliveryCountdown from "./DeliveryCountdown";
import MedCard from "./MedCard";
import MedicineCart from "./MedicineCart";
import { useFetch } from "../hooks/useFetch";
import { getMedicines, getOrders, createOrder } from "../services/medicineService";

export default function MedicinesPage({ username }) {
  const [symptom, setSymptom] = useState("");
  const [suggested, setSuggested] = useState([]);
  const [cart, setCart] = useState({});
  const [showPay, setShowPay] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("none");

  // Fetch medicine catalog from JSON Server
  const {
    data: medicinesData,
    loading: medicinesLoading,
    error: medicinesError,
    refetch: refetchMedicines,
  } = useFetch(() => getMedicines(), []);

  // Fetch patient's orders from JSON Server
  const {
    data: ordersData,
    loading: ordersLoading,
    error: ordersError,
    refetch: refetchOrders,
  } = useFetch(() => getOrders({ username }), [username]);

  const medicines = useMemo(() => medicinesData || [], [medicinesData]);

  const orders = useMemo(
    () =>
      [...(ordersData || [])].sort(
        (a, b) => (b.placedAt || 0) - (a.placedAt || 0)
      ),
    [ordersData]
  );

  function suggest() {
    const q = symptom.trim().toLowerCase();
    if (!q) {
      setSuggested([]);
      return;
    }
    setSuggested(
      medicines.filter((m) =>
        (m.tags || []).some((tag) => q.includes(tag) || tag.includes(q))
      )
    );
  }

  const addToCart = useCallback((id) => {
    setCart((current) => ({ ...current, [id]: (current[id] || 0) + 1 }));
  }, []);

  const removeFromCart = useCallback((id) => {
    setCart((current) => {
      const next = { ...current };
      if (next[id] > 1) next[id] -= 1;
      else delete next[id];
      return next;
    });
  }, []);

  const cartItems = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => {
          const med = medicines.find((item) => item.id === Number(id));
          return med ? { ...med, qty } : null;
        })
        .filter(Boolean),
    [cart, medicines]
  );

  const total = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cartItems]
  );

  const totalItems = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.qty, 0),
    [cartItems]
  );

  async function onPaySuccess() {
    setOrderError("");
    const orderPayload = {
      username,
      items: cartItems.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
      total,
      placedAt: Date.now(),
      status: "Confirmed",
    };

    try {
      await createOrder(orderPayload);
      setCart({});
      setShowPay(false);
      refetchOrders();
    } catch (err) {
      setOrderError(err?.message || "Could not place order. Please try again.");
    }
  }

  const categories = useMemo(
    () => ["All", ...new Set(medicines.map((med) => med.category))],
    [medicines]
  );

  const visibleMedicines = useMemo(() => {
    let list = medicines.filter(
      (med) =>
        med.name.toLowerCase().includes(search.toLowerCase()) &&
        (category === "All" || med.category === category)
    );
    if (sort === "low") list = [...list].sort((a, b) => a.price - b.price);
    else if (sort === "high") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [medicines, search, category, sort]);

  return (
    <div className="med-page">
      <h2 className="med-title">Medicine Store & Fast Pharmacy</h2>
      <p className="med-subtitle">
        Tell us your symptoms for instant recommendations · 🚚 5-minute express home delivery
      </p>

      <div className="med-search-row">
        <input
          value={symptom}
          onChange={(e) => setSymptom(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && suggest()}
          placeholder="Enter symptoms e.g. fever, headache, cold..."
          className="med-search-input"
        />
        <button onClick={suggest} className="med-search-btn" disabled={medicinesLoading}>
          Suggest Medicines
        </button>
      </div>

      {suggested.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <h3 className="med-section-title">✨ Recommended for Your Symptoms</h3>
          <div className="med-grid">
            {suggested.map((med) => (
              <MedCard
                key={med.id}
                med={med}
                qty={cart[med.id] || 0}
                onAdd={addToCart}
                onRemove={removeFromCart}
              />
            ))}
          </div>
        </div>
      )}

      <h3 className="med-section-title">All Available Medicines ({visibleMedicines.length})</h3>

      <div className="med-search-row">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by medicine name..."
          className="med-search-input"
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="med-filter-select">
          {categories.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="med-filter-select">
          <option value="none">Sort: default</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>

      {medicinesLoading && (
        <p className="doc-loading">⏳ Loading medicines...</p>
      )}

      {!medicinesLoading && medicinesError && (
        <div style={{ padding: "24px", textAlign: "center" }}>
          <p className="appt-error">{medicinesError}</p>
          <button
            type="button"
            className="med-search-btn"
            style={{ marginTop: 12 }}
            onClick={refetchMedicines}
          >
            Retry
          </button>
        </div>
      )}

      {!medicinesLoading && !medicinesError && visibleMedicines.length === 0 && (
        <p style={{ color: "#64748b" }}>No medicines found.</p>
      )}

      {!medicinesLoading && !medicinesError && visibleMedicines.length > 0 && (
        <div className="med-grid">
          {visibleMedicines.map((med) => (
            <MedCard
              key={med.id}
              med={med}
              qty={cart[med.id] || 0}
              onAdd={addToCart}
              onRemove={removeFromCart}
            />
          ))}
        </div>
      )}

      <MedicineCart
        cartItems={cartItems}
        total={total}
        totalItems={totalItems}
        onAdd={addToCart}
        onRemove={removeFromCart}
        onCheckout={() => {
          setOrderError("");
          setShowPay(true);
        }}
      />

      {orderError && (
        <div style={{ marginTop: 12 }}>
          <p className="appt-error">{orderError}</p>
        </div>
      )}

      <div style={{ marginTop: 40 }}>
        <h3 className="med-section-title">📦 Your Recent Orders</h3>

        {ordersLoading && (
          <p className="doc-loading">⏳ Loading your recent orders...</p>
        )}

        {!ordersLoading && ordersError && (
          <div style={{ padding: "20px", textAlign: "center" }}>
            <p className="appt-error">{ordersError}</p>
            <button
              type="button"
              className="med-search-btn"
              style={{ marginTop: 12 }}
              onClick={refetchOrders}
            >
              Retry
            </button>
          </div>
        )}

        {!ordersLoading && !ordersError && orders.length === 0 && (
          <p style={{ color: "#64748b" }}>No orders placed yet.</p>
        )}

        {!ordersLoading && !ordersError && orders.length > 0 && (
          <div className="med-orders-list">
            {orders.map((order, index) => (
              <div key={order.id || index} className="med-order-card">
                <div className="med-order-top">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>
                      Order #{orders.length - index} · ₹{order.total}
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      {order.items?.map((item) => `${item.name} (x${item.qty})`).join(", ")}
                    </div>
                    <div style={{ fontSize: 12, marginTop: 4 }}>
                      Status: {order.status || "Confirmed"}
                    </div>
                  </div>
                  <DeliveryCountdown placedAt={order.placedAt} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showPay && (
        <PaymentModal
          title="Medicine Order Checkout"
          amount={total}
          onClose={() => {
            setOrderError("");
            setShowPay(false);
          }}
          onSuccess={onPaySuccess}
        />
      )}

      {orderError && showPay && (
        <div className="emg3-toast bad" style={{ zIndex: 1100 }} role="alert">
          {orderError}
        </div>
      )}
    </div>
  );
}
