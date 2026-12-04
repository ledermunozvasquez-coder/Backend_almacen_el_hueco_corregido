const test = require('node:test');
const assert = require('node:assert/strict');
const { crearServicioCategorias } = require('../src/services/categorias.service');

function filaCategoria(overrides = {}) {
  return {
    id_categoria: 2,
    nombre: 'Jeans',
    descripcion: 'Pantalones',
    fecha_creacion: '2026-09-01',
    fecha_actualizacion: null,
    estado: 1,
    cantidad_productos: 0,
    productos: [],
    ...overrides,
  };
}

test('crea categorías raíz y no inventa la categoría padre faltante', async () => {
  let recibidos;
  const servicio = crearServicioCategorias({
    async existeNombre() {
      return false;
    },
    async crear(datos) {
      recibidos = datos;
      return filaCategoria();
    },
  });

  const creada = await servicio.crear({ nombre: 'Jeans', descripcion: 'Pantalones' });
  assert.equal(creada.estado, 'activa');
  assert.equal(recibidos.nombre, 'Jeans');
  await assert.rejects(
    servicio.crear({
      nombre: 'Dama',
      descripcion: 'Ropa de dama',
      id_categoria_padre: 1,
    }),
    (error) => error.statusCode === 501
      && error.details.pendientes[0].includes('id_categoria_padre')
  );
});

test('rechaza nombres duplicados y devuelve lista con estado normalizado', async () => {
  const servicioDuplicados = crearServicioCategorias({
    async existeNombre() {
      return true;
    },
  });
  await assert.rejects(
    servicioDuplicados.crear({ nombre: 'Jeans', descripcion: 'Pantalones' }),
    (error) => error.statusCode === 409 && error.code === 'CATEGORIA_DUPLICADA'
  );

  const servicioLista = crearServicioCategorias({
    async listar(filtros) {
      assert.deepEqual(filtros, {
        page: 2,
        limit: 5,
        estado: 0,
        q: 'jean',
      });
      return {
        data: [filaCategoria({ estado: 0 })],
        meta: { page: 2, limit: 5, total: 1 },
      };
    },
  });
  const resultado = await servicioLista.listar({
    page: '2',
    limit: '5',
    estado: 'inactiva',
    q: ' jean ',
  });
  assert.equal(resultado.data[0].estado, 'inactiva');
  assert.deepEqual(resultado.meta.campos_no_disponibles, ['id_categoria_padre']);
});

test('no elimina categorías con productos y permite eliminar las vacías', async () => {
  let eliminado = false;
  const servicio = crearServicioCategorias({
    async obtenerPorId() {
      return filaCategoria();
    },
    async contarProductos() {
      return 2;
    },
    async eliminar() {
      eliminado = true;
      return true;
    },
  });

  await assert.rejects(
    servicio.eliminar(2),
    (error) => error.statusCode === 409 && error.code === 'CATEGORIA_CON_PRODUCTOS'
  );
  assert.equal(eliminado, false);

  const servicioVacio = crearServicioCategorias({
    async obtenerPorId() {
      return filaCategoria();
    },
    async contarProductos() {
      return 0;
    },
    async eliminar() {
      return true;
    },
  });
  await servicioVacio.eliminar(2);
});

test('bloquea edición e historial porque no existe la tabla de versiones', async () => {
  const servicio = crearServicioCategorias({});
  for (const operacion of [
    () => servicio.actualizar(2, { nombre: 'Jeans' }),
    () => servicio.obtenerHistorial(2),
    () => servicio.restaurarHistorial(2, 1),
  ]) {
    await assert.rejects(
      operacion(),
      (error) => error.statusCode === 501
        && error.code === 'ESQUEMA_CATEGORIAS_PENDIENTE'
    );
  }
});
