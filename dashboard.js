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
                return;
            }

            transacciones.forEach(transaccion => {
                //primero ver si es ingreso o gasto
                const esPositivo = transaccion.monto >= 0;
                const colorClase = esPositivo ? 'text-gastwall-green' : 'text-gastwall-red';
                const signo = esPositivo ? '+' : ''
                const fila = `
                    <tr class="border-b border-slate-100 hover:bg-slate-50 transition">
                        <td class="py-3 px-6 text-slate-700">${transaccion.descripcion}</td>
                        <td class="py-3 px-6 text-right font-medium ${colorClase}">${signo}$${transaccion.monto.toFixed(2)}</td>
                    </tr>
                `;
                contenedor.innerHTML += fila; 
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
            contenedorCategorias.innerHTML = ''; //limpiar en caso de algo
            const contenedorCuentas = document.querySelector('#cuenta');
            contenedorCuentas.innerHTML = '';
            contenedorCategorias.innerHTML +=`<option value="">Selecciona una categoria</option>`
            contenedorCuentas.innerHTML +=`<option value="">Selecciona una cuenta</option>`
            categorias.forEach(categoria => {
                const fila = `
                    <option value="${categoria.id}" data-tipo="${categoria.tipo}">${categoria.nombre} (${categoria.tipo})</option>
                `;
                contenedorCategorias.innerHTML += fila; 
            });

            cuentas.forEach(cuenta => {
                const fila = `
                    <option value="${cuenta.id}">${cuenta.nombre}</option>
                `;
                contenedorCuentas.innerHTML += fila; 
            });
            contenedorCategorias.value = ""; 
            contenedorCuentas.value = "";
        } catch (error) {
            console.error('Error al cargar opciones:', error);
            throw error;
        }
    }

    //cargar la pagina
    cargarTransacciones();
    cargarOpcionesFormulario()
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