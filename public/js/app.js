(() => {
  const API_BASE = "./api/v1";
  const STORAGE_TOKEN = "minimarket_token";
  const STORAGE_USUARIO = "minimarket_usuario";
  const LIMITE_PAGINA = 5;

  const estado = {
    categorias: { pagina: 1, totalPaginas: 1, buscar: "" },
    productos: { pagina: 1, totalPaginas: 1, buscar: "" },
    ventas: { pagina: 1, totalPaginas: 1, buscar: "" },
  };

  // Referencias generales
  const seccionLogin = document.getElementById("seccionLogin");
  const seccionApp = document.getElementById("seccionApp");
  const barraSesion = document.getElementById("barraSesion");
  const infoUsuario = document.getElementById("infoUsuario");
  const btnCerrarSesion = document.getElementById("btnCerrarSesion");

  const panelMensaje = document.getElementById("panelMensaje");
  const mensajeCodigo = document.getElementById("mensajeCodigo");
  const mensajeTexto = document.getElementById("mensajeTexto");
  const mensajeListaErrores = document.getElementById("mensajeListaErrores");
  const btnCerrarMensaje = document.getElementById("btnCerrarMensaje");

  // Helpers de sesión
  const obtenerToken = () => sessionStorage.getItem(STORAGE_TOKEN);
  const obtenerUsuario = () => {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_USUARIO) || "null");
    } catch {
      return null;
    }
  };
  const esAdmin = () => obtenerUsuario()?.rol === "ADMIN";

  const guardarSesion = (token, usuario) => {
    sessionStorage.setItem(STORAGE_TOKEN, token);
    sessionStorage.setItem(STORAGE_USUARIO, JSON.stringify(usuario));
  };

  const limpiarSesion = () => {
    sessionStorage.removeItem(STORAGE_TOKEN);
    sessionStorage.removeItem(STORAGE_USUARIO);
  };

  // Panel de mensajes HTTP
  const mostrarMensaje = (status, texto, errores = [], esExito = false) => {
    panelMensaje.classList.remove("d-none", "alert-success", "alert-danger");
    panelMensaje.classList.add(esExito ? "alert-success" : "alert-danger");
    mensajeCodigo.textContent = `HTTP ${status}: `;
    mensajeTexto.textContent = texto || (esExito ? "Operación exitosa" : "Error en la solicitud");

    mensajeListaErrores.innerHTML = "";
    if (Array.isArray(errores) && errores.length > 0) {
      errores.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        mensajeListaErrores.appendChild(li);
      });
      mensajeListaErrores.classList.remove("d-none");
    } else {
      mensajeListaErrores.classList.add("d-none");
    }
  };

  btnCerrarMensaje.addEventListener("click", () => {
    panelMensaje.classList.add("d-none");
  });

  // Escape básico para renderizar texto seguro en tablas
  const esc = (valor) =>
    String(valor ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  // Cliente fetch centralizado
  const apiFetch = async (
    ruta,
    { method = "GET", body = null, autenticado = true, silencioso = false } = {}
  ) => {
    const headers = {};
    if (body !== null) {
      headers["Content-Type"] = "application/json";
    }
    if (autenticado) {
      const token = obtenerToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    const respuesta = await fetch(`${API_BASE}${ruta}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
    });

    let data = null;
    const contentType = respuesta.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      data = await respuesta.json();
    }

    if (respuesta.status === 401 && autenticado) {
      limpiarSesion();
      renderizarVistaSesion();
      mostrarMensaje(
        401,
        data?.error || "Sesión expirada o token inválido. Inicie sesión nuevamente.",
        [],
        false
      );
      return { ok: false, status: 401, data };
    }

    if (!respuesta.ok) {
      mostrarMensaje(
        respuesta.status,
        data?.error || data?.mensaje || respuesta.statusText,
        data?.errores || [],
        false
      );
      return { ok: false, status: respuesta.status, data };
    }

    if (!silencioso) {
      mostrarMensaje(
        respuesta.status,
        data?.mensaje || `${method} ${ruta} completado correctamente`,
        [],
        true
      );
    }

    return { ok: true, status: respuesta.status, data };
  };

  // Control de vista Login vs App según sesión y rol
  const renderizarVistaSesion = () => {
    const token = obtenerToken();
    const usuario = obtenerUsuario();

    if (!token || !usuario) {
      seccionLogin.classList.remove("d-none");
      seccionApp.classList.add("d-none");
      barraSesion.classList.add("d-none");
      return false;
    }

    seccionLogin.classList.add("d-none");
    seccionApp.classList.remove("d-none");
    barraSesion.classList.remove("d-none");
    infoUsuario.textContent = `${usuario.nombre || usuario.usuario} (${usuario.rol})`;

    document.querySelectorAll(".solo-admin").forEach((el) => {
      el.classList.toggle("d-none", !esAdmin());
    });

    // Precargar usuario_id por defecto en formulario de ventas
    const inputVentaUsuario = document.getElementById("ventaUsuarioId");
    if (inputVentaUsuario && !inputVentaUsuario.value) {
      inputVentaUsuario.value = usuario.id;
    }

    return true;
  };

  // ==================== LOGIN / LOGOUT ====================
  document.getElementById("formLogin").addEventListener("submit", async (e) => {
    e.preventDefault();
    const usuario = document.getElementById("loginUsuario").value.trim();
    const password = document.getElementById("loginPassword").value;

    const res = await apiFetch("/auth/login", {
      method: "POST",
      body: { usuario, password },
      autenticado: false,
      silencioso: true,
    });

    if (res.ok && res.data?.token) {
      guardarSesion(res.data.token, res.data.usuario);
      document.getElementById("formLogin").reset();
      renderizarVistaSesion();
      mostrarMensaje(
        res.status,
        `Bienvenido ${res.data.usuario.nombre} (${res.data.usuario.rol})`,
        [],
        true
      );
      await cargarTodo();
    }
  });

  btnCerrarSesion.addEventListener("click", () => {
    limpiarSesion();
    renderizarVistaSesion();
    mostrarMensaje(200, "Sesión cerrada correctamente", [], true);
  });

  // ==================== RESÚMENES (<select>) ====================
  const poblarSelect = (selectEl, items, campoTexto, placeholder = "Seleccione...") => {
    const valorActual = selectEl.value;
    selectEl.innerHTML = `<option value="">${placeholder}</option>`;
    items.forEach((item) => {
      const opt = document.createElement("option");
      opt.value = item.id;
      opt.textContent = `#${item.id} — ${item[campoTexto]}`;
      selectEl.appendChild(opt);
    });
    if (valorActual) {
      selectEl.value = valorActual;
    }
  };

  const cargarResumenCategorias = async () => {
    const res = await apiFetch("/categorias/resumen", { silencioso: true });
    if (!res.ok) return;
    poblarSelect(
      document.getElementById("patchCatId"),
      res.data,
      "nombre",
      "Seleccione categoría..."
    );
    poblarSelect(
      document.getElementById("prodCategoriaId"),
      res.data,
      "nombre",
      "Seleccione categoría..."
    );
  };

  const cargarResumenProductos = async () => {
    const res = await apiFetch("/productos/resumen", { silencioso: true });
    if (!res.ok) return;
    poblarSelect(
      document.getElementById("patchProdId"),
      res.data,
      "nombre",
      "Seleccione producto..."
    );
    poblarSelect(
      document.getElementById("ventaProductoId"),
      res.data,
      "nombre",
      "Seleccione producto..."
    );
  };

  const cargarResumenVentas = async () => {
    const res = await apiFetch("/ventas/resumen", { silencioso: true });
    if (!res.ok) return;
    poblarSelect(
      document.getElementById("patchVentaId"),
      res.data,
      "numero_boleta",
      "Seleccione boleta..."
    );
  };

  // ==================== CATEGORÍAS ====================
  const cargarCategorias = async () => {
    const { pagina, buscar } = estado.categorias;
    const qs = new URLSearchParams({ pagina, limite: LIMITE_PAGINA });
    if (buscar) qs.set("buscar", buscar);

    const res = await apiFetch(`/categorias?${qs.toString()}`, { silencioso: true });
    if (!res.ok) return;

    const { datos, total, totalPaginas } = res.data;
    estado.categorias.totalPaginas = totalPaginas || 1;

    const tbody = document.getElementById("tbodyCategorias");
    tbody.innerHTML = "";

    if (datos.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="6" class="text-center text-muted py-3">Sin resultados</td></tr>';
    } else {
      datos.forEach((cat) => {
        const tr = document.createElement("tr");
        const botonesAdmin = esAdmin()
          ? `<button class="btn btn-outline-secondary btn-sm me-1 btn-edit-cat" data-id="${cat.id}">Editar</button>
             <button class="btn btn-outline-danger btn-sm btn-del-cat" data-id="${cat.id}" data-nombre="${esc(cat.nombre)}">Eliminar</button>`
          : `<span class="text-muted small">Solo PATCH</span>`;

        tr.innerHTML = `
          <td>${cat.id}</td>
          <td><code>${esc(cat.codigo)}</code></td>
          <td>${esc(cat.nombre)}</td>
          <td>${esc(cat.pasillo)}</td>
          <td>${esc(cat.tipo_almacenamiento)}</td>
          <td class="text-end acciones-celda">${botonesAdmin}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    document.getElementById("pagInfoCategorias").textContent =
      `Página ${pagina} de ${estado.categorias.totalPaginas} (Total: ${total})`;
    document.getElementById("prevCategorias").disabled = pagina <= 1;
    document.getElementById("nextCategorias").disabled = pagina >= estado.categorias.totalPaginas;
  };

  const resetFormCategoria = () => {
    document.getElementById("formCategoria").reset();
    document.getElementById("catId").value = "";
    document.getElementById("tituloFormCategoria").textContent = "Crear Categoría (POST)";
    document.getElementById("btnCancelarEditCategoria").classList.add("d-none");
  };

  document.getElementById("formBuscarCategorias").addEventListener("submit", (e) => {
    e.preventDefault();
    estado.categorias.buscar = document.getElementById("buscarCategorias").value.trim();
    estado.categorias.pagina = 1;
    cargarCategorias();
  });

  document.getElementById("limpiarBuscarCategorias").addEventListener("click", () => {
    document.getElementById("buscarCategorias").value = "";
    estado.categorias.buscar = "";
    estado.categorias.pagina = 1;
    cargarCategorias();
  });

  document.getElementById("prevCategorias").addEventListener("click", () => {
    if (estado.categorias.pagina > 1) {
      estado.categorias.pagina -= 1;
      cargarCategorias();
    }
  });

  document.getElementById("nextCategorias").addEventListener("click", () => {
    if (estado.categorias.pagina < estado.categorias.totalPaginas) {
      estado.categorias.pagina += 1;
      cargarCategorias();
    }
  });

  document.getElementById("btnCancelarEditCategoria").addEventListener("click", resetFormCategoria);

  document.getElementById("formCategoria").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("catId").value;
    const payload = {
      codigo: document.getElementById("catCodigo").value.trim(),
      nombre: document.getElementById("catNombre").value.trim(),
      descripcion: document.getElementById("catDescripcion").value.trim() || null,
      pasillo: document.getElementById("catPasillo").value.trim(),
      tipo_almacenamiento: document.getElementById("catAlmacenamiento").value.trim(),
    };

    const res = id
      ? await apiFetch(`/categorias/${id}`, { method: "PUT", body: payload })
      : await apiFetch("/categorias", { method: "POST", body: payload });

    if (res.ok) {
      resetFormCategoria();
      await Promise.all([cargarCategorias(), cargarResumenCategorias()]);
    }
  });

  document.getElementById("formPatchCategoria").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("patchCatId").value;
    const pasillo = document.getElementById("patchCatPasillo").value.trim();
    if (!id) return;

    const res = await apiFetch(`/categorias/${id}`, {
      method: "PATCH",
      body: { pasillo },
    });

    if (res.ok) {
      document.getElementById("patchCatPasillo").value = "";
      await cargarCategorias();
    }
  });

  document.getElementById("tbodyCategorias").addEventListener("click", async (e) => {
    const btnEdit = e.target.closest(".btn-edit-cat");
    if (btnEdit) {
      const id = btnEdit.dataset.id;
      const res = await apiFetch(`/categorias/${id}`, { silencioso: true });
      if (res.ok) {
        const c = res.data;
        document.getElementById("catId").value = c.id;
        document.getElementById("catCodigo").value = c.codigo;
        document.getElementById("catNombre").value = c.nombre;
        document.getElementById("catDescripcion").value = c.descripcion || "";
        document.getElementById("catPasillo").value = c.pasillo;
        document.getElementById("catAlmacenamiento").value = c.tipo_almacenamiento;
        document.getElementById("tituloFormCategoria").textContent = `Editar Categoría #${c.id} (PUT)`;
        document.getElementById("btnCancelarEditCategoria").classList.remove("d-none");
      }
      return;
    }

    const btnDel = e.target.closest(".btn-del-cat");
    if (btnDel) {
      const id = btnDel.dataset.id;
      const nombre = btnDel.dataset.nombre;
      if (!window.confirm(`¿Eliminar lógicamente la categoría "${nombre}" (#${id})?`)) return;

      const res = await apiFetch(`/categorias/${id}`, { method: "DELETE" });
      if (res.ok) {
        await Promise.all([cargarCategorias(), cargarResumenCategorias()]);
      }
    }
  });

  // ==================== PRODUCTOS ====================
  const cargarProductos = async () => {
    const { pagina, buscar } = estado.productos;
    const qs = new URLSearchParams({ pagina, limite: LIMITE_PAGINA });
    if (buscar) qs.set("buscar", buscar);

    const res = await apiFetch(`/productos?${qs.toString()}`, { silencioso: true });
    if (!res.ok) return;

    const { datos, total, totalPaginas } = res.data;
    estado.productos.totalPaginas = totalPaginas || 1;

    const tbody = document.getElementById("tbodyProductos");
    tbody.innerHTML = "";

    if (datos.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="8" class="text-center text-muted py-3">Sin resultados</td></tr>';
    } else {
      datos.forEach((p) => {
        const tr = document.createElement("tr");
        const botonesAdmin = esAdmin()
          ? `<button class="btn btn-outline-secondary btn-sm me-1 btn-edit-prod" data-id="${p.id}">Editar</button>
             <button class="btn btn-outline-danger btn-sm btn-del-prod" data-id="${p.id}" data-nombre="${esc(p.nombre)}">Eliminar</button>`
          : `<span class="text-muted small">Solo PATCH</span>`;

        tr.innerHTML = `
          <td>${p.id}</td>
          <td><code>${esc(p.codigo_barras)}</code></td>
          <td>${esc(p.nombre)}</td>
          <td>${esc(p.marca)}</td>
          <td>${esc(p.categoria_nombre)}</td>
          <td class="text-end">S/ ${Number(p.precio).toFixed(2)}</td>
          <td class="text-end">${p.stock}</td>
          <td class="text-end acciones-celda">${botonesAdmin}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    document.getElementById("pagInfoProductos").textContent =
      `Página ${pagina} de ${estado.productos.totalPaginas} (Total: ${total})`;
    document.getElementById("prevProductos").disabled = pagina <= 1;
    document.getElementById("nextProductos").disabled = pagina >= estado.productos.totalPaginas;
  };

  const resetFormProducto = () => {
    document.getElementById("formProducto").reset();
    document.getElementById("prodId").value = "";
    document.getElementById("tituloFormProducto").textContent = "Crear Producto (POST)";
    document.getElementById("btnCancelarEditProducto").classList.add("d-none");
  };

  document.getElementById("formBuscarProductos").addEventListener("submit", (e) => {
    e.preventDefault();
    estado.productos.buscar = document.getElementById("buscarProductos").value.trim();
    estado.productos.pagina = 1;
    cargarProductos();
  });

  document.getElementById("limpiarBuscarProductos").addEventListener("click", () => {
    document.getElementById("buscarProductos").value = "";
    estado.productos.buscar = "";
    estado.productos.pagina = 1;
    cargarProductos();
  });

  document.getElementById("prevProductos").addEventListener("click", () => {
    if (estado.productos.pagina > 1) {
      estado.productos.pagina -= 1;
      cargarProductos();
    }
  });

  document.getElementById("nextProductos").addEventListener("click", () => {
    if (estado.productos.pagina < estado.productos.totalPaginas) {
      estado.productos.pagina += 1;
      cargarProductos();
    }
  });

  document.getElementById("btnCancelarEditProducto").addEventListener("click", resetFormProducto);

  document.getElementById("formProducto").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("prodId").value;
    const payload = {
      codigo_barras: document.getElementById("prodCodigo").value.trim(),
      nombre: document.getElementById("prodNombre").value.trim(),
      marca: document.getElementById("prodMarca").value.trim(),
      precio: Number(document.getElementById("prodPrecio").value),
      stock: Number(document.getElementById("prodStock").value),
      categoria_id: Number(document.getElementById("prodCategoriaId").value),
    };

    const res = id
      ? await apiFetch(`/productos/${id}`, { method: "PUT", body: payload })
      : await apiFetch("/productos", { method: "POST", body: payload });

    if (res.ok) {
      resetFormProducto();
      await Promise.all([cargarProductos(), cargarResumenProductos()]);
    }
  });

  document.getElementById("formPatchProducto").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("patchProdId").value;
    const stock = Number(document.getElementById("patchProdStock").value);
    if (!id) return;

    const res = await apiFetch(`/productos/${id}`, {
      method: "PATCH",
      body: { stock },
    });

    if (res.ok) {
      document.getElementById("patchProdStock").value = "";
      await cargarProductos();
    }
  });

  document.getElementById("tbodyProductos").addEventListener("click", async (e) => {
    const btnEdit = e.target.closest(".btn-edit-prod");
    if (btnEdit) {
      const id = btnEdit.dataset.id;
      const res = await apiFetch(`/productos/${id}`, { silencioso: true });
      if (res.ok) {
        const p = res.data;
        document.getElementById("prodId").value = p.id;
        document.getElementById("prodCodigo").value = p.codigo_barras;
        document.getElementById("prodNombre").value = p.nombre;
        document.getElementById("prodMarca").value = p.marca;
        document.getElementById("prodPrecio").value = p.precio;
        document.getElementById("prodStock").value = p.stock;
        document.getElementById("prodCategoriaId").value = p.categoria_id;
        document.getElementById("tituloFormProducto").textContent = `Editar Producto #${p.id} (PUT)`;
        document.getElementById("btnCancelarEditProducto").classList.remove("d-none");
      }
      return;
    }

    const btnDel = e.target.closest(".btn-del-prod");
    if (btnDel) {
      const id = btnDel.dataset.id;
      const nombre = btnDel.dataset.nombre;
      if (!window.confirm(`¿Eliminar lógicamente el producto "${nombre}" (#${id})?`)) return;

      const res = await apiFetch(`/productos/${id}`, { method: "DELETE" });
      if (res.ok) {
        await Promise.all([cargarProductos(), cargarResumenProductos()]);
      }
    }
  });

  // ==================== VENTAS ====================
  const cargarVentas = async () => {
    const { pagina, buscar } = estado.ventas;
    const qs = new URLSearchParams({ pagina, limite: LIMITE_PAGINA });
    if (buscar) qs.set("buscar", buscar);

    const res = await apiFetch(`/ventas?${qs.toString()}`, { silencioso: true });
    if (!res.ok) return;

    const { datos, total, totalPaginas } = res.data;
    estado.ventas.totalPaginas = totalPaginas || 1;

    const tbody = document.getElementById("tbodyVentas");
    tbody.innerHTML = "";

    if (datos.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="9" class="text-center text-muted py-3">Sin resultados</td></tr>';
    } else {
      datos.forEach((v) => {
        const tr = document.createElement("tr");
        const badgeEstado =
          v.estado === "PAGADA"
            ? "text-bg-success"
            : v.estado === "PENDIENTE"
              ? "text-bg-warning"
              : "text-bg-secondary";

        const botonesAdmin = esAdmin()
          ? `<button class="btn btn-outline-secondary btn-sm me-1 btn-edit-venta" data-id="${v.id}">Editar</button>
             <button class="btn btn-outline-danger btn-sm btn-del-venta" data-id="${v.id}" data-boleta="${esc(v.numero_boleta)}">Eliminar</button>`
          : `<span class="text-muted small">Solo PATCH</span>`;

        tr.innerHTML = `
          <td>${v.id}</td>
          <td><code>${esc(v.numero_boleta)}</code></td>
          <td>${esc(v.producto_nombre)}</td>
          <td>${esc(v.usuario)}</td>
          <td class="text-end">${v.cantidad}</td>
          <td class="text-end">S/ ${Number(v.total).toFixed(2)}</td>
          <td>${esc(v.metodo_pago)}</td>
          <td><span class="badge ${badgeEstado}">${esc(v.estado)}</span></td>
          <td class="text-end acciones-celda">${botonesAdmin}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    document.getElementById("pagInfoVentas").textContent =
      `Página ${pagina} de ${estado.ventas.totalPaginas} (Total: ${total})`;
    document.getElementById("prevVentas").disabled = pagina <= 1;
    document.getElementById("nextVentas").disabled = pagina >= estado.ventas.totalPaginas;
  };

  const resetFormVenta = () => {
    document.getElementById("formVenta").reset();
    document.getElementById("ventaId").value = "";
    const usuario = obtenerUsuario();
    if (usuario?.id) {
      document.getElementById("ventaUsuarioId").value = usuario.id;
    }
    document.getElementById("tituloFormVenta").textContent = "Registrar Venta (POST)";
    document.getElementById("btnCancelarEditVenta").classList.add("d-none");
  };

  // Cálculo automático de total al cambiar cantidad o precio unitario
  const recalcularTotalVenta = () => {
    const cant = Number(document.getElementById("ventaCantidad").value);
    const pu = Number(document.getElementById("ventaPrecioUnitario").value);
    if (Number.isFinite(cant) && Number.isFinite(pu) && cant > 0 && pu >= 0) {
      document.getElementById("ventaTotal").value = (cant * pu).toFixed(2);
    }
  };
  document.getElementById("ventaCantidad").addEventListener("input", recalcularTotalVenta);
  document.getElementById("ventaPrecioUnitario").addEventListener("input", recalcularTotalVenta);

  document.getElementById("formBuscarVentas").addEventListener("submit", (e) => {
    e.preventDefault();
    estado.ventas.buscar = document.getElementById("buscarVentas").value.trim();
    estado.ventas.pagina = 1;
    cargarVentas();
  });

  document.getElementById("limpiarBuscarVentas").addEventListener("click", () => {
    document.getElementById("buscarVentas").value = "";
    estado.ventas.buscar = "";
    estado.ventas.pagina = 1;
    cargarVentas();
  });

  document.getElementById("prevVentas").addEventListener("click", () => {
    if (estado.ventas.pagina > 1) {
      estado.ventas.pagina -= 1;
      cargarVentas();
    }
  });

  document.getElementById("nextVentas").addEventListener("click", () => {
    if (estado.ventas.pagina < estado.ventas.totalPaginas) {
      estado.ventas.pagina += 1;
      cargarVentas();
    }
  });

  document.getElementById("btnCancelarEditVenta").addEventListener("click", resetFormVenta);

  document.getElementById("formVenta").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("ventaId").value;
    const payload = {
      numero_boleta: document.getElementById("ventaBoleta").value.trim(),
      producto_id: Number(document.getElementById("ventaProductoId").value),
      usuario_id: Number(document.getElementById("ventaUsuarioId").value),
      cantidad: Number(document.getElementById("ventaCantidad").value),
      precio_unitario: Number(document.getElementById("ventaPrecioUnitario").value),
      total: Number(document.getElementById("ventaTotal").value),
      metodo_pago: document.getElementById("ventaMetodoPago").value,
      estado: document.getElementById("ventaEstado").value,
    };

    const res = id
      ? await apiFetch(`/ventas/${id}`, { method: "PUT", body: payload })
      : await apiFetch("/ventas", { method: "POST", body: payload });

    if (res.ok) {
      resetFormVenta();
      await Promise.all([cargarVentas(), cargarResumenVentas()]);
    }
  });

  document.getElementById("formPatchVenta").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("patchVentaId").value;
    const nuevoEstado = document.getElementById("patchVentaEstado").value;
    if (!id) return;

    const res = await apiFetch(`/ventas/${id}`, {
      method: "PATCH",
      body: { estado: nuevoEstado },
    });

    if (res.ok) {
      await cargarVentas();
    }
  });

  document.getElementById("tbodyVentas").addEventListener("click", async (e) => {
    const btnEdit = e.target.closest(".btn-edit-venta");
    if (btnEdit) {
      const id = btnEdit.dataset.id;
      const res = await apiFetch(`/ventas/${id}`, { silencioso: true });
      if (res.ok) {
        const v = res.data;
        document.getElementById("ventaId").value = v.id;
        document.getElementById("ventaBoleta").value = v.numero_boleta;
        document.getElementById("ventaProductoId").value = v.producto_id;
        document.getElementById("ventaUsuarioId").value = v.usuario_id;
        document.getElementById("ventaCantidad").value = v.cantidad;
        document.getElementById("ventaPrecioUnitario").value = v.precio_unitario;
        document.getElementById("ventaTotal").value = v.total;
        document.getElementById("ventaMetodoPago").value = v.metodo_pago;
        document.getElementById("ventaEstado").value = v.estado;
        document.getElementById("tituloFormVenta").textContent = `Editar Venta #${v.id} (PUT)`;
        document.getElementById("btnCancelarEditVenta").classList.remove("d-none");
      }
      return;
    }

    const btnDel = e.target.closest(".btn-del-venta");
    if (btnDel) {
      const id = btnDel.dataset.id;
      const boleta = btnDel.dataset.boleta;
      if (!window.confirm(`¿Eliminar lógicamente la venta "${boleta}" (#${id})?`)) return;

      const res = await apiFetch(`/ventas/${id}`, { method: "DELETE" });
      if (res.ok) {
        await Promise.all([cargarVentas(), cargarResumenVentas()]);
      }
    }
  });

  // ==================== INICIALIZACIÓN ====================
  const cargarTodo = async () => {
    await Promise.all([
      cargarResumenCategorias(),
      cargarResumenProductos(),
      cargarResumenVentas(),
      cargarCategorias(),
      cargarProductos(),
      cargarVentas(),
    ]);
  };

  if (renderizarVistaSesion()) {
    cargarTodo();
  }
})();
