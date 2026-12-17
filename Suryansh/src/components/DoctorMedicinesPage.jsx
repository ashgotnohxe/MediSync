import { useState, useMemo, useCallback } from "react";
import { useFetch } from "../hooks/useFetch";
import { useDebounce } from "../hooks/useDebounce";
import {
  getMedicines,
  createMedicine,
  updateMedicine,
  deleteMedicine,
  getOrders,
  createOrder,
  updateOrder,
  deleteOrder,
} from "../services/medicineService";
import { getPatients } from "../services/patientService";
import DeliveryCountdown from "./DeliveryCountdown";

const MEDS_PAGE_SIZE = 6;

function MedicineDialog({ mode, medicine, onCancel, onSaved }) {
  const [name, setName] = useState(medicine?.name || "");
  const [category, setCategory] = useState(medicine?.category || "Fever");
  const [price, setPrice] = useState(medicine?.price != null ? String(medicine.price) : "");
  const [tagsText, setTagsText] = useState((medicine?.tags || []).join(", "));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    const cleanName = name.trim();
    const numericPrice = Number(price);
    if (!cleanName) {
      setError("Enter a medicine name.");
      return;
    }
    if (!numericPrice || numericPrice <= 0) {
      setError("Enter a valid positive price.");
      return;
    }

    const tags = tagsText
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    setSaving(true);
    setError("");
    try {
      const payload = {
        name: cleanName,
        category: category.trim() || "General",
        price: numericPrice,
        tags,
      };
      if (mode === "edit") {
        await updateMedicine(medicine.id, payload);
        onSaved("Medicine updated.");
      } else {
        await createMedicine(payload);
        onSaved("Medicine added to catalog.");
      }
    } catch (err) {
      setError(err?.message || "Could not save medicine.");
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={() => !saving && onCancel()}>
      <div className="modal-box" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">{mode === "edit" ? "Edit Medicine" : "Add New Medicine"}</h3>
        <form onSubmit={handleSubmit}>
          <label className="auth-label" htmlFor="med-form-name">Medicine Name</label>
          <input
            id="med-form-name"
            className="auth-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Paracetamol 500mg"
            required
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label className="auth-label" htmlFor="med-form-cat">Category</label>
              <input
                id="med-form-cat"
                className="auth-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="auth-label" htmlFor="med-form-price">Price (₹)</label>
              <input
                id="med-form-price"
                className="auth-input"
                type="number"
                min="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <label className="auth-label" htmlFor="med-form-tags">Symptom Tags (comma separated)</label>
          <input
            id="med-form-tags"
            className="auth-input"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="fever, headache, pain"
          />

          {error && <p className="appt-error" role="alert">{error}</p>}

          <div className="emg3-controls" style={{ marginBottom: 0 }}>
            <button type="button" className="hist-refresh-btn" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="emg3-btn" disabled={saving}>
              {saving ? "Saving..." : mode === "edit" ? "Save Changes" : "Add Medicine"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function DoctorMedicinesPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("none");
  const [page, setPage] = useState(1);

  const [selectedPatient, setSelectedPatient] = useState("");
  const [cart, setCart] = useState({});
  const [orderStatusFilter, setOrderStatusFilter] = useState("All");
  const [medDialog, setMedDialog] = useState(null);
  const [actionBusyId, setActionBusyId] = useState(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [actionError, setActionError] = useState("");

  const debouncedSearch = useDebounce(search, 300);

  const {
    data: medicinesData,
    loading: medicinesLoading,
    error: medicinesError,
    refetch: refetchMedicines,
  } = useFetch(() => getMedicines(), []);

  const {
    data: ordersData,
    loading: ordersLoading,
    error: ordersError,
    refetch: refetchOrders,
  } = useFetch(() => getOrders(), []);

  const { data: patientsData } = useFetch(() => getPatients(), []);

  const medicines = useMemo(() => medicinesData || [], [medicinesData]);
  const patients = useMemo(() => patientsData || [], [patientsData]);
  const activePatient = selectedPatient || patients[0]?.name || "";

  const categories = useMemo(
    () => ["All", ...new Set(medicines.map((m) => m.category).filter(Boolean))],
    [medicines]
  );

  const filteredMedicines = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    let list = medicines.filter((med) => {
      const nameMatch = (med.name || "").toLowerCase().includes(q);
      const tagMatch = (med.tags || []).some((t) => t.toLowerCase().includes(q));
      const catMatch = category === "All" || med.category === category;
      return (nameMatch || tagMatch) && catMatch;
    });

    if (sort === "low") list = [...list].sort((a, b) => a.price - b.price);
    else if (sort === "high") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [medicines, debouncedSearch, category, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredMedicines.length / MEDS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedMedicines = filteredMedicines.slice(
    (safePage - 1) * MEDS_PAGE_SIZE,
    safePage * MEDS_PAGE_SIZE
  );

  const addToCart = useCallback((id) => {
    setCart((curr) => ({ ...curr, [id]: (curr[id] || 0) + 1 }));
  }, []);

  const removeFromCart = useCallback((id) => {
    setCart((curr) => {
      const next = { ...curr };
      if (next[id] > 1) next[id] -= 1;
      else delete next[id];
      return next;
    });
  }, []);

  const cartItems = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => {
          const med = medicines.find((m) => String(m.id) === String(id));
          return med ? { ...med, qty } : null;
        })
        .filter(Boolean),
    [cart, medicines]
  );

  const cartTotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cartItems]
  );

  const orders = useMemo(() => {
    const list = [...(ordersData || [])].sort(
      (a, b) => (b.placedAt || 0) - (a.placedAt || 0)
    );
    if (orderStatusFilter === "All") return list;
    return list.filter((o) => (o.status || "Confirmed") === orderStatusFilter);
  }, [ordersData, orderStatusFilter]);

  async function handleDispatchOrder() {
    if (!activePatient || cartItems.length === 0 || placingOrder) return;
    setPlacingOrder(true);
    setActionError("");
    setFeedback("");

    try {
      await createOrder({
        username: activePatient,
        items: cartItems.map(({ id, name, price, qty }) => ({ id, name, price, qty })),
        total: cartTotal,
        placedAt: Date.now(),
        status: "Confirmed",
      });
      setCart({});
      setFeedback(`✅ Dispatched medicine order (₹${cartTotal}) for ${activePatient}.`);
      refetchOrders();
    } catch (err) {
      setActionError(err?.message || "Could not create order.");
    } finally {
      setPlacingOrder(false);
    }
  }

  async function handleDeleteMedicine(med) {
    if (actionBusyId !== null) return;
    setActionBusyId(`med-${med.id}`);
    setActionError("");
    try {
      await deleteMedicine(med.id);
      setFeedback(`Deleted ${med.name}.`);
      refetchMedicines();
    } catch (err) {
      setActionError(err?.message || "Could not delete medicine.");
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleUpdateOrderStatus(order, status) {
    if (actionBusyId !== null) return;
    setActionBusyId(`order-${order.id}`);
    setActionError("");
    try {
      await updateOrder(order.id, { status });
      refetchOrders();
    } catch (err) {
      setActionError(err?.message || "Could not update order status.");
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleCancelOrder(order) {
    if (actionBusyId !== null) return;
    setActionBusyId(`order-${order.id}`);
    setActionError("");
    try {
      await deleteOrder(order.id);
      refetchOrders();
    } catch (err) {
      setActionError(err?.message || "Could not cancel order.");
    } finally {
      setActionBusyId(null);
    }
  }

  return (
    <div className="med-page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div>
          <h2 className="med-title">Pharmacy, Medicines &amp; Orders</h2>
          <p className="med-subtitle">
            Manage pharmacy catalog, prescribe medicine orders for patients, and track deliveries
          </p>
        </div>
        <button type="button" className="emg3-btn" onClick={() => setMedDialog({ mode: "add" })}>
          + Add Medicine
        </button>
      </div>

      {feedback && <p className="appt-success" role="status" style={{ marginBottom: 14 }}>{feedback}</p>}
      {actionError && <p className="appt-error" role="alert" style={{ marginBottom: 14 }}>{actionError}</p>}

      <div className="med-search-row" style={{ flexWrap: "wrap", marginBottom: 16 }}>
        <input
          className="med-search-input"
          type="search"
          aria-label="Search medicines"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="🔍 Search medicines or symptom tags..."
        />
        <select
          className="med-filter-select"
          aria-label="Filter by category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <select
          className="med-filter-select"
          aria-label="Sort medicines"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
        >
          <option value="none">Sort: Default</option>
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
        </select>
      </div>

      {medicinesLoading && <p className="doc-loading" role="status">⏳ Loading medicines...</p>}

      {!medicinesLoading && medicinesError && (
        <div className="empty-state" style={{ padding: 24 }}>
          <p className="appt-error" role="alert">{medicinesError}</p>
          <button type="button" className="med-search-btn" style={{ marginTop: 12, padding: "10px 20px" }} onClick={refetchMedicines}>
            Retry
          </button>
        </div>
      )}

      {!medicinesLoading && !medicinesError && paginatedMedicines.length === 0 && (
        <div className="empty-state">
          <p>No medicines match your search.</p>
        </div>
      )}

      {!medicinesLoading && !medicinesError && paginatedMedicines.length > 0 && (
        <>
          <div className="med-grid">
            {paginatedMedicines.map((med) => {
              const qty = cart[med.id] || 0;
              const isBusy = actionBusyId === `med-${med.id}`;
              return (
                <div key={med.id} className="med-card">
                  <div>
                    <div className="med-card-cat">{med.category}</div>
                    <div className="med-card-name">{med.name}</div>
                    <div className="med-card-price">₹{med.price}</div>
                    {med.tags?.length > 0 && (
                      <div style={{ fontSize: 11, color: "var(--theme-text-muted)", marginBottom: 10 }}>
                        {med.tags.join(", ")}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "grid", gap: 6 }}>
                    {qty > 0 ? (
                      <div className="med-qty-row">
                        <button type="button" className="med-qty-btn" onClick={() => removeFromCart(med.id)}>-</button>
                        <span className="med-qty-val">{qty}</span>
                        <button type="button" className="med-qty-btn" onClick={() => addToCart(med.id)}>+</button>
                      </div>
                    ) : (
                      <button type="button" className="med-add-btn" onClick={() => addToCart(med.id)}>
                        + Prescribe to Cart
                      </button>
                    )}

                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        className="hist-refresh-btn"
                        style={{ flex: 1, fontSize: 12, padding: "4px 8px" }}
                        onClick={() => setMedDialog({ mode: "edit", medicine: med })}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="appt-cancel-btn-sm"
                        style={{ flex: 1 }}
                        disabled={isBusy}
                        onClick={() => handleDeleteMedicine(med)}
                      >
                        {isBusy ? "..." : "Delete"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredMedicines.length > MEDS_PAGE_SIZE && (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginBottom: 24 }}>
              <button
                type="button"
                className="doc-filter-pill"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ← Prev
              </button>
              <span style={{ fontWeight: 600, fontSize: 14 }}>
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                className="doc-filter-pill"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {cartItems.length > 0 && (
        <div className="emg3-card" style={{ marginBottom: 28 }}>
          <h3 className="doc-section-heading" style={{ marginTop: 0 }}>
            🛒 Dispatch Prescription Order (₹{cartTotal})
          </h3>
          <div style={{ marginBottom: 12 }}>
            <label className="auth-label" htmlFor="med-order-patient">Assign to Patient</label>
            <select
              id="med-order-patient"
              className="emg3-select"
              style={{ width: "100%" }}
              value={activePatient}
              onChange={(e) => setSelectedPatient(e.target.value)}
            >
              {patients.length === 0 && <option value="">No registered patients</option>}
              {patients.map((p) => (
                <option key={p.id} value={p.name}>{p.name}</option>
              ))}
            </select>
          </div>
          <div style={{ fontSize: 13, marginBottom: 12 }}>
            {cartItems.map((item) => (
              <span key={item.id} style={{ marginRight: 12 }}>
                <strong>{item.name}</strong> ×{item.qty} (₹{item.price * item.qty})
              </span>
            ))}
          </div>
          <button
            type="button"
            className="med-checkout-btn"
            disabled={!activePatient || placingOrder}
            onClick={handleDispatchOrder}
          >
            {placingOrder ? "Dispatching..." : `Create Order for ${activePatient || "Patient"} (₹${cartTotal})`}
          </button>
        </div>
      )}

      <div style={{ marginTop: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
          <h3 className="med-section-title" style={{ margin: 0 }}>
            📦 Patient Medicine Orders ({orders.length})
          </h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <select
              className="emg3-select"
              aria-label="Filter orders by status"
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
            >
              <option value="All">All statuses</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Dispatched">Dispatched</option>
              <option value="Delivered">Delivered</option>
            </select>
            <button type="button" className="hist-refresh-btn" onClick={refetchOrders}>
              🔄 Refresh
            </button>
          </div>
        </div>

        {ordersLoading && <p className="doc-loading" role="status">⏳ Loading medicine orders...</p>}

        {!ordersLoading && ordersError && (
          <div className="empty-state" style={{ padding: 20 }}>
            <p className="appt-error" role="alert">{ordersError}</p>
            <button type="button" className="med-search-btn" style={{ marginTop: 10, padding: "8px 18px" }} onClick={refetchOrders}>
              Retry Orders
            </button>
          </div>
        )}

        {!ordersLoading && !ordersError && orders.length === 0 && (
          <p className="emg3-muted">No medicine orders found.</p>
        )}

        {!ordersLoading && !ordersError && orders.length > 0 && (
          <div className="med-orders-list">
            {orders.map((order) => {
              const isBusy = actionBusyId === `order-${order.id}`;
              return (
                <div key={order.id} className="med-order-card">
                  <div className="med-order-top" style={{ flexWrap: "wrap", gap: 12 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>
                        {order.username || "Patient"} · Order #{order.id} · ₹{order.total}
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--theme-text-muted)", marginTop: 2 }}>
                        {(order.items || []).map((i) => `${i.name} (x${i.qty})`).join(", ")}
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      {order.placedAt && <DeliveryCountdown placedAt={order.placedAt} />}
                      <select
                        className="emg3-select"
                        style={{ padding: "6px 10px", fontSize: 12.5 }}
                        aria-label={`Order status for order ${order.id}`}
                        value={order.status || "Confirmed"}
                        disabled={isBusy}
                        onChange={(e) => handleUpdateOrderStatus(order, e.target.value)}
                      >
                        <option value="Confirmed">Confirmed</option>
                        <option value="Dispatched">Dispatched</option>
                        <option value="Delivered">Delivered</option>
                      </select>
                      <button
                        type="button"
                        className="appt-cancel-btn-sm"
                        disabled={isBusy}
                        onClick={() => handleCancelOrder(order)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {medDialog && (
        <MedicineDialog
          mode={medDialog.mode}
          medicine={medDialog.medicine}
          onCancel={() => setMedDialog(null)}
          onSaved={(msg) => {
            setMedDialog(null);
            setFeedback(msg);
            refetchMedicines();
          }}
        />
      )}
    </div>
  );
}
