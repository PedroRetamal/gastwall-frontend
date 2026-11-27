document.addEventListener('DOMContentLoaded', () => {
    const formLogin = document.querySelector('form');
    if (!formLogin) return; //en caso de que el form no exista retornar

    formLogin.addEventListener('submit', async (evento) => {
        evento.preventDefault(); //evitar recarga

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
                body: JSON.stringify({ username: username, password: password})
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
        }
    })
}); 
