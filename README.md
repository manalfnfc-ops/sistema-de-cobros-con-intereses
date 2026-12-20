# Cobros de préstamos

Página para el celular que controla los préstamos, calcula intereses y prepara recordatorios por WhatsApp.
No usa base de datos ni variables: los datos se guardan en el celular donde se usa.

## Cómo funciona
- Interés: 10% mensual siempre sobre el valor original. La cuota vence cada mes el mismo día del desembolso.
- Cada pago se reparte solo: primero el interés pendiente (o la cuota del próximo mes si va al día) y lo demás al capital. Se puede ajustar a mano.
- Préstamos sin interés solo muestran saldo y un recordatorio mensual.
- El botón de WhatsApp solo se activa L-V 7am-7pm y sábados 8am-3pm (Ley 2300 de 2023).
- Botón + > Mis datos: descargar Excel, descargar copia de seguridad (.json) y cargar copia.

## Importante
- Los datos viven solo en el navegador de ese celular. Si se borran los datos del navegador o cambias de celular, se pierden.
  Descarga la copia de seguridad cada semana (la página te lo recuerda) y guárdala en Drive o WhatsApp.
- Nunca subas copias de seguridad ni el Excel a este repositorio: tienen nombres y teléfonos de clientes.

## Desplegar en Vercel
1. Add New > Project > importa este repositorio. Framework Preset: Other. Sin variables.
2. Deploy.
3. Abre la dirección en el celular, toca "Cargar copia de seguridad" y elige el archivo con tus clientes.
4. Menú del navegador > Agregar a la pantalla de inicio.

## Pruebas
npm test
