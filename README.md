# Cobros de préstamos

Página para el celular que controla los préstamos, calcula intereses y prepara recordatorios por WhatsApp.

## Cómo funciona
- Interés: 10% mensual siempre sobre el valor original. La cuota vence cada mes el mismo día del desembolso.
- Cada pago se reparte solo: primero el interés pendiente (o la cuota del próximo mes si va al día) y lo demás al capital. Se puede ajustar a mano.
- Préstamos sin interés (Víctor, Hugo) solo muestran saldo y un recordatorio mensual.
- El botón de WhatsApp solo se activa L-V 7am-7pm y sábados 8am-3pm (Ley 2300 de 2023).
- Los datos viven en Supabase (proyecto centro-de-control-manalf, tablas cobro_clientes, cobro_prestamos, cobro_pagos). Las tablas están cerradas al público: solo esta página, desde el servidor de Vercel, puede leerlas.

## Desplegar
1. Sube esta carpeta a un repositorio **privado** de GitHub.
2. En Vercel: Add New > Project > importa el repositorio. No hay que cambiar nada del build.
3. Antes de darle Deploy, en Environment Variables agrega:
   - SUPABASE_URL = https://korpielkzzdztequfziw.supabase.co
   - SUPABASE_SERVICE_ROLE_KEY = la clave secreta (service_role) de Supabase > Project Settings > API Keys
   - CLAVE_ACCESO = LA-CLAVE-QUE-TE-DI-EN-EL-CHAT
4. Deploy. Abre en el celular: https://TU-PROYECTO.vercel.app/?k=LA-CLAVE-QUE-TE-DI-EN-EL-CHAT
   La página guarda la clave en ese celular; después basta con abrir https://TU-PROYECTO.vercel.app
   Para tenerla como app: menú del navegador > Agregar a la pantalla de inicio.

Sin el enlace con ?k=… la página no muestra ningún dato.

## Pruebas
npm test
