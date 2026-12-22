# Ind Store Ibarra: prototipo de tienda web

Tienda en React con diseñador de prendas, abono, seguimiento del pedido, Club de puntos y panel para el equipo.
Es una demostración: los pagos son simulados y los datos se guardan en el navegador de quien la prueba.

## Probarlo en tu computadora

Necesitas Node 20.19 o superior.

```bash
npm install
npm run dev      # abre la dirección que aparece en la terminal
npm test         # pruebas de precios, abonos, puntos y etapas
npm run build    # genera la carpeta dist
```

## Publicarlo en Vercel

1. Sube esta carpeta a un repositorio de GitHub.
2. En Vercel elige **Add New > Project** e importa el repositorio.
3. Vercel detecta Vite. No cambies nada y pulsa **Deploy**.

Sin repositorio también funciona: ejecuta `npx vercel` dentro de la carpeta.
No hace falta configurar redirecciones ni variables de entorno.

## Dónde cambiar cada cosa

| Qué | Archivo |
| --- | --- |
| WhatsApp, dirección, campaña, abono, días de producción, envío, reglas del Club y guía de tallas | `src/config.js` |
| Productos, precios iniciales, colores, tallas y existencias | `src/data/productos.js` |
| Diseños de la galería | `src/data/artes.js` |
| Área de estampado en cm y tamaño máximo de bordado | `src/lib/diseno.js` |
| Colores y tipografía de la tienda | `src/estilos/base.css` |

Los valores marcados con `EJEMPLO`, y los productos sin `precioConfirmado`, deben confirmarse con el negocio.
Si cambias precios o existencias en el código y ya habías probado la tienda, pulsa **Reiniciar demostración** en el panel para verlos.

## Cómo está organizado

- `src/lib/calculo.js`: reglas de dinero, puntos y etapas, sin dependencias (probadas en `pruebas/`).
- `src/lib/tienda.js`: estado compartido y acciones. En la versión final, estas funciones pasan a la base de datos.
- `src/lib/imagenes.js`: carga de imágenes y quitar fondo. En la versión final, las imágenes van a almacenamiento en la nube.
- `src/lib/render.js`: arte listo para imprimir y ficha de producción.
- `src/componentes/Prenda.jsx`: prendas dibujadas en SVG.
- `src/vistas/`: tienda, diseñador, seguimiento, club y panel.

## Antes de pasar a producción

- Servidor con base de datos, inicio de sesión real y acceso protegido al panel (`#/panel` hoy está abierto).
- Pasarela de pagos real y datos bancarios del negocio.
- Fotos reales de las prendas.
- Quitar la etiqueta `noindex` de `index.html` y el aviso de prototipo del pie de página.
