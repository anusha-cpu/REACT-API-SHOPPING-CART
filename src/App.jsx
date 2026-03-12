import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = "https://fakestoreapi.com/products";
const CART_KEY = "react-api-cart:v1";

function App() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState({ text: "Loading products from API…", hidden: false });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cart, setCart] = useState(() => loadCart());

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        if (!alive) return;
        setProducts(data);
        setStatus({ text: "", hidden: true });
      } catch {
        if (!alive) return;
        setStatus({
          text: "Could not load products. Please check your internet connection (this uses an online API).",
          hidden: false,
        });
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const cartItems = useMemo(() => {
    const items = [];
    for (const [id, qty] of Object.entries(cart)) {
      const p = products.find((x) => String(x.id) === String(id));
      if (!p) continue;
      items.push({ ...p, qty, lineTotal: round2(p.price * qty) });
    }
    return items;
  }, [cart, products]);

  const totals = useMemo(() => {
    const total = round2(cartItems.reduce((sum, it) => sum + it.lineTotal, 0));
    const count = cartItems.reduce((sum, it) => sum + it.qty, 0);
    return { total, count };
  }, [cartItems]);

  const clearCart = () => setCart({});

  const changeQty = (productId, delta) => {
    setCart((prev) => {
      const current = prev[productId] ?? 0;
      const next = current + delta;
      const out = { ...prev };
      if (next <= 0) delete out[productId];
      else out[productId] = next;
      return out;
    });
  };

  const checkout = () => {
    if (totals.count === 0) return alert("Cart is empty.");
    alert(`Demo checkout\n\nItems: ${totals.count}\nTotal: ${formatCurrency(totals.total)}\n\n(No payment in this project.)`);
  };

  return (
    <>
      <header className="topbar">
        <div className="wrap topbar__inner">
          <div className="brand">
            <div className="brand__logo" aria-hidden="true">
              SC
            </div>
            <div>
              <div className="brand__name">Shopping Cart</div>
              <div className="brand__sub">
                 <code></code>
              </div>
            </div>
          </div>

          <div className="topbar__actions">
            <button className="btn btn--ghost" type="button" onClick={clearCart}>
              Clear
            </button>
            <button className="btn btn--primary" type="button" onClick={() => setDrawerOpen(true)}>
              Cart <span className="badge">{totals.count}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="wrap main">
        <section className="panel">
          <div className="panel__head">
            <h1 className="h1">Products</h1>
            <p className="muted">
              API:{" "}
              <a href="https://fakestoreapi.com/" target="_blank" rel="noreferrer">
                Fake Store API
              </a>
            </p>
          </div>

          {!status.hidden ? <div className="status">{status.text}</div> : null}

          <div className="grid" aria-live="polite">
            {products.map((p) => (
              <article className="card" key={p.id}>
                <div className="thumb">
                  <img src={p.image} alt={p.title} loading="lazy" />
                </div>
                <div className="card__body">
                  <h2 className="card__title">{p.title}</h2>
                  <div className="card__meta">{p.category}</div>
                  <div className="row">
                    <div className="price">{formatCurrency(p.price)}</div>
                    <button
                      className="btn btn--primary"
                      type="button"
                      onClick={() => {
                        changeQty(String(p.id), +1);
                        setDrawerOpen(true);
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <aside className="drawer" data-open={drawerOpen ? "true" : "false"} aria-hidden={drawerOpen ? "false" : "true"}>
        <div className="drawer__head">
          <div>
            <div className="drawer__title">Your cart</div>
            <div className="drawer__sub">
              {totals.count} item{totals.count === 1 ? "" : "s"}
            </div>
          </div>
          <button className="iconBtn" type="button" aria-label="Close" onClick={() => setDrawerOpen(false)}>
            ✕
          </button>
        </div>

        <div className="drawer__body">
          <div className="cartList">
            {cartItems.map((it) => (
              <div className="cartItem" key={it.id}>
                <img src={it.image} alt={it.title} loading="lazy" />
                <div>
                  <p className="cartItem__name">{it.title}</p>
                  <div className="cartItem__meta">
                    {formatCurrency(it.price)} • Line: <strong>{formatCurrency(it.lineTotal)}</strong>
                  </div>
                  <div className="qty" aria-label="Quantity controls">
                    <button type="button" aria-label="Decrease" onClick={() => changeQty(String(it.id), -1)}>
                      −
                    </button>
                    <span>{it.qty}</span>
                    <button type="button" aria-label="Increase" onClick={() => changeQty(String(it.id), +1)}>
                      +
                    </button>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <button className="btn btn--danger" type="button" onClick={() => changeQty(String(it.id), -it.qty)}>
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {cartItems.length === 0 ? (
            <div className="empty">
              <div className="empty__title">Cart is empty</div>
              <div className="empty__sub">Add products from the list.</div>
            </div>
          ) : null}
        </div>

        <div className="drawer__foot">
          <div className="totalRow">
            <span>Total</span>
            <strong>{formatCurrency(totals.total)}</strong>
          </div>
          <button className="btn btn--primary btn--full" type="button" onClick={checkout}>
            Checkout (demo)
          </button>
        </div>
      </aside>

      <div className="backdrop" hidden={!drawerOpen} onClick={() => setDrawerOpen(false)} />
    </>
  );
}

function formatCurrency(amount) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(amount);
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const out = {};
    for (const [k, v] of Object.entries(parsed)) {
      const qty = Number(v);
      if (!Number.isFinite(qty) || qty <= 0) continue;
      out[String(k)] = Math.floor(qty);
    }
    return out;
  } catch {
    return {};
  }
}

function saveCart(nextCart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(nextCart));
  } catch {
    // ignore
  }
}

export default App;
