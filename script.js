document.addEventListener('DOMContentLoaded', () => {
    const formLogin = document.getElementById('form-login');
    const formRegistro = document.getElementById('form-registro');
    const contenedorLogin = document.getElementById('contenedor-login');
    const contenedorRegistro = document.getElementById('contenedor-registro');
    const linkIrRegistro = document.getElementById('link-ir-registro');
    const linkIrLogin = document.getElementById('link-ir-login');

    if (!formLogin) return; //en caso de que el form no exista retornar
    if (!formRegistro) return;

    //alternar entre login y registro
    if (linkIrRegistro) {
        linkIrRegistro.addEventListener('click',(e) => {
            e.preventDefault();
            contenedorLogin.classList.add('hidden');
            contenedorRegistro.classList.remove('hidden');
        });
    }

    if (linkIrLogin) {
        linkIrLogin.addEventListener('click', (e) => {
            e.preventDefault();
            contenedorRegistro.classList.add('hidden');
            contenedorLogin.classList.remove('hidden');
        });
    }

    //Lógica del formulario login
    if (formLogin) {
        formLogin.addEventListener('submit', async (evento) => {
            evento.preventDefault(); //evitar recarga

            const btnSubmit = formLogin.querySelector('button[type=submit]');
            const textoOriginal = btnSubmit.textContent;

            //bloquear boton y cambiar texto
            btnSubmit.disabled = true;
            btnSubmit.textContent = 'Iniciando sesión...'

            //capturar los datos
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;

            try {
                //hacer la peticion a la API
                const respuesta = await fetch('http://127.0.0.1:8000/usuarios/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ username, password})
                })

                //manejar la respuesta
                if (respuesta.ok) {
                    const datos = await respuesta.json();
                    //guardar token
                    localStorage.setItem('token', datos.access_token);
                    localStorage.setItem('username', username); 
                    //redirigir al dashboard
                    window.location.href = 'dashboard.html'
                } else {
                    //en caso de fallar como un 401, mostrar la alerta
                    alert('Usuario o contraseña incorrectos');
                }
            } catch (error) {
                console.error('Error en la petición: ', error);
                alert('Error de conexión con el servidor');
            } finally {
                //desbloquear boton
                btnSubmit.disabled = false;
                btnSubmit.textContent = textoOriginal;
            }
        })
    }

    //Lógica del formulario registro
    if (formRegistro) {
        formRegistro.addEventListener('submit', async (evento) => {
            evento.preventDefault(); //evitar recarga

            const btnSubmit = formRegistro.querySelector('button[type=submit]');
            const textoOriginal = btnSubmit.textContent;

            //bloquear boton y cambiar texto
            btnSubmit.disabled = true;
            btnSubmit.textContent = 'Creando cuenta...'


            //capturar los datos
            const username = document.getElementById('reg-username').value;
            const password = document.getElementById('reg-password').value;

            try {
                //hacer la peticion a la API
                const respuesta = await fetch('http://127.0.0.1:8000/usuarios/registro', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ username, password })
                })

                //manejar la respuesta
                if (respuesta.ok) {
                    alert('Cuenta creada exitosamente, ahora inicia sesión.');
                    formRegistro.reset(); //limpiar formulario
                    //volver a mostrar el login
                    contenedorRegistro.classList.add('hidden');
                    contenedorLogin.classList.remove('hidden');
                } else {
                    //en caso de fallar como un usuario ya registrado, mostrar la alerta
                    const error = await respuesta.json();
                    alert(`Error: ${JSON.stringify(error.detail)}`);
                }
            } catch (error) {
                console.error('Error al registrar: ', error);
                alert('Error de conexión con el servidor');
            } finally {
                btnSubmit.disabled = false;
                btnSubmit.textContent = textoOriginal;
            }
        })
    }
}); 
