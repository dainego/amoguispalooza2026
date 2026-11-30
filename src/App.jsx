
import { useEffect, useState } from "react";
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import * as XLSX from "xlsx";
import { db } from "./services/firebase";
import "./App.css";

const families = [
  "Dudesek",
  "Otero",
  "Oliver",
  "Gomez Barrios",
  "Musso",
];

const emptyForm = {
  family: "Otero",
  product: "",
  category: "Comida",
  mode: "Repartir",
  quantity: "1",
  unit: "unidad",
};

const EVENT_DATE = new Date("2026-12-05T09:00:00-03:00").getTime();

function getCountdown() {
  const remaining = Math.max(0, EVENT_DATE - Date.now());
  const totalSeconds = Math.floor(remaining / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    finished: remaining === 0,
  };
}

function App() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(() => getCountdown());

  useEffect(() => {
    const timer = window.setInterval(() => setCountdown(getCountdown()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const productsQuery = query(
      collection(db, "productos"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      productsQuery,
      (snapshot) => {
        const productsData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        setProducts(productsData);
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error("Error al leer productos:", err);
        setError("No fue posible cargar los productos desde Firestore.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const searchText = search.toLowerCase();

  const filteredProducts = products.filter(
    (item) =>
      item.product?.toLowerCase().includes(searchText) ||
      item.family?.toLowerCase().includes(searchText)
  );

  const totalProducts = products.length;

  function handleFormChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleAddProduct(event) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    const newProduct = {
      family: form.family,
      product: form.product.trim(),
      category: form.category,
      mode: form.mode,
      quantity: Number(form.quantity),
      unit: form.unit,
      createdAt: serverTimestamp(),
    };

    try {
      await addDoc(collection(db, "productos"), newProduct);

      setForm(emptyForm);
      setShowForm(false);
    } catch (err) {
      console.error("Error al guardar producto:", err);
      setError("No se pudo guardar el producto. Intentá nuevamente.");
    } finally {
      setSaving(false);
    }
  }

  function handleExportExcel() {
    const data = filteredProducts.map((item) => ({
      Familia: item.family,
      Producto: item.product,
      Categoría: item.category,
      Modalidad: item.mode,
      Cantidad: item.quantity,
      Unidad: item.unit,
    }));

    if (data.length === 0) {
      setError("No hay productos para exportar.");
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(data);

    worksheet["!cols"] = [
      { wch: 20 },
      { wch: 30 },
      { wch: 20 },
      { wch: 20 },
      { wch: 12 },
      { wch: 15 },
    ];

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Lista de Aportes"
    );

    XLSX.writeFile(
      workbook,
      "AmiguisPallooza_Lista_de_Aportes.xlsx"
    );
  }

  return (
    <div className="app">
      <header className="hero">
        <div className="hero-content">
          <div className="brand-tag">FESTIVAL · FRIENDS · FOOD</div>

          <h1>
            AMIGUIS<span>PALLOOZA</span>
          </h1>

          <p className="hero-subtitle">FOOD & DRINKS PLANNER 2026</p>

          <div className="hero-info">
            <span>📅 5 — 8 DICIEMBRE</span>
            <span>📍 PENTÁGONO · SAN ANDRÉS DE GILES</span>
          </div>

          <section className="countdown" aria-label="Cuenta regresiva para el comienzo del encuentro">
            <div className="countdown-heading">
              <span className="countdown-pulse" />
              {countdown.finished ? "¡EL ENCUENTRO COMENZÓ!" : "CUENTA REGRESIVA · COMIENZA LA AVENTURA"}
            </div>
            <div className="countdown-units">
              {[
                ["days", "DÍAS"],
                ["hours", "HORAS"],
                ["minutes", "MINUTOS"],
                ["seconds", "SEGUNDOS"],
              ].map(([unit, label]) => (
                <div className="countdown-unit" key={unit}>
                  <strong>{String(countdown[unit]).padStart(2, "0")}</strong>
                  <small>{label}</small>
                </div>
              ))}
            </div>
            <div className="countdown-target">05 DIC 2026 · 09:00 HS</div>
          </section>
        </div>

        <div className="hero-decoration">🤖</div>
      </header>

      <main className="main-content">
        <section className="welcome">
          <div>
            <span className="section-label">CENTRO DE OPERACIONES</span>
            <h2>¿Qué vamos a llevar?</h2>
            <p>
              Cada familia puede cargar libremente sus aportes.
              Todos colaboramos, todos vemos los cambios.
            </p>
          </div>

          <div className="online-status">
            <span></span>
            {loading ? "CONECTANDO..." : "PLANIFICACIÓN ABIERTA"}
          </div>
        </section>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <section className="stats">
          <div className="stat-card">
            <span>📦</span>
            <strong>{totalProducts}</strong>
            <small>Productos cargados</small>
          </div>

          <div className="stat-card">
            <span>🍖</span>
            <strong>
              {products.filter((p) => p.category === "Comida").length}
            </strong>
            <small>Comida</small>
          </div>

          <div className="stat-card">
            <span>🍹</span>
            <strong>
              {products.filter((p) => p.category === "Bebidas").length}
            </strong>
            <small>Bebidas</small>
          </div>

          <div className="stat-card">
            <span>🧹</span>
            <strong>
              {products.filter((p) => p.category === "Limpieza").length}
            </strong>
            <small>Productos de limpieza</small>
          </div>

          <div className="stat-card">
            <span>🧰</span>
            <strong>
              {products.filter((p) => p.category === "Insumos").length}
            </strong>
            <small>Insumos</small>
          </div>

          <div className="stat-card">
            <span>📅</span>
            <strong>4</strong>
            <small>Días de encuentro</small>
          </div>
        </section>

        <section className="planner">
          <div className="planner-header">
            <div>
              <span className="section-label">REGISTRO COLABORATIVO</span>
              <h2>Lista de aportes</h2>
            </div>

            <div className="planner-actions">
              <button
                className="export-button"
                onClick={handleExportExcel}
                disabled={loading || filteredProducts.length === 0}
              >
                <span>📊</span> EXPORTAR A EXCEL
              </button>

              <button
                className="add-button"
                onClick={() => setShowForm(true)}
                disabled={loading}
              >
                + AGREGAR PRODUCTO
              </button>
            </div>
          </div>

          {showForm && (
            <div className="product-form-container">
              <h3>Nuevo aporte</h3>

              <form onSubmit={handleAddProduct} className="product-form">
                <div className="form-field">
                  <label>Familia responsable</label>
                  <select
                    name="family"
                    value={form.family}
                    onChange={handleFormChange}
                    required
                  >
                    {families.map((family) => (
                      <option key={family} value={family}>
                        {family}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Producto</label>
                  <input
                    type="text"
                    name="product"
                    placeholder="Ej. Asado, cerveza, servilletas..."
                    value={form.product}
                    onChange={handleFormChange}
                    maxLength="100"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Categoría</label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="Comida">Comida</option>
                    <option value="Bebidas">Bebidas</option>
                    <option value="Limpieza">Limpieza</option>
                    <option value="Insumos">Insumos</option>
                  </select>
                </div>

                <div className="form-field">
                  <label>Modalidad del aporte</label>
                  <select
                    name="mode"
                    value={form.mode}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="Repartir">Repartir</option>
                    <option value="Trae familia">Trae familia</option>
                  </select>
                </div>

                <div className="form-field">
                  <label>Cantidad</label>
                  <input
                    type="number"
                    name="quantity"
                    min="0.5"
                    max="10000"
                    step="0.5"
                    value={form.quantity}
                    onChange={handleFormChange}
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Unidad</label>
                  <select
                    name="unit"
                    value={form.unit}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="unidad">Unidad</option>
                    <option value="kg">Kg</option>
                    <option value="litros">Litros</option>
                    <option value="botellas">Botellas</option>
                    <option value="paquetes">Paquetes</option>
                    <option value="bolsas">Bolsas</option>
                    <option value="cajas">Cajas</option>
                  </select>
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={() => {
                      setShowForm(false);
                      setForm(emptyForm);
                    }}
                    disabled={saving}
                  >
                    CANCELAR
                  </button>

                  <button
                    type="submit"
                    className="add-button"
                    disabled={saving}
                  >
                    {saving ? "GUARDANDO..." : "GUARDAR PRODUCTO"}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="toolbar">
            <input
              type="text"
              placeholder="Buscar producto o familia..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>FAMILIA</th>
                  <th>PRODUCTO</th>
                  <th>CATEGORÍA</th>
                  <th>MODALIDAD</th>
                  <th>CANTIDAD</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="empty">
                      Cargando productos...
                    </td>
                  </tr>
                ) : filteredProducts.length > 0 ? (
                  filteredProducts.map((item) => (
                    <tr key={item.id}>
                      <td>{item.family}</td>
                      <td className="product-name">{item.product}</td>
                      <td>
                        <span
                          className={`category ${item.category.toLowerCase()}`}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td>{item.mode}</td>
                      <td>
                        {item.quantity} {item.unit}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="empty">
                      {search
                        ? "No hay productos que coincidan con la búsqueda."
                        : "Todavía no hay productos cargados. ¡Agregá el primero!"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="table-footer">
            Mostrando {filteredProducts.length} de {totalProducts} productos
          </div>
        </section>

        <footer>
          <strong>AMIGUISPALLOOZA 2026</strong>
          <p>EL ÚNICO FILTRO ES EL DE LA PILETA.</p>
          <small>Organización asistida por inteligencia artificial 🤖</small>
        </footer>
      </main>
    </div>
  );
}

export default App;
