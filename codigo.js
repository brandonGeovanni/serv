
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    doc,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    getAuth,
    signInAnonymously
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// CONFIGURACIÓN DE FIREBASE

const firebaseConfig = {
    apiKey: "AIzaSyCF9J-W4XbZUyPUMGw_nidDKSVGZOUmQP4",
    authDomain: "generadorqr-3f796.firebaseapp.com",
    projectId: "generadorqr-3f796",
    storageBucket: "generadorqr-3f796.firebasestorage.app",
    messagingSenderId: "37770222805",
    appId: "1:37770222805:web:0aa75da1eaff7875d2965c"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const COLECCION = "codigosQR";

// ACCESO DE DEMOSTRACIÓN

const USUARIO_DEMO = "mario";
const CONTRASENA_DEMO = "mario1";

let inventarios = [];
let qrGenerado = false;

// ELEMENTOS HTML

const btnGenerar = document.getElementById("btnGenerar");
const btnInformacion = document.getElementById("btnInformacion");

const seccionGenerar = document.getElementById("seccionGenerar");
const seccionInformacion = document.getElementById("seccionInformacion");

const login = document.getElementById("login");
const usuario = document.getElementById("usuario");
const contrasena = document.getElementById("contrasena");
const btnLogin = document.getElementById("btnLogin");
const mensajeLogin = document.getElementById("mensajeLogin");

const formularioInventario = document.getElementById("formularioInventario");
const formInventario = document.getElementById("formInventario");
const btnCerrarSesion = document.getElementById("btnCerrarSesion");

const descripcion = document.getElementById("descripcion");
const numeroInventario = document.getElementById("numeroInventario");
const marca = document.getElementById("marca");
const modelo = document.getElementById("modelo");
const ubicacion = document.getElementById("ubicacion");
const centroCostos = document.getElementById("centroCostos");
const comentarios = document.getElementById("comentarios");

const generar = document.getElementById("generar");
const descargar = document.getElementById("descargar");
const estado = document.getElementById("estado");
const codigoQR = document.getElementById("codigoQR");

const codigoAccesoQR = document.getElementById("codigoAccesoQR");

const buscarInventario = document.getElementById("buscarInventario");
const btnBuscar = document.getElementById("btnBuscar");
const btnMostrarTodos = document.getElementById("btnMostrarTodos");
const estadoBusqueda = document.getElementById("estadoBusqueda");
const listaInformacion = document.getElementById("listaInformacion");

const formularioEditar = document.getElementById("formularioEditar");
const formEditar = document.getElementById("formEditar");
const editarId = document.getElementById("editarId");
const editarDescripcion = document.getElementById("editarDescripcion");
const editarNumero = document.getElementById("editarNumero");
const editarMarca = document.getElementById("editarMarca");
const editarModelo = document.getElementById("editarModelo");
const editarUbicacion = document.getElementById("editarUbicacion");
const editarCentroCostos = document.getElementById("editarCentroCostos");
const editarComentarios = document.getElementById("editarComentarios");
const btnCancelarEdicion = document.getElementById("btnCancelarEdicion");
const estadoEdicion = document.getElementById("estadoEdicion");

// FUNCIONES DE MENSAJES

function mostrarMensaje(elemento, mensaje, tipo = "") {
    elemento.textContent = mensaje;
    elemento.className = "mensaje";

    if (tipo) {
        elemento.classList.add(tipo);
    }
}

// AUTENTICACIÓN ANÓNIMA DE FIREBASE

const autenticacionLista = signInAnonymously(auth)
    .catch(error => {
        console.error("Error de autenticación:", error);
        throw error;
    });

// CAMBIAR ENTRE SECCIONES

btnGenerar.addEventListener("click", () => {
    seccionGenerar.hidden = false;
    seccionInformacion.hidden = true;

    btnGenerar.classList.add("activo");
    btnInformacion.classList.remove("activo");
});

btnInformacion.addEventListener("click", async () => {
    seccionGenerar.hidden = true;
    seccionInformacion.hidden = false;

    btnInformacion.classList.add("activo");
    btnGenerar.classList.remove("activo");

    await cargarInformacion();
});

// INICIAR SESIÓN

btnLogin.addEventListener("click", async () => {

    const nombreUsuario = usuario.value.trim();
    const clave = contrasena.value.trim();

    if (!nombreUsuario || !clave) {
        mostrarMensaje(
            mensajeLogin,
            "Completa el usuario y la contraseña.",
            "error"
        );
        return;
    }

    if (
        nombreUsuario !== USUARIO_DEMO ||
        clave !== CONTRASENA_DEMO
    ) {
        mostrarMensaje(
            mensajeLogin,
            "Usuario o contraseña incorrectos.",
            "error"
        );
        return;
    }

    btnLogin.disabled = true;
    mostrarMensaje(mensajeLogin, "Verificando acceso...");

    try {
        await autenticacionLista;

        login.hidden = true;
        formularioInventario.hidden = false;

        mostrarMensaje(mensajeLogin, "");
        usuario.value = "";
        contrasena.value = "";

    } catch (error) {
        console.error(error);

        mostrarMensaje(
            mensajeLogin,
            "No se pudo conectar con Firebase. Revisa Authentication.",
            "error"
        );

    } finally {
        btnLogin.disabled = false;
    }
});

// CERRAR SESIÓN DE LA INTERFAZ

btnCerrarSesion.addEventListener("click", () => {

    formularioInventario.hidden = true;
    login.hidden = false;

    formInventario.reset();

    codigoQR.replaceChildren();
    descargar.disabled = true;
    qrGenerado = false;

    mostrarMensaje(estado, "");
    mostrarMensaje(mensajeLogin, "Sesión cerrada.");
});

// OBTENER DATOS DEL FORMULARIO

function obtenerDatosFormulario() {

    return {
        descripcion: descripcion.value.trim(),
        numeroInventario: numeroInventario.value.trim(),
        marca: marca.value.trim(),
        modelo: modelo.value.trim(),
        ubicacion: ubicacion.value.trim(),
        centroCostos: centroCostos.value.trim(),
        comentarios: comentarios.value.trim()
    };
}

// GUARDAR EN FIREBASE

async function guardarEnFirebase(datos) {

    await autenticacionLista;

    const referencia = await addDoc(
        collection(db, COLECCION),
        {
            ...datos,
            fechaRegistro: serverTimestamp()
        }
    );

    return referencia.id;
}

// GENERAR CONTENIDO DEL QR

function crearContenidoQR(datos) {

    return [
        "SISTEMA DE INVENTARIO HOSPITALARIO",
        "",
        `Descripción: ${datos.descripcion}`,
        `Número de inventario: ${datos.numeroInventario}`,
        `Marca: ${datos.marca || "No especificada"}`,
        `Modelo: ${datos.modelo || "No especificado"}`,
        `Ubicación: ${datos.ubicacion || "No especificada"}`,
        `Centro de costos: ${datos.centroCostos || "No especificado"}`,
        `Comentarios: ${datos.comentarios || "Sin comentarios"}`
    ].join("\n");
}

// GENERAR Y GUARDAR CÓDIGO QR

formInventario.addEventListener("submit", async (evento) => {

    evento.preventDefault();

    const datos = obtenerDatosFormulario();

    if (!datos.descripcion || !datos.numeroInventario) {
        mostrarMensaje(
            estado,
            "La descripción y el número de inventario son obligatorios.",
            "error"
        );
        return;
    }

    generar.disabled = true;
    descargar.disabled = true;

    codigoQR.replaceChildren();
    qrGenerado = false;

    mostrarMensaje(estado, "Guardando información en Firebase...");

    try {

        await autenticacionLista;

        const consulta = await getDocs(collection(db, COLECCION));

        const numeroDuplicado = consulta.docs.some(documento => {
            const equipo = documento.data();

            return (
                (equipo.numeroInventario || "").trim().toLowerCase() ===
                datos.numeroInventario.toLowerCase()
            );
        });

        if (numeroDuplicado) {
            mostrarMensaje(
                estado,
                "Ya existe un equipo con ese número de inventario.",
                "error"
            );
            return;
        }

        await guardarEnFirebase(datos);

        if (typeof QRCode === "undefined") {
            throw new Error(
                "No se cargó la biblioteca QRCode. Recarga la página."
            );
        }

        const contenido = crearContenidoQR(datos);

        new QRCode(codigoQR, {
            text: contenido,
            width: 240,
            height: 240,
            correctLevel: QRCode.CorrectLevel.H
        });

        qrGenerado = true;
        descargar.disabled = false;

        mostrarMensaje(
            estado,
            "¡Equipo registrado y código QR generado correctamente!",
            "exito"
        );

        formInventario.reset();

    } catch (error) {

        console.error("Error al guardar o generar QR:", error);

        mostrarMensaje(
            estado,
            "No se pudo guardar o generar el QR. Revisa la consola y Firebase.",
            "error"
        );

    } finally {
        generar.disabled = false;
    }
});

// DESCARGAR CÓDIGO QR

descargar.addEventListener("click", () => {

    if (!qrGenerado) {
        mostrarMensaje(
            estado,
            "Primero debes generar un código QR.",
            "error"
        );
        return;
    }

    const canvas = codigoQR.querySelector("canvas");
    const imagen = codigoQR.querySelector("img");

    let enlaceImagen = "";

    if (canvas) {
        enlaceImagen = canvas.toDataURL("image/png");
    } else if (imagen && imagen.src) {
        enlaceImagen = imagen.src;
    }

    if (!enlaceImagen) {
        mostrarMensaje(
            estado,
            "No se encontró la imagen del código QR.",
            "error"
        );
        return;
    }

    const enlace = document.createElement("a");

    enlace.href = enlaceImagen;
    enlace.download = `QR-${numeroInventario.value.trim() || "inventario"}.png`;

    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
});

// CARGAR INFORMACIÓN DE FIREBASE

async function cargarInformacion() {

    listaInformacion.replaceChildren();

    const cargando = document.createElement("p");
    cargando.className = "vacio";
    cargando.textContent = "Cargando inventario...";
    listaInformacion.appendChild(cargando);

    try {

        await autenticacionLista;

        const consulta = await getDocs(collection(db, COLECCION));

        inventarios = consulta.docs.map(documento => ({
            id: documento.id,
            ...documento.data()
        }));

        mostrarInventarios(inventarios);

        mostrarMensaje(
            estadoBusqueda,
            `${inventarios.length} equipo(s) encontrado(s).`,
            "exito"
        );

    } catch (error) {

        console.error("Error al cargar inventario:", error);

        listaInformacion.replaceChildren();

        const errorTexto = document.createElement("p");
        errorTexto.className = "vacio";
        errorTexto.textContent =
            "No se pudo cargar la información. Revisa la conexión y las reglas de Firestore.";

        listaInformacion.appendChild(errorTexto);

        mostrarMensaje(
            estadoBusqueda,
            "Error al consultar Firebase.",
            "error"
        );
    }
}

// CREAR TARJETA DE EQUIPO

function crearElemento(texto, etiqueta = "p") {
    const elemento = document.createElement(etiqueta);
    elemento.textContent = texto;
    return elemento;
}

function agregarDatoTarjeta(tarjeta, etiqueta, valor) {

    const parrafo = document.createElement("p");
    const fuerte = document.createElement("strong");

    fuerte.textContent = etiqueta + ": ";

    parrafo.appendChild(fuerte);
    parrafo.appendChild(
        document.createTextNode(valor || "No especificado")
    );

    tarjeta.appendChild(parrafo);
}

// MOSTRAR EQUIPOS

function mostrarInventarios(lista) {

    listaInformacion.replaceChildren();

    if (lista.length === 0) {
        const vacio = crearElemento(
            "No hay equipos registrados.",
            "p"
        );

        vacio.className = "vacio";
        listaInformacion.appendChild(vacio);
        return;
    }

    lista.forEach(equipo => {

        const tarjeta = document.createElement("article");
        tarjeta.className = "equipo-card";

        const titulo = crearElemento(
            equipo.descripcion || "Equipo sin descripción",
            "h3"
        );

        tarjeta.appendChild(titulo);

        agregarDatoTarjeta(
            tarjeta,
            "Número de inventario",
            equipo.numeroInventario
        );

        agregarDatoTarjeta(tarjeta, "Marca", equipo.marca);
        agregarDatoTarjeta(tarjeta, "Modelo", equipo.modelo);
        agregarDatoTarjeta(tarjeta, "Ubicación", equipo.ubicacion);
        agregarDatoTarjeta(
            tarjeta,
            "Centro de costos",
            equipo.centroCostos
        );

        agregarDatoTarjeta(
            tarjeta,
            "Comentarios",
            equipo.comentarios
        );

        const botonEditar = document.createElement("button");

        botonEditar.type = "button";
        botonEditar.className = "btn-editar";
        botonEditar.textContent = "Editar equipo";

        botonEditar.addEventListener("click", () => {
            abrirEdicion(equipo);
        });

        tarjeta.appendChild(botonEditar);
        listaInformacion.appendChild(tarjeta);
    });
}

// BUSCAR POR NÚMERO DE INVENTARIO

function buscarEquipo() {

    const numeroBuscado = buscarInventario.value
        .trim()
        .toLowerCase();

    if (!numeroBuscado) {

        mostrarInventarios(inventarios);

        mostrarMensaje(
            estadoBusqueda,
            "Escribe un número de inventario para buscar.",
            "error"
        );

        return;
    }

    const resultados = inventarios.filter(equipo => {

        const numeroEquipo = (
            equipo.numeroInventario || ""
        ).trim().toLowerCase();

        return numeroEquipo === numeroBuscado;
    });

    mostrarInventarios(resultados);

    if (resultados.length > 0) {

        mostrarMensaje(
            estadoBusqueda,
            `Se encontró el equipo ${resultados[0].numeroInventario}.`,
            "exito"
        );

    } else {

        mostrarMensaje(
            estadoBusqueda,
            "No se encontró ningún equipo con ese número.",
            "error"
        );
    }
}

btnBuscar.addEventListener("click", buscarEquipo);

buscarInventario.addEventListener("keydown", evento => {
    if (evento.key === "Enter") {
        evento.preventDefault();
        buscarEquipo();
    }
});

// MOSTRAR TODOS LOS EQUIPOS

btnMostrarTodos.addEventListener("click", () => {

    buscarInventario.value = "";

    mostrarInventarios(inventarios);

    mostrarMensaje(
        estadoBusqueda,
        `${inventarios.length} equipo(s) registrado(s).`,
        "exito"
    );
});

// ABRIR FORMULARIO DE EDICIÓN

function abrirEdicion(equipo) {

    formularioEditar.hidden = false;

    editarId.value = equipo.id;
    editarDescripcion.value = equipo.descripcion || "";
    editarNumero.value = equipo.numeroInventario || "";
    editarMarca.value = equipo.marca || "";
    editarModelo.value = equipo.modelo || "";
    editarUbicacion.value = equipo.ubicacion || "";
    editarCentroCostos.value = equipo.centroCostos || "";
    editarComentarios.value = equipo.comentarios || "";

    mostrarMensaje(estadoEdicion, "");

    formularioEditar.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// GUARDAR CAMBIOS DEL EQUIPO

formEditar.addEventListener("submit", async evento => {

    evento.preventDefault();

    const id = editarId.value;

    if (!id) {
        mostrarMensaje(
            estadoEdicion,
            "No se identificó el equipo que deseas editar.",
            "error"
        );
        return;
    }

    const datosActualizados = {
        descripcion: editarDescripcion.value.trim(),
        numeroInventario: editarNumero.value.trim(),
        marca: editarMarca.value.trim(),
        modelo: editarModelo.value.trim(),
        ubicacion: editarUbicacion.value.trim(),
        centroCostos: editarCentroCostos.value.trim(),
        comentarios: editarComentarios.value.trim(),
        fechaActualizacion: serverTimestamp()
    };

    if (
        !datosActualizados.descripcion ||
        !datosActualizados.numeroInventario
    ) {
        mostrarMensaje(
            estadoEdicion,
            "La descripción y el número de inventario son obligatorios.",
            "error"
        );
        return;
    }

    const numeroDuplicado = inventarios.some(equipo => {

        return (
            equipo.id !== id &&
            (equipo.numeroInventario || "").trim().toLowerCase() ===
            datosActualizados.numeroInventario.toLowerCase()
        );
    });

    if (numeroDuplicado) {
        mostrarMensaje(
            estadoEdicion,
            "Ese número de inventario ya pertenece a otro equipo.",
            "error"
        );
        return;
    }

    const botonGuardar = document.getElementById("btnGuardarEdicion");
    botonGuardar.disabled = true;

    mostrarMensaje(estadoEdicion, "Guardando cambios...");

    try {

        await autenticacionLista;

        const referencia = doc(db, COLECCION, id);

        await updateDoc(referencia, datosActualizados);

        mostrarMensaje(
            estadoEdicion,
            "¡Equipo actualizado correctamente!",
            "exito"
        );

        const busquedaAnterior = buscarInventario.value.trim();

        formularioEditar.hidden = true;

        await cargarInformacion();

        if (busquedaAnterior) {
            buscarEquipo();
        }

    } catch (error) {

        console.error("Error al editar:", error);

        mostrarMensaje(
            estadoEdicion,
            "No se pudieron guardar los cambios. Revisa Firestore.",
            "error"
        );

    } finally {
        botonGuardar.disabled = false;
    }
});

// CANCELAR EDICIÓN

btnCancelarEdicion.addEventListener("click", () => {

    formEditar.reset();
    formularioEditar.hidden = true;

    mostrarMensaje(estadoEdicion, "");
});

// INICIO DEL SISTEMA

window.addEventListener("load", async () => {

    if (typeof QRCode !== "undefined") {

        new QRCode(codigoAccesoQR, {
            text: "https://brandongeovanni.github.io/nuevo/",
            width: 90,
            height: 90,
            correctLevel: QRCode.CorrectLevel.H
        });

    } else {
        console.error("No se pudo cargar la biblioteca QRCode.");
    }

    formularioEditar.hidden = true;

    await cargarInformacion();
});
