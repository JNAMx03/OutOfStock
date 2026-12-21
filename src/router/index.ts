// ============================================
// IMPORTS
// ============================================
import { useAuthStore } from '@/stores/auth';
import { isFeatureEnabled, type FeatureName } from '@/config/features';
import { createRouter, createWebHistory } from '@ionic/vue-router';
import { RouteRecordRaw } from 'vue-router';

// ============================================
// DEFINICIÓN DE RUTAS
// ============================================
const routes: Array<RouteRecordRaw> = [

  // ==========================================
  // RUTA RAÍZ (/)
  // ==========================================
  {
    path: '/',
    redirect: '/login', //redirige directamente al login
  },

  // ==========================================
  // RUTAS DE AUTENTICACIÓN (Públicas)
  // ==========================================
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/auth/LoginPage.vue'),
    meta: { requiresAuth: false}, //no requiere estar logueado
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/auth/RegisterPage.vue'),
    meta: { requiresAuth: false},
  },
  {
    path: '/confirm-email',
    name: 'ConfirmEmail',
    component: () => import('@/views/auth/ConfirmEmailPage.vue'),
    meta: { requiresAuth: false},
  },
  {
    path: '/forgot-password',
    name: 'ForgotPassword',
    component: () => import('@/views/auth/ForgotPasswordPage.vue'),
    meta: { requiresAuth: false},
  },

  // ==========================================
  // RUTAS PROTEGIDAS (Requieren autenticación)
  // ==========================================
  {
    path: '/tabs',
    component: () => import('@/components/layout/TabsLayout.vue'),
    meta: {requiresAuth: true},
    children:[
      {
        path: '',
        redirect: '/tabs/dashboard'
      },
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/tabs/DashboardTabPage.vue'),
        meta:{
          requiresAuth: true,
          roles: ['owner', 'admin', 'seller'],
        },
      },
      {
        path: 'inventory',
        name: 'Inventory',
        component: () => import('@/views/tabs/InventoryTabPage.vue'),
        meta: { 
          requiresAuth: true,
          roles: ['owner', 'admin', 'seller'],
        },
      },
      {
        path: 'sales',
        name: 'Sales',
        component: () => import('@/views/tabs/SalesTabPage.vue'),
        meta: { 
          requiresAuth: true,
          roles: ['owner', 'admin', 'seller'],
        },
      },
      {
        path: 'financials',
        name: 'Financials',
        component: () => import('@/views/tabs/FinancialsTabPage.vue'),
        meta: { 
          requiresAuth: true,
          roles: ['owner', 'admin'], // Solo Owner y Admin
        },
      },
      {
        path: 'more',
        name: 'More',
        component: () => import('@/views/tabs/MoreTabPage.vue'),
        meta: { 
          requiresAuth: true,
          roles: ['owner', 'admin', 'seller'],
        },
      },
      {
        path: '/staff',
        component: () => import('@/views/staff/StaffPage.vue'),
        meta: { requiresAuth: true, feature: 'staffInvites' },
      },
    ],
  },

  // Ruta antigua de dashboard - redirige a tabs
  {
    path: '/dashboard',
    redirect: '/tabs/dashboard',
  },

  // ==========================================
  // RUTAS DE GESTIÓN (Requieren roles específicos)
  // ==========================================
  {
    path: '/stores-management',
    name: 'StoresManagement',
    component: () => import('@/views/management/StoresManagementPage.vue'),
    meta: {
      requiresAuth: true,
      roles: ['owner'], // Solo el dueño puede gestionar tiendas
      feature: 'multiStore', // Oculta mientras la función multi-tienda esté apagada
    },
  },
  {
    path: '/portfolio',
    component: () => import('@/views/portfolio/PortfolioPage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/portfolio/client/:id',
    component: () => import('@/views/portfolio/ClientDetailPage.vue'),
    meta: { requiresAuth: true },
  },

  // ==========================================
  // RUTA DE PERFIL
  // ==========================================
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/profile/ProfilePage.vue'),
    meta: {
      requiresAuth: true,
      roles: ['owner', 'admin', 'seller'],
    },
  },

  // ==========================================
  // RUTA 404 (Página no encontrada)
  // ==========================================
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFoundPage.vue'),
  }
];

// ============================================
// CREAR EL ROUTER
// ============================================
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

// ============================================
// NAVIGATION GUARDS (Guardias de navegación)
// ============================================

/**
 * Guard: Verificar autenticación antes de cada ruta
 * 
 * Este guard se ejecuta ANTES de navegar a cualquier página.
 * Sirve para:
 * 1. Verificar si el usuario está logueado
 * 2. Redirigir a login si intenta acceder a páginas protegidas
 * 3. Verificar permisos según roles
 */
router.beforeEach(async (to, from, next)=>{
  // Obtener el store de autenticación
  const authStore = useAuthStore();

  // ==========================================
  // 1. VERIFICAR SESIÓN (solo la primera vez)
  // ==========================================
  // Si aún no hemos verificado la sesión, hacerlo ahora
  if(authStore.user === null &&  !authStore.isLoading){
    await authStore.checkSession();
  }

  // ==========================================
  // 2. VERIFICAR SI LA RUTA REQUIERE AUTH
  // ==========================================
  const requiresAuth = to.meta.requiresAuth as boolean;
  const isAuthenticated = authStore.isAuthenticated;

  // Si la ruta requiere autenticación y el usuario NO está logueado
  if(requiresAuth && !isAuthenticated){
    // Redirigir a login
    next({
      name: 'Login',
      query: { redirect: to.fullPath}, //guardar a donde quiera ir
    });
    return;
  }

  // ==========================================
  // 3. VERIFICAR ROLES (si la ruta los requiere)
  // ==========================================
  const requiredRole = to.meta.roles as string[] | undefined;

  if(requiresAuth && requiredRole && authStore.user){
    const userRole = authStore.user.role;

    // Verificar si el usuario tiene el rol requerido 
    if(!requiredRole.includes(userRole)){
      // El usuario no tiene permisos para esta página
      next({name: 'Dashboard'});
      return;
    }
  }

  // ==========================================
  // 3b. VERIFICAR INTERRUPTORES DE FUNCIONES
  // ==========================================
  // Si la ruta pertenece a una función apagada en src/config/features.ts
  // (ej. multi-tienda), se manda al Inicio aunque escriban la URL a mano.
  const feature = to.meta.feature as FeatureName | undefined;
  if (feature && !isFeatureEnabled(feature)) {
    next({ name: 'Dashboard' });
    return;
  }

  // ==========================================
  // 4. EVITAR QUE USUARIOS LOGUEADOS VEAN LOGIN
  // ==========================================
  // Si el usuario ya está logueado y intenta ir a login/register
  if(isAuthenticated && !requiresAuth){
    next({name: 'Dashboard'});
    return;
  }

  // ==========================================
  // 5. TODO OK, PERMITIR NAVEGACIÓN
  // ==========================================
  next();
});

// ============================================
// EXPORTAR EL ROUTER
// ============================================
export default router;


// ============================================
// EXPLICACIÓN SIMPLE:
// ============================================
// 
// El router es como un "mapa" de la aplicación.
// Define:
// - Qué URL muestra qué página
// - Qué páginas requieren login
// - Qué roles pueden acceder a cada página
//
// Navigation Guard (beforeEach):
// Es como un "guardia de seguridad" que verifica:
// 1. ¿El usuario está logueado?
// 2. ¿Tiene permisos para ver esta página?
// 3. ¿Debería ser redirigido a otra parte?
//
// Ejemplos:
// - Usuario NO logueado intenta ir a /dashboard
//   → Redirigido a /login
//
// - Usuario YA logueado intenta ir a /login
//   → Redirigido a /dashboard
//
// - Vendedor intenta acceder a página solo de dueños
//   → Redirigido a /dashboard
//
// ============================================