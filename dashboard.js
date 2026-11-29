document.addEventListener('DOMContentLoaded', () => {
    // 1. Verificar si el usuario tiene un token
    const token = localStorage.getItem('token');
    
    if (!token) {
        // Si no hay token, no puede estar aquí
        alert("no hay token");
        window.location.href = 'index.html';
        return;
    }
    const formulario = document.querySelector('#form-transaccion');
    const inputDescripcion = document.querySelector('#descripcion');
    const inputMonto = document.querySelector('#monto');
    const inputCategoria = document.querySelector('#categoria');
    const inputCuenta = document.querySelector('#cuenta');
    document.getElementById('usuario-actual').textContent = localStorage.getItem('username');

    // Elementos de navegación
    const btnNavDashboard = document.getElementById('nav-dashboard');
    const btnNavCuentas = document.getElementById('nav-cuentas');
    const btnNavCategorias = document.getElementById('nav-categorias');
    
    const vistaDashboard = document.getElementById('vista-dashboard');
    const vistaCuentas = document.getElementById('vista-cuentas');
    const vistaCategorias = document.getElementById('vista-categorias');

    //Lógica de Cuentas
    const formCuenta = document.getElementById('form-cuenta');
    const tablaCuentas = document.getElementById('tabla-cuentas');

    //Lógica de Categorías
    const formCategoria = document.getElementById('form-categoria');
    const tablaCategorias = document.getElementById('tabla-categorias');

    function obtenerToken() {
        return localStorage.getItem('token');
    }

    function borrarToken() {
        localStorage.removeItem('token');
    }

    function borrarUsuario() {
        localStorage.removeItem('username');
    }

    function mostrarLogin() {
        window.location.href = 'index.html';
    }

    function cambiarVista(vistaAMostrar, botonActivo) {
        // Ocultar todas las vistas
        vistaDashboard.classList.add('hidden');
        vistaCuentas.classList.add('hidden');
        vistaCategorias.classList.add('hidden');
        
        // Mostrar la seleccionada
        vistaAMostrar.classList.remove('hidden');

        // Actualizar el estilo de los botones
        // 1. Quitar el estilo "activo" a los 3 botones
        btnNavDashboard.classList.remove('bg-slate-50', 'text-gastwall-accent');
        btnNavDashboard.classList.add('text-slate-600');
        
        btnNavCuentas.classList.remove('bg-slate-50', 'text-gastwall-accent');
        btnNavCuentas.classList.add('text-slate-600');
        
        btnNavCategorias.classList.remove('bg-slate-50', 'text-gastwall-accent');
        btnNavCategorias.classList.add('text-slate-600');

        // 2. Poner el estilo "activo" al botón que se clickeó
        botonActivo.classList.remove('text-slate-600');
        botonActivo.classList.add('bg-slate-50', 'text-gastwall-accent');
    }

    //eventos de click en el menu
    if(btnNavDashboard) btnNavDashboard.addEventListener('click', function() { cambiarVista(vistaDashboard, this); });
    if(btnNavCuentas) btnNavCuentas.addEventListener('click', function() { cambiarVista(vistaCuentas, this); });
    if(btnNavCategorias) btnNavCategorias.addEventListener('click', function() { cambiarVista(vistaCategorias, this); });


    //formulario de transacciones
    formulario.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const opcionElegida = inputCategoria.selectedOptions[0];
        const tipo = opcionElegida.dataset.tipo;

        // Validar que no estén en la opción por defecto
        if (!tipo || !inputCuenta.value) {
            alert("Por favor, selecciona una categoría y una cuenta válidas.");
            return;
        }

        const btnGuardar = formulario.querySelector('button[type="submit"]');
        const textoOriginal = btnGuardar.textContent;
        btnGuardar.disabled = true;
        btnGuardar.textContent = 'Guardando...';

        //revisar primero si el usuario puso comas
        const montoLimpio = inputMonto.value.replace(',', '.');
        let monto = Math.abs(parseFloat(montoLimpio) || 0);

        //Asignar signo según el tipo 
        if (tipo.toLowerCase() === 'gasto') {
            monto = -monto;
        }

        const datos = {
            monto: monto,
            descripcion: inputDescripcion.value.trim(),
            categoria_id: Number(inputCategoria.value),
            cuenta_id: Number(inputCuenta.value)
        };
        
        try {
            const respuesta = await fetchConToken('http://127.0.0.1:8000/transacciones', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datos)
            });
            
            const resultado = await respuesta.json();
            
            if (respuesta.ok) {

                alert(`Transacción creada`);
                
                formulario.reset();
                cargarTransacciones();

            } else {
                alert(`Error: ${JSON.stringify(resultado.detail)}`);
            }
        } catch (error) {
            console.error('Error:', error);
            alert('No se pudo conectar con el servidor');
        } finally {
            btnGuardar.disabled = false;
            btnGuardar.textContent = textoOriginal;
        }
    });


    //resto de la lógica (cargar datos y el formulario)

    async function fetchConToken(url, opciones ={}) {
        const token = obtenerToken();
        const headers = {
            ...opciones.headers,
            'Authorization': `Bearer ${token}`
        };

        const respuesta = await fetch(url, {...opciones,headers });

        if (respuesta.status === 401) {
            borrarToken();
            mostrarLogin();
            throw new Error('Sesion expirada');
        }

        return respuesta;
    }

    async function cargarTransacciones() {
        try {
            const respuesta = await fetchConToken('http://127.0.0.1:8000/transacciones');
            const transacciones = await respuesta.json();

            const contenedor = document.querySelector('#tabla-transacciones');
            contenedor.innerHTML = ''; //limpiar en caso de algo
            
            if (transacciones.length === 0){
                contenedor.innerHTML = `
                <tr>
                    <td colspan="2" class="text-center py-8 text-slate-400 text-sm">No hay transacciones aún</td>
                </tr>
                `;
                document.getElementById('saldo-total').textContent = '$0.00';
                document.getElementById('total-ingresos').textContent = '+$0.00';
                document.getElementById('total-gastos').textContent = '-$0.00';
                return;
            }

            transacciones.forEach(transaccion => {
                //primero ver si es ingreso o gasto
                const esPositivo = transaccion.monto >= 0;
                const colorClase = esPositivo ? 'text-gastwall-green' : 'text-gastwall-red';
                const signo = esPositivo ? '+' : '-';

                //Crear la fila <tr>
                const tr = document.createElement('tr');
                tr.className = 'border-b border-slate-100 hover:bg-slate-50 transition';

                //Crear la celda de descripción (segura contra XSS con textContent)
                const tdDescripcion = document.createElement('td');
                tdDescripcion.className = 'py-3 px-6 text-slate-700';
                tdDescripcion.textContent = transaccion.descripcion;

                //crear celda del monto
                const tdMonto = document.createElement('td');
                tdMonto.className = `py-3 px-6 text-right font-medium ${colorClase}`;
                tdMonto.textContent = `${signo}$${Math.abs(transaccion.monto).toFixed(2)}`;


                //Ensamblar las celdas en la fila y agregarla a la tabla
                tr.appendChild(tdDescripcion);
                tr.appendChild(tdMonto);
                contenedor.appendChild(tr);
            });
            //totales
            let totalIngresos = 0;
            let totalGastos = 0;

            transacciones.forEach(transaccion => {
                if (transaccion.monto > 0) {
                    totalIngresos += transaccion.monto;
                }else {
                    totalGastos += Math.abs(transaccion.monto); //usar math.abs para que los gastos se muestren en positivo
                }
            });

            const saldoTotal = totalIngresos-totalGastos;

            //actualizar el DOM
            document.getElementById('saldo-total').textContent = `$${saldoTotal.toFixed(2)}`;
            document.getElementById('total-ingresos').textContent = `+$${totalIngresos.toFixed(2)}`;
            document.getElementById('total-gastos').textContent = `-$${totalGastos.toFixed(2)}`;
            
        } catch (error) {
            console.error('Error al cargar transacciones:', error);
            throw error;
        }
    }



    async function cargarOpcionesFormulario() {
        try {
            const respuestaCategoria = await fetchConToken('http://127.0.0.1:8000/categorias');
            const respuestaCuenta = await fetchConToken('http://127.0.0.1:8000/cuentas');
            const categorias = await respuestaCategoria.json();
            const cuentas = await respuestaCuenta.json();

            const contenedorCategorias = document.querySelector('#categoria');
            const contenedorCuentas = document.querySelector('#cuenta');

            // Limpiar selectores y agregar la opción por defecto
            contenedorCategorias.innerHTML = '<option value="">Selecciona una categoría</option>';
            contenedorCuentas.innerHTML = '<option value="">Selecciona una cuenta</option>';


            // Inyectar categorías de forma segura
            categorias.forEach(categoria => {
                const option = document.createElement('option');
                option.value = categoria.id;
                option.dataset.tipo = categoria.tipo;
                option.textContent = `${categoria.nombre} (${categoria.tipo})`;
                contenedorCategorias.appendChild(option);
            });

            // Inyectar cuentas de forma segura
            cuentas.forEach(cuenta => {
                const option = document.createElement('option');
                option.value = cuenta.id;
                option.textContent = cuenta.nombre;
                contenedorCuentas.appendChild(option);
            });
            contenedorCategorias.value = ""; 
            contenedorCuentas.value = "";
        } catch (error) {
            console.error('Error al cargar opciones:', error);
        }
    }

    async function cargarCuentas() {
        try {
            const respuesta = await fetchConToken('http://127.0.0.1:8000/cuentas');
            const cuentas = await respuesta.json();

            tablaCuentas.innerHTML = '';
            if (cuentas.length === 0) {
                tablaCuentas.innerHTML = `<tr><td colspan="2" class="text-center py-4 text-slate-400">No hay cuentas</td></tr>`;
                return;
            }

            cuentas.forEach(cuenta => {
                const tr = document.createElement('tr');
                tr.className = 'border-b border-slate-100 hover:bg-slate-50';

                //Celda del nombre (segura con textContent)
                const tdNombre = document.createElement('td');
                tdNombre.className = 'py-3 px-6 text-slate-700';
                tdNombre.textContent = cuenta.nombre; // <-- Esto neutraliza cualquier código HTML

                //Celda de acciones
                const tdAcciones = document.createElement('td');
                tdAcciones.className = 'py-3 px-6 text-right';

                //Botón eliminar con addEventListener (no necesita window.borrarCuenta)
                const btnEliminar = document.createElement('button');
                btnEliminar.type = 'button';
                btnEliminar.className = 'text-red-500 hover:underline font-medium';
                btnEliminar.textContent = 'Eliminar';
                btnEliminar.addEventListener('click', () => borrarCuenta(cuenta.id));

                //Ensamblar todo
                tdAcciones.appendChild(btnEliminar);
                tr.appendChild(tdNombre);
                tr.appendChild(tdAcciones);
                tablaCuentas.appendChild(tr);
            });



        } catch (error) {
            console.error('Error al cargar cuentas:', error);
        }
    }

    if (formCuenta) {
        formCuenta.addEventListener('submit', async (evento) => {
            evento.preventDefault();
            const nombre = document.getElementById('nombre-cuenta').value.trim();

            //Capturar el botón y bloquearlo
            const btnGuardar = formCuenta.querySelector('button[type="submit"]');
            const textoOriginal = btnGuardar.textContent;
            btnGuardar.disabled = true;
            btnGuardar.textContent = 'Creando...';

            try {
                const respuesta = await fetchConToken('http://127.0.0.1:8000/cuentas', {
                    method: 'POST',
                    headers: { 'Content-type': 'application/json' },
                    body: JSON.stringify({ nombre: nombre })
                });

                if (respuesta.ok) {
                    formCuenta.reset();
                    cargarCuentas();
                    cargarOpcionesFormulario();
                } else {
                    alert('Error al crear la cuenta');
                }
            } catch (error) {
                console.error('Error:', error);
            } finally {
                //Desbloquear el botón pase lo que pase
                btnGuardar.disabled = false;
                btnGuardar.textContent = textoOriginal;
            }
        })
    }

    async function borrarCuenta(id) { 
        if(!confirm('¿Seguro que quieres eliminar esta cuenta?')) return;
        try {
            const respuesta = await fetchConToken(`http://127.0.0.1:8000/cuentas/${id}`, { method: 'DELETE' });
            if (respuesta.status === 204 || respuesta.ok) {
                cargarCuentas();
                cargarOpcionesFormulario();
            } else {
                const error = await respuesta.json();
                alert(`Error: ${JSON.stringify(error.detail)}`);
            }
        } catch (error) { 
            console.error('Error al borrar la cuenta:', error); 
            alert('Error de conexión con el servidor');
        }
    }

    async function cargarCategorias() {
        if (!tablaCategorias) return;

        try {
            const respuesta = await fetchConToken('http://127.0.0.1:8000/categorias');
            const categorias = await respuesta.json();

            tablaCategorias.innerHTML = '';
            if (categorias.length === 0) {
                tablaCategorias.innerHTML = `<tr><td colspan="3" class="text-center py-8 text-slate-400 text-sm">No hay categorías aún</td></tr>`;
                return;
            }

            categorias.forEach(categoria => {
                const tr = document.createElement('tr');
                tr.className = 'border-b border-slate-100 hover:bg-slate-50';

                // 1. Celda Nombre (segura con textContent)
                const tdNombre = document.createElement('td');
                tdNombre.className = 'py-3 px-6 text-slate-700';
                tdNombre.textContent = categoria.nombre;

                // 2. Celda Tipo (coloreada según si es ingreso o gasto)
                const tdTipo = document.createElement('td');
                const esIngreso = categoria.tipo === 'ingreso';
                tdTipo.className = `py-3 px-6 font-medium capitalize ${esIngreso ? 'text-gastwall-green' : 'text-gastwall-red'}`;
                tdTipo.textContent = categoria.tipo;

                // 3. Celda Acciones (botón eliminar)
                const tdAcciones = document.createElement('td');
                tdAcciones.className = 'py-3 px-6 text-right';

                const btnEliminar = document.createElement('button');
                btnEliminar.type = 'button';
                btnEliminar.className = 'text-red-500 hover:underline font-medium';
                btnEliminar.textContent = 'Eliminar';
                btnEliminar.addEventListener('click', () => borrarCategoria(categoria.id));

                tdAcciones.appendChild(btnEliminar);
                tr.append(tdNombre, tdTipo, tdAcciones);
                tablaCategorias.appendChild(tr);
            });
        } catch (error) {
            console.error('Error al cargar categorías:', error);
        }
    }

    if (formCategoria) {
        formCategoria.addEventListener('submit', async (evento) => {
            evento.preventDefault();
            const nombre = document.getElementById('nombre-categoria').value.trim();
            const tipo = document.getElementById('tipo-categoria').value;
            
            try {
                const respuesta = await fetchConToken('http://127.0.0.1:8000/categorias', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nombre: nombre, tipo: tipo })
                });
                
                if (respuesta.ok) {
                    formCategoria.reset();
                    cargarCategorias();
                    cargarOpcionesFormulario();
                } else {
                    alert('Error al crear la categoría');
                }
            } catch (error) {
                console.error('Error:', error);
            }
        });
    }

    async function borrarCategoria(id) {
        if (!confirm('¿Seguro que quieres eliminar esta categoría?')) return;
        try {
            const respuesta = await fetchConToken(`http://127.0.0.1:8000/categorias/${id}`, { method: 'DELETE' });

            if (respuesta.status === 204 || respuesta.ok) {
                cargarCategorias();
                cargarOpcionesFormulario();
            } else {
                const error = await respuesta.json();
                alert(`Error: ${JSON.stringify(error.detail)}`);
            }
        } catch (error) {
            console.error('Error al borrar categoría:', error);
            alert('Error de conexión con el servidor');
        }
    }

    //cargar la pagina
    cargarTransacciones();
    cargarOpcionesFormulario();
    cargarCuentas();
    cargarCategorias();

    // Lógica del botón de cerrar sesión
    const botonLogout = document.getElementById('boton-logout');
    if (botonLogout) {
        botonLogout.addEventListener('click', () => {
            borrarToken();
            borrarUsuario();
            mostrarLogin();
        });
    }
});