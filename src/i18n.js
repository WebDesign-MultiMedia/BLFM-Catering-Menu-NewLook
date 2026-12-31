// ── Bilingual toggle (EN/ES) ────────────────────────────────────
// Dish names stay in Spanish (their real names); everything else
// (headlines, nav, buttons, descriptions) switches with the toggle.
const translations = {
  es: {
    navHome: "Inicio",
    navContact: "Contacto",
    homeSeason: "Feliz Año Nuevo 2027",
    nyCountTitle: "Cuenta regresiva al Año Nuevo",
    nyDays: "días", nyHours: "horas", nyMinutes: "min", nySeconds: "seg",
    nyCountDone: "¡Feliz Año Nuevo 2027! 🥂",
    homeMenu: "Menú de Catering",
    homeMenuAria: "Ver el menú de catering",
    homeWeekendMenu: "Menú de Sábado y Domingo",
    homeWeekendMenuAria: "Ver el menú de sábado y domingo",
    homeSms: "Recibe Ofertas por Texto (SMS)",
    homeSmsAria: "Regístrate para recibir mensajes de texto",
    weekendSub: "Menú de Sábado y Domingo",
    weekendMenuTitle: "Nuestro Menú",
    weekendSat: "Sábado",
    weekendSun: "Domingo",
    openToday: "Abierto ahora",
    weekendMaps: "Ver en Google Maps",
    svcDelivery: "Entrega a domicilio",
    weekendAreasTitle: "Entregamos en todo NYC",
    weekendAreasText: "Llevamos tu pedido a los cinco condados de la ciudad de Nueva York. También hemos entregado en White Plains, Yonkers y Harrison: pregúntanos por tu zona. La entrega tiene un cargo adicional según tu zona; te confirmamos el costo con tu pedido.",
    svcPickup: "Para llevar",
    svcDineIn: "Comer aquí",
    homeFacebookAria: "Visítanos en Facebook",
    homeInstagramAria: "Síguenos en Instagram",
    homeTiktokAria: "Síguenos en TikTok",
    homeWhatsappAria: "Contáctanos por WhatsApp",
    homeMapsAria: "Ver nuestra ubicación en Google Maps",
    homeCallAria: "Llamar a Buffet Lucia's Fiesta Mexicana",
    navLocation: "Ubicación",
    navCall: "Llamar",
    navQuote: "Cotización",
    heroTitle: "Menú de Banquetes",
    heroSubhead: "Auténtica comida mexicana para fiestas de cumpleaños, bautizos, baby showers, y eventos de oficina. Entregas en Bronx, NY y zonas cercanas. Pedido mínimo: 20 personas.",
    traySizes: "Charola: Media o Entera",
    tapHint: "Toca un platillo con ícono de cámara para ver la foto",
    groupMeats: "Carnes y Mariscos",
    groupSides: "Guarniciones",
    groupExtras: "Antojitos y Especialidades",
    categorySubtitle: "(Charola: Media o Entera)",
    modalClose: "Cerrar foto",
    modalUnavailable: "Imagen no disponible",
    quoteModalTitle: "¿Cómo prefieres pedir tu cotización?",
    quoteText: "Texto",
    quoteWhatsapp: "WhatsApp",
    quoteCall: "Llamar",
    quoteEmail: "Correo",
    footerBrandSub: "Hacemos comida para eventos",
    footerTagline: "Barbacoa · Carnitas · Catering para toda ocasión",
    quoteForm: "Formulario de cotización",
    footerRights: "Todos los derechos reservados",
    navMenu: "Menú",
    quotePageTitle: "Solicita tu Cotización",
    quotePageSubhead: "Cuéntanos sobre tu evento y te responderemos con una cotización personalizada.",
    formName: "Nombre Completo",
    formPhone: "Teléfono",
    formEmailLabel: "Correo Electrónico",
    formDate: "Fecha del Evento",
    formGuests: "Número de Invitados",
    formEventType: "Tipo de Evento",
    eventBirthday: "Cumpleaños",
    eventBaptism: "Bautizo",
    eventBabyShower: "Baby Shower",
    eventOffice: "Evento de Oficina",
    eventOther: "Otro",
    formDishes: "Platillos de Interés (opcional)",
    formDishesHint: "Toca los platillos que te interesan. Puedes seleccionar varios.",
    formDishesNone: "Ningún platillo seleccionado",
    formDishesSelected: "{count} platillo(s) seleccionado(s)",
    dishModalAdd: "Agregar",
    dishModalRemove: "Quitar",
    dishModalCancel: "Cancelar",
    formDetails: "Detalles Adicionales",
    formDetailsPlaceholder: "Cuéntanos más sobre tu evento, platillos que te interesan, etc.",
    formSubmit: "Enviar Solicitud",
    formSubmitting: "Enviando...",
    formSuccessBody: "¡Gracias! Hemos recibido tu solicitud y te contactaremos pronto con tu cotización.",
    formErrorBody: "Hubo un problema al enviar tu solicitud. Por favor intenta de nuevo o llámanos directamente.",
    backToMenu: "Volver al Menú",
    galleryTitle: "Galería de Eventos",
    gallerySubtitle: "Así lucen nuestras charolas en eventos reales",
    galleryMorePhotos: "Ver más fotos y videos en Facebook",
    galleryMoreGoogle: "Ver fotos en Google",
    galleryPrev: "Foto anterior",
    galleryNext: "Foto siguiente",
  },
  en: {
    navHome: "Home",
    navContact: "Contact",
    homeSeason: "Happy New Year 2027",
    nyCountTitle: "Countdown to the New Year",
    nyDays: "days", nyHours: "hours", nyMinutes: "min", nySeconds: "sec",
    nyCountDone: "Happy New Year 2027! 🥂",
    homeMenu: "Catering Menu",
    homeMenuAria: "View the catering menu",
    homeWeekendMenu: "Saturday & Sunday Menu",
    homeWeekendMenuAria: "View the Saturday and Sunday menu",
    homeSms: "Get Specials by Text (SMS)",
    homeSmsAria: "Sign up for text messages",
    weekendSub: "Saturday & Sunday Menu",
    weekendMenuTitle: "Our Menu",
    weekendSat: "Saturday",
    weekendSun: "Sunday",
    openToday: "Open now",
    weekendMaps: "View on Google Maps",
    svcDelivery: "Delivery",
    weekendAreasTitle: "We deliver across NYC",
    weekendAreasText: "We bring your order to all five boroughs of New York City. We have also delivered to White Plains, Yonkers and Harrison: ask us about your area. Delivery has an extra fee depending on your area; we confirm the cost with your order.",
    svcPickup: "Pickup",
    svcDineIn: "Dine-in",
    homeFacebookAria: "Visit us on Facebook",
    homeInstagramAria: "Follow us on Instagram",
    homeTiktokAria: "Follow us on TikTok",
    homeWhatsappAria: "Contact us on WhatsApp",
    homeMapsAria: "See our location on Google Maps",
    homeCallAria: "Call Buffet Lucia's Fiesta Mexicana",
    navLocation: "Location",
    navCall: "Call",
    navQuote: "Quote",
    heroTitle: "Catering Menu",
    heroSubhead: "Authentic Mexican food for birthday parties, baptisms, baby showers, and office events. We deliver to Bronx, NY and nearby areas. Minimum order: 20 guests.",
    traySizes: "Trays: Half or Whole",
    tapHint: "Tap a dish with a camera icon to see a photo",
    groupMeats: "Meats & Seafood",
    groupSides: "Sides",
    groupExtras: "Appetizers & Specialties",
    categorySubtitle: "(Half or Whole Tray)",
    modalClose: "Close photo",
    modalUnavailable: "Image unavailable",
    quoteModalTitle: "How would you like to request your quote?",
    quoteText: "Text",
    quoteWhatsapp: "WhatsApp",
    quoteCall: "Call",
    quoteEmail: "Email",
    footerBrandSub: "Catering for all your events",
    footerTagline: "Barbacoa · Carnitas · Catering for every occasion",
    quoteForm: "Quote form",
    footerRights: "All rights reserved",
    navMenu: "Menu",
    quotePageTitle: "Request Your Quote",
    quotePageSubhead: "Tell us about your event and we'll get back to you with a personalized quote.",
    formName: "Full Name",
    formPhone: "Phone Number",
    formEmailLabel: "Email Address",
    formDate: "Event Date",
    formGuests: "Number of Guests",
    formEventType: "Type of Event",
    eventBirthday: "Birthday",
    eventBaptism: "Baptism",
    eventBabyShower: "Baby Shower",
    eventOffice: "Office Event",
    eventOther: "Other",
    formDishes: "Dishes You're Interested In (optional)",
    formDishesHint: "Tap the dishes you're interested in. You can select more than one.",
    formDishesNone: "No dishes selected",
    formDishesSelected: "{count} dish(es) selected",
    dishModalAdd: "Add",
    dishModalRemove: "Remove",
    dishModalCancel: "Cancel",
    formDetails: "Additional Details",
    formDetailsPlaceholder: "Tell us more about your event, dishes you're interested in, etc.",
    formSubmit: "Send Request",
    formSubmitting: "Sending...",
    formSuccessBody: "Thank you! We've received your request and will contact you soon with your quote.",
    formErrorBody: "There was a problem sending your request. Please try again or call us directly.",
    backToMenu: "Back to Menu",
    galleryTitle: "Event Gallery",
    gallerySubtitle: "See how our trays look at real events",
    galleryMorePhotos: "See more photos & videos on Facebook",
    galleryMoreGoogle: "See photos on Google",
    galleryPrev: "Previous photo",
    galleryNext: "Next photo",
  },
};

// Language choice lives only for this browser tab (sessionStorage):
// a new visit always opens in Spanish, but a reload — or moving to another
// page in the same tab — keeps the language the visitor picked.
const LANG_KEY = "blfm-lang";

function getSessionLang() {
  try { return sessionStorage.getItem(LANG_KEY) === "en" ? "en" : "es"; } catch { return "es"; }
}

function applyLanguage(lang) {
  const dict = translations[lang] || translations.es;

  document.documentElement.lang = lang;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key] !== undefined) el.textContent = dict[key];
  });

  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    const key = el.dataset.i18nAria;
    if (dict[key] !== undefined) el.setAttribute("aria-label", dict[key]);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (dict[key] !== undefined) el.setAttribute("placeholder", dict[key]);
  });

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.dataset.lang === lang ? "true" : "false");
  });

  try { sessionStorage.setItem(LANG_KEY, lang); } catch { /* storage blocked: choice won't survive a reload */ }

}

document.addEventListener("DOMContentLoaded", () => {
  // Clear the old long-term setting so returning visitors start in Spanish.
  try { localStorage.removeItem(LANG_KEY); } catch { /* storage blocked */ }
  applyLanguage(getSessionLang());

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
  });
});
