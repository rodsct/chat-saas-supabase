# AI Chat SaaS - Powered by N8N

Este proyecto convierte el template next-forge en un SaaS completo de chat con inteligencia artificial, integrado con n8n para el procesamiento de mensajes.

## 🚀 Funcionalidades Implementadas

### 💬 Sistema de Chat
- **Interfaz de chat moderna** con mensajes en tiempo real
- **Múltiples conversaciones** con historial persistente
- **Estados de mensaje** (usuario, asistente, sistema)
- **Indicadores de escritura** y estados de carga
- **Sidebar con gestión de chats** (crear, renombrar, eliminar)

### 🤖 Integración con N8N
- **Cliente N8N personalizado** para comunicación con workflows
- **Contexto de conversación** enviado a n8n (últimos 5 mensajes)
- **Metadatos de usuario** incluidos en las peticiones
- **Manejo de errores** y timeouts configurables
- **Soporte para múltiples workflows** por chat

### 💳 Sistema de Suscripciones
- **Tres planes de suscripción**:
  - **Free**: 50 mensajes/mes
  - **Pro**: 1,000 mensajes/mes ($19.99)
  - **Enterprise**: 10,000 mensajes/mes ($49.99)
- **Integración completa con Stripe**
- **Webhooks para manejo de eventos** de pago
- **Portal de facturación** para gestión de suscripciones
- **Límites de uso** y cuotas mensuales

### 📊 Sistema de Métricas
- **Dashboard con estadísticas** de uso
- **Seguimiento de cuotas** de mensajes
- **Logs de uso** para analytics
- **Indicadores visuales** de progreso

## 🏗️ Arquitectura

### Base de Datos (Prisma)
```
User - Información del usuario y suscripción
├── Chat - Conversaciones del usuario
│   └── Message - Mensajes individuales
├── SubscriptionPlan - Configuración de planes
└── UsageLog - Registro de actividad
```

### Paquetes Creados
- `@repo/n8n` - Cliente y configuración para N8N
- Modificaciones en `@repo/payments` para suscripciones
- Nuevos endpoints API para chat y billing

## 🔧 Configuración

### Variables de Entorno Requeridas

```env
# N8N Configuration
N8N_API_URL=https://your-n8n-instance.com/api/v1
N8N_API_KEY=your-n8n-api-key
N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/chat
N8N_DEFAULT_WORKFLOW_ID=workflow-id-for-default-chat

# Stripe Configuration
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRO_PRICE_ID=price_...
STRIPE_ENTERPRISE_PRICE_ID=price_...

# Database
DATABASE_URL=postgresql://user:password@host:port/database
```

### N8N Workflow Setup
El webhook de n8n debe esperar este formato de datos:
```json
{
  "message": "User message content",
  "chatId": "chat-uuid",
  "userId": "user-uuid",
  "workflowId": "specific-workflow-id",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "context": {
    "previousMessages": [
      {
        "role": "user|assistant|system",
        "content": "message content",
        "timestamp": "2024-01-01T00:00:00.000Z"
      }
    ],
    "userProfile": {
      "id": "user-uuid",
      "name": "User Name",
      "subscriptionPlan": "free|pro|enterprise"
    }
  }
}
```

Y debe responder con:
```json
{
  "response": "AI assistant response",
  "executionId": "n8n-execution-id",
  "processingTime": 1500,
  "tokensUsed": 150,
  "metadata": {
    "model": "gpt-4",
    "temperature": 0.7
  }
}
```

## 🚀 Comandos de Desarrollo

```bash
# Instalación inicial
pnpm install

# Configurar base de datos
pnpm migrate

# Inicializar planes de suscripción
curl -X POST http://localhost:3000/api/subscription/plans

# Desarrollo
pnpm dev

# Build
pnpm build

# Tests
pnpm test
```

## 📱 Rutas Principales

- `/` - Dashboard principal con estadísticas
- `/chat` - Interfaz de chat principal
- `/chat?chat=<id>` - Chat específico
- `/pricing` - Planes y precios
- `/api/chat` - CRUD de conversaciones
- `/api/subscription` - Gestión de suscripciones

## 🎯 Siguientes Pasos

1. **Configurar Stripe** con los price IDs correctos
2. **Configurar N8N** con workflows para diferentes tipos de asistentes
3. **Personalizar prompts** y comportamiento del AI
4. **Añadir más planes** o características premium
5. **Implementar analytics** avanzados
6. **Añadir notificaciones** por email/push
7. **Implementar rate limiting** por IP
8. **Añadir exportación** de conversaciones

## 🔐 Seguridad

- ✅ Autenticación obligatoria con Clerk
- ✅ Validación de entrada con Zod
- ✅ Rate limiting por usuario (cuotas de mensajes)
- ✅ Verificación de propiedad de chats
- ✅ Webhooks seguros con verificación de firma
- ✅ Variables de entorno para secretos
- ✅ Timeouts en llamadas a N8N

## 📝 Notas de Implementación

- **Cuotas mensuales**: Se resetean automáticamente el día 1 de cada mes
- **Webhooks de Stripe**: Configurados para manejar todos los eventos de suscripción
- **Escalabilidad**: Arquitectura preparada para múltiples usuarios y alto volumen
- **Monitoreo**: Logs estructurados y analytics integrados
- **UX**: Interfaz responsiva y moderna con estados de carga claros