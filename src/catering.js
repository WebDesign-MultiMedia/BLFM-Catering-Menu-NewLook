/* ==========================================================================
   Catering menu: renders the menu, search/filter, photo viewer and the
   "party list" that customers send to us on WhatsApp.

   - Add a dish: add an entry to MENU. `img` is a slug from
     scripts/make_catering_images.py (card: imgs/catering/sm + thumbs, thumb: imgs/catering/thumbs/<img>.webp,
     viewer: imgs/catering/full/<img>.webp). Dishes without `img` show
     "Photo coming soon". Several photos of one dish: `imgs: ['slug-a', 'slug-b']`
     (the card shows the first, the viewer swipes through all of them).
     Optional: `video: 'file.mp4'`, `popular: true`.
   - New season (Navidad, Día de Muertos...): edit SEASON_EMOJI and the
     strings marked "seasonal" below, the colors in src/catering.css (:root)
     and the decorations inside .sky in index.html.
   ========================================================================== */

const WHATSAPP_NUMBER = '13476862462';
const SMS_NUMBER = '+13476862462';
const EMAIL = 'buffetluciasfiestamexicana@gmail.com';
const STORAGE_KEY = 'blfm-party-list';
const VIEW_KEY = 'blfm-menu-view'; // 'grid' (photo cards) or 'list' (names only)
const SEASON_EMOJI = '🥂';

const CATEGORIES = [
    { id: 'chivo', name: 'Chivo', en: 'Goat' },
    { id: 'puerco', name: 'Puerco', en: 'Pork' },
    { id: 'pollo', name: 'Pollo', en: 'Chicken' },
    { id: 'res', name: 'Res', en: 'Beef' },
    { id: 'mariscos', name: 'Mariscos', en: 'Seafood' },
    { id: 'ensaladas', name: 'Ensaladas', en: 'Salads' },
    { id: 'arroz', name: 'Arroz, Frijoles y Tortillas', en: 'Rice, Beans & Tortillas' },
    { id: 'pastas', name: 'Pastas', en: 'Pasta' },
    { id: 'antojitos', name: 'Antojitos y Vegetarianos', en: 'Appetizers & Vegetarian' },
    { id: 'ninos', name: 'Para los Niños', en: "Kids' Favorites" },
    { id: 'casa', name: 'Especialidades de la Casa', en: 'House Specialties' },
];

const MENU = [
    // isNew: shows a "Nuevo" badge on the card (dishes with new photos)
    // One Chivo dish; tray size (media / entera) is picked in the party list
    { name: 'Chivo', cat: 'chivo', imgs: ['chivo-entera-3', 'chivo-media-charola'], popular: true, isNew: true },

    { name: 'Carnitas', cat: 'puerco', img: 'carnitas', popular: true },
    { name: 'Pernil', cat: 'puerco', img: 'pernil', isNew: true },
    { name: 'Costillas Fritas', cat: 'puerco', img: 'costillas-fritas' },
    { name: 'Costillas en Salsa Verde', cat: 'puerco' },
    { name: 'Costillas de Puerco en Salsa Verde', cat: 'puerco', img: 'costillas-puerco-salsa-verde' },
    { name: 'Costillas en BBQ', cat: 'puerco', img: 'costillas-bbq' },
    { name: 'Costillas en Salsa Roja', cat: 'puerco' },
    { name: 'Adobo de Puerco', cat: 'puerco', img: 'adobo-puerco' },
    { name: 'Guisado de Puerco', cat: 'puerco' },

    { name: 'Pollo Enchilado', cat: 'pollo', imgs: ['pollo-enchilado-2', 'pollo-enchilado-3'], isNew: true },
    { name: 'Pollo Rostizado', cat: 'pollo', imgs: ['pollo-rostizado-2', 'pollo-rostizado-3'], isNew: true },
    { name: 'Mixiotes de Pollo', cat: 'pollo' },
    { name: 'Mixiotes de Pollo con Nopales', cat: 'pollo', img: 'mixiotes-pollo-nopales' },
    { name: 'Mole Poblano de Pollo', cat: 'pollo', img: 'mole-poblano-pollo', popular: true },
    { name: 'Adobo de Pollo', cat: 'pollo', img: 'adobo-pollo-2', isNew: true },
    { name: 'Guisado de Pollo', cat: 'pollo' },
    { name: 'Tinga de Pollo', cat: 'pollo' },
    { name: 'Alas en BBQ', cat: 'pollo', img: 'alas-bbq' },
    { name: 'Pechuga Empanizada', cat: 'pollo' },
    { name: 'Piernas de Pollo Empanizadas', cat: 'pollo', img: 'piernas-pollo-empanizadas' },
    { name: 'Pollo a la Francesa', cat: 'pollo', img: 'pollo-francesa' },

    { name: 'Mixiotes de Res', cat: 'res' },
    { name: 'Bistec a la Mexicana', cat: 'res', img: 'bistec-mexicana' },
    { name: 'Bistec Encebollado', cat: 'res' },
    { name: 'Adobo de Res', cat: 'res' },

    { name: 'Camarones a la Diabla', cat: 'mariscos', img: 'camarones-diabla' },
    { name: 'Camarones Fritos', cat: 'mariscos', img: 'camarones-fritos' },

    { name: 'Ensalada de Nopales', cat: 'ensaladas', img: 'ensalada-nopales' },
    { name: 'Ensalada Mixta', cat: 'ensaladas', img: 'ensalada-mixta' },
    { name: 'Ensalada de Frutas', cat: 'ensaladas' },
    { name: 'Ensalada de Papas', cat: 'ensaladas', img: 'ensalada-papas' },

    { name: 'Arroz Mexicano', cat: 'arroz', img: 'arroz-mexicano' },
    { name: 'Arroz Blanco', cat: 'arroz', img: 'arroz-blanco' },
    { name: 'Arroz Blanco con Frijoles', cat: 'arroz' },
    { name: 'Arroz con Gandules', cat: 'arroz', img: 'arroz-gandules-3', isNew: true },
    { name: 'Arroz con Vegetales', cat: 'arroz', img: 'arroz-vegetales' },
    { name: 'Frijoles', cat: 'arroz', img: 'frijoles' },
    { name: 'Tortillas Hechas a Mano', cat: 'arroz', img: 'tortillas' },

    { name: 'Espagueti a la Mexicana', cat: 'pastas', img: 'espagueti-mexicana' },
    { name: 'Espagueti Estilo Marisol', cat: 'pastas' },
    { name: 'Espagueti con Crema y Queso', cat: 'pastas', img: 'espagueti-crema-queso' },
    { name: 'Espagueti Rojo', cat: 'pastas', img: 'espagueti-rojo', isNew: true },
    { name: 'Macaroni and Cheese', cat: 'pastas', img: 'macaroni-cheese' },
    { name: 'Pasta Penne Vodka', cat: 'pastas', img: 'penne-vodka-2', isNew: true },
    { name: 'Lasagna', cat: 'pastas', img: 'lasagna' },

    { name: 'Chiles Rellenos', cat: 'antojitos', img: 'chiles-rellenos' },
    { name: 'Chilaquiles', cat: 'antojitos', img: 'chilaquiles' },
    { name: 'Flautas (Queso, Pollo o Papas)', cat: 'antojitos', img: 'flautas' },

    { name: 'Hot Dogs', cat: 'ninos', img: 'hot-dogs' },
    { name: 'Chicken Tenders', cat: 'ninos', img: 'chicken-tenders' },

    { name: 'Mole Estilo Mi Rancho', cat: 'casa', img: 'mole-mi-rancho' },
    { name: 'Albóndigas al Gusto', cat: 'casa' },
].map((dish, i) => {
    const imgs = dish.imgs || (dish.img ? [dish.img] : []);
    return { ...dish, imgs, img: imgs[0], id: `d${i}` };
});

// Old dish names that were merged into one dish: [new name, tray size]
const RENAMED = {
    'Chivo Entero': ['Chivo', 'entera'],
    'Chivo Media Charola': ['Chivo', 'media'],
};

// Photos from real events (viewer only, not orderable)
const EVENTS = [
    { img: 'evento-mesa', es: 'Mesa de catering', en: 'Catering table' },
    { img: 'evento-mesa-completa', es: 'Mesa completa de catering', en: 'Full catering spread' },
    { img: 'evento-mariscos', es: 'Mariscos y guarniciones', en: 'Seafood and sides' },
    { img: 'evento-pollo-rostizado', es: 'Pollo rostizado en charola', en: 'Roast chicken trays' },
    { img: 'evento-pollo-ejotes', es: 'Pollo en salsa con ejotes', en: 'Chicken in sauce with green beans' },
    { img: 'evento-pastas', es: 'Mesa de pastas y carnes', en: 'Pasta and meats' },
].map((ev, i) => ({ ...ev, id: `e${i}` }));

const TRAY_SIZES = ['media', 'entera'];

const STRINGS = {
    es: {
        skip: 'Saltar al menú',
        navHome: 'Inicio',
        navContact: 'Contacto',
        navLocation: 'Ubicación',
        // seasonal
        eyebrow: 'Día de Reyes · Fiestas · Toda celebración',
        heroTitle: 'Hacemos Comida Para Eventos <span>Menú</span>',
        lede: 'Este Día de Reyes, reúne a tu familia alrededor de una mesa bien mexicana. Elige tus platillos favoritos, agrégalos a tu lista y envíanosla por WhatsApp para tu cotización.',
        emptyText: term => `Ningún platillo coincide con <strong>"${term}"</strong>. ¡Se lo acabaron en la sobremesa!`,
        // end seasonal
        factDelivery: 'Entregas en toda la ciudad de Nueva York',
        areasTitle: 'Entregamos en todo NYC y Westchester',
        areasText: 'Llevamos tu catering mexicano a fiestas, oficinas y eventos en los cinco condados de la ciudad de Nueva York. También hemos entregado en White Plains, Yonkers y Harrison, en Westchester: pregúntanos por tu zona. La entrega tiene un cargo adicional según tu zona; te confirmamos el costo con tu pedido. Recoger en 1980 Unionport Rd, Bronx, también está disponible.',
        factMinimum: 'Pedido mínimo: 20 personas',
        factTrays: 'Charolas: media o entera',
        browse: 'Ver el menú',
        stepsTitle: 'Cómo funciona',
        step1: 'Explora',
        step1Text: 'Toca cualquier foto para verla de cerca.',
        step2: 'Agrega platillos',
        step2Text: 'Arma tu lista de fiesta con el botón +.',
        step3: 'Envíala',
        step3Text: 'Compártenos tu lista por WhatsApp.',
        eventsTitle: 'Eventos reales',
        eventsSubtitle: 'Así lucen nuestras charolas en eventos reales',
        shortsTitle: 'Nuestros videos',
        shortsSubtitle: 'Lo más nuevo de nuestro canal de YouTube',
        moreYoutube: 'Ver más en YouTube',
        playShort: title => `Ver video: ${title}`,
        moreFacebook: 'Más fotos y videos en Facebook',
        moreGoogle: 'Fotos en Google',
        realEvent: 'Evento real · Real event',
        searchLabel: 'Buscar platillos',
        searchPlaceholder: 'Buscar platillos… (ej. pollo, arroz)',
        filterLabel: 'Filtrar por categoría',
        chipsPrev: 'Categorías anteriores',
        chipsNext: 'Más categorías',
        viewLabel: 'Ver el menú como',
        viewGrid: 'Fotos',
        viewList: 'Lista',
        all: 'Todos',
        showing: n => `Mostrando ${n} ${n === 1 ? 'platillo' : 'platillos'}`,
        clearSearch: 'Borrar búsqueda',
        add: 'Agregar',
        added: 'Agregado',
        addAria: name => `Agregar ${name} a la lista de fiesta`,
        removeAria: name => `Quitar ${name} de la lista de fiesta`,
        viewPhoto: name => `Ver foto de ${name}`,
        photoCount: n => `${n} fotos`,
        newPhoto: 'Nuevo',
        photoSoon: 'Foto próximamente',
        favorite: 'Favorito',
        video: 'Video',
        lbAdd: 'Agregar a la lista',
        lbAdded: 'En tu lista',
        prev: 'Anterior',
        next: 'Siguiente',
        close: 'Cerrar',
        partyList: 'Lista de fiesta',
        fabAria: n => `Abrir lista de fiesta, ${n} ${n === 1 ? 'platillo' : 'platillos'}`,
        drawerTitle: 'Tu lista de fiesta',
        pickedCount: n => `${n} ${n === 1 ? 'platillo' : 'platillos'} en tu lista`,
        drawerEmpty: 'Tu lista está vacía. Toca <strong>+ Agregar</strong> en cualquier platillo para armar tu menú de fiesta.',
        traySize: 'Tamaño de charola',
        sizeAny: 'Elige tamaño…',
        customerName: 'Nombre',
        eventType: 'Tipo de evento',
        eventTypeAny: 'Elige el tipo de evento…',
        eventTypeOther: '¿Qué tipo de evento?',
        service: '¿Recoger o entrega?',
        servicePickup: 'Recoger en 1980 Unionport Rd',
        serviceDelivery: 'Entrega a domicilio',
        zone: 'Zona de entrega',
        zoneAny: 'Elige la zona…',
        zones: {
            bronx: 'Bronx', manhattan: 'Manhattan', brooklyn: 'Brooklyn', queens: 'Queens',
            staten: 'Staten Island', whiteplains: 'White Plains', yonkers: 'Yonkers', harrison: 'Harrison',
            otra: 'Otra zona',
        },
        zoneOther: '¿Qué zona o ciudad?',
        zonePlaceholder: 'Ej.: New Rochelle',
        eventAddress: 'Dirección del evento',
        addressPlaceholder: 'Calle y número, apto o nombre del salón',
        deliveryFeeNote: 'La entrega tiene un cargo adicional según la zona; te confirmamos el costo con tu cotización.',
        missingService: 'elegir recoger o entrega',
        missingZone: 'la zona de entrega',
        msgPickup: 'Recoger en 1980 Unionport Rd, Bronx',
        msgDelivery: 'Entrega',
        msgAddress: 'Dirección',
        eventTypes: {
            cumpleanos: 'Cumpleaños', bautizo: 'Bautizo', comunion: 'Primera Comunión',
            quinceanera: 'Quinceañera', boda: 'Boda', babyshower: 'Baby Shower',
            graduacion: 'Graduación', oficina: 'Evento de oficina', navidad: 'Fiesta navideña / Posada',
            otro: 'Otro',
        },
        missingEventType: 'el tipo de evento',
        depositNote: 'Se requiere un depósito del 50%. Aceptamos Zelle, efectivo y tarjeta. La entrega tiene un cargo adicional según la zona.',
        missingIntro: 'Para enviar tu lista, falta:',
        missingSize: n => n === 1 ? 'el tamaño de charola de 1 platillo' : `el tamaño de charola de ${n} platillos`,
        missingGuests: 'el número de invitados',
        missingDate: 'la fecha del evento',
        toastMissing: 'Completa los campos marcados',
        sizes: { media: 'Media charola', entera: 'Charola entera' },
        guests: 'Número de invitados',
        eventDate: 'Fecha del evento',
        notes: 'Notas',
        optional: '(opcional)',
        notesPlaceholder: 'Alergias, hora de entrega, cualquier otra cosa…',
        sendWhatsapp: 'Enviar lista por WhatsApp',
        sendSms: 'Texto (SMS)',
        sendEmail: 'Correo',
        emailSubject: 'Cotización de catering',
        copyList: 'Copiar lista',
        clearAll: 'Borrar todo',
        quoteForm: 'Formulario de cotización',
        quoteShort: 'Cotización',
        tagline: 'Barbacoa · Carnitas · Catering para toda ocasión',
        rights: 'Todos los derechos reservados',
        toastAdded: name => `${SEASON_EMOJI} Agregaste ${name}`,
        toastRemoved: name => `Quitaste ${name}`,
        toastCopied: 'Lista copiada',
        toastCopyFail: 'No se pudo copiar. Usa WhatsApp.',
        toastCleared: 'Lista borrada',
        toastAddFirst: `Agrega un platillo primero ${SEASON_EMOJI}`,
        msgIntro: `¡Hola! Me gustaría una cotización de catering de Buffet Lucia's Fiesta Mexicana ${SEASON_EMOJI}`,
        msgDishes: 'Platillos:',
        msgName: 'Nombre',
        msgEventType: 'Tipo de evento',
        msgGuests: 'Invitados',
        msgDate: 'Fecha del evento',
        msgNotes: 'Notas',
        msgTray: size => size.toLowerCase(),
        locale: 'es-US',
    },
    en: {
        skip: 'Skip to menu',
        navHome: 'Home',
        navContact: 'Contact',
        navLocation: 'Location',
        // seasonal
        eyebrow: 'Three Kings Day · Fiestas · Every celebration',
        heroTitle: 'We Do Catering <span>Menu</span>',
        lede: 'This Three Kings Day, gather your family around a truly Mexican table. Pick your favorite dishes, add them to your party list, and send it to us on WhatsApp for a quote.',
        emptyText: term => `No dishes match <strong>"${term}"</strong>. Looks like they were gone before dessert!`,
        // end seasonal
        factDelivery: 'Delivery across all of New York City',
        areasTitle: 'We deliver across NYC and Westchester',
        areasText: 'We bring Mexican catering to parties, offices and events in all five boroughs of New York City. We have also delivered to White Plains, Yonkers and Harrison in Westchester: ask us about your area. Delivery has an extra fee depending on your area; we confirm the cost with your order. Pickup at 1980 Unionport Rd, Bronx, is available too.',
        factMinimum: 'Minimum order: 20 guests',
        factTrays: 'Trays: half or whole',
        browse: 'Browse the menu',
        stepsTitle: 'How it works',
        step1: 'Browse',
        step1Text: 'Tap any photo to see it up close.',
        step2: 'Add dishes',
        step2Text: 'Build your party list with the + button.',
        step3: 'Send it',
        step3Text: 'Share your list with us on WhatsApp.',
        eventsTitle: 'Real events',
        eventsSubtitle: 'This is how our trays look at real parties',
        shortsTitle: 'Our videos',
        shortsSubtitle: 'The newest from our YouTube channel',
        moreYoutube: 'More on YouTube',
        playShort: title => `Play video: ${title}`,
        moreFacebook: 'More photos & videos on Facebook',
        moreGoogle: 'Photos on Google',
        realEvent: 'Evento real · Real event',
        searchLabel: 'Search dishes',
        searchPlaceholder: 'Search dishes… (e.g. pollo, arroz)',
        filterLabel: 'Filter by category',
        chipsPrev: 'Previous categories',
        chipsNext: 'More categories',
        viewLabel: 'Show the menu as',
        viewGrid: 'Photos',
        viewList: 'List',
        all: 'All',
        showing: n => `Showing ${n} ${n === 1 ? 'dish' : 'dishes'}`,
        clearSearch: 'Clear search',
        add: 'Add',
        added: 'Added',
        addAria: name => `Add ${name} to party list`,
        removeAria: name => `Remove ${name} from party list`,
        viewPhoto: name => `View photo of ${name}`,
        photoCount: n => `${n} photos`,
        newPhoto: 'New',
        photoSoon: 'Photo coming soon',
        favorite: 'Favorite',
        video: 'Video',
        lbAdd: 'Add to party list',
        lbAdded: 'In your list',
        prev: 'Previous',
        next: 'Next',
        close: 'Close',
        partyList: 'Party list',
        fabAria: n => `Open party list, ${n} ${n === 1 ? 'dish' : 'dishes'}`,
        drawerTitle: 'Your party list',
        pickedCount: n => `${n} ${n === 1 ? 'dish' : 'dishes'} on your list`,
        drawerEmpty: 'Your list is empty. Tap <strong>+ Add</strong> on any dish to start building your party menu.',
        traySize: 'Tray size',
        sizeAny: 'Choose size…',
        customerName: 'Name',
        eventType: 'Event type',
        eventTypeAny: 'Choose the event type…',
        eventTypeOther: 'What kind of event?',
        service: 'Pickup or delivery?',
        servicePickup: 'Pickup at 1980 Unionport Rd',
        serviceDelivery: 'Delivery',
        zone: 'Delivery area',
        zoneAny: 'Choose the area…',
        zones: {
            bronx: 'Bronx', manhattan: 'Manhattan', brooklyn: 'Brooklyn', queens: 'Queens',
            staten: 'Staten Island', whiteplains: 'White Plains', yonkers: 'Yonkers', harrison: 'Harrison',
            otra: 'Other area',
        },
        zoneOther: 'Which area or town?',
        zonePlaceholder: 'e.g. New Rochelle',
        eventAddress: 'Event address',
        addressPlaceholder: 'Street and number, apt or venue name',
        deliveryFeeNote: 'Delivery has an extra fee depending on the area; we confirm the cost with your quote.',
        missingService: 'pickup or delivery',
        missingZone: 'the delivery area',
        msgPickup: 'Pickup at 1980 Unionport Rd, Bronx',
        msgDelivery: 'Delivery',
        msgAddress: 'Address',
        eventTypes: {
            cumpleanos: 'Birthday', bautizo: 'Baptism', comunion: 'First Communion',
            quinceanera: 'Quinceañera', boda: 'Wedding', babyshower: 'Baby Shower',
            graduacion: 'Graduation', oficina: 'Office event', navidad: 'Holiday party / Posada',
            otro: 'Other',
        },
        missingEventType: 'the event type',
        depositNote: 'A 50% deposit is required. We accept Zelle, cash and card. Delivery has an extra fee depending on the area.',
        missingIntro: 'To send your list, please add:',
        missingSize: n => n === 1 ? 'the tray size for 1 dish' : `the tray size for ${n} dishes`,
        missingGuests: 'the number of guests',
        missingDate: 'the event date',
        toastMissing: 'Please fill in the marked fields',
        sizes: { media: 'Half tray', entera: 'Whole tray' },
        guests: 'Number of guests',
        eventDate: 'Event date',
        notes: 'Notes',
        optional: '(optional)',
        notesPlaceholder: 'Allergies, delivery time, anything else…',
        sendWhatsapp: 'Send list on WhatsApp',
        sendSms: 'Text (SMS)',
        sendEmail: 'Email',
        emailSubject: 'Catering quote request',
        copyList: 'Copy list',
        clearAll: 'Clear all',
        quoteForm: 'Quote form',
        quoteShort: 'Quote form',
        tagline: 'Barbacoa · Carnitas · Catering for every occasion',
        rights: 'All rights reserved',
        toastAdded: name => `${SEASON_EMOJI} Added ${name}`,
        toastRemoved: name => `Removed ${name}`,
        toastCopied: 'List copied',
        toastCopyFail: 'Could not copy. Please use WhatsApp instead.',
        toastCleared: 'Party list cleared',
        toastAddFirst: `Add a dish first ${SEASON_EMOJI}`,
        msgIntro: `Hola! I'd like a catering quote from Buffet Lucia's Fiesta Mexicana ${SEASON_EMOJI}`,
        msgDishes: 'Dishes:',
        msgName: 'Name',
        msgEventType: 'Event type',
        msgGuests: 'Guests',
        msgDate: 'Event date',
        msgNotes: 'Notes',
        msgTray: size => size.toLowerCase(),
        locale: 'en-US',
    },
};

const byId = new Map([...MENU, ...EVENTS].map(d => [d.id, d]));
const catById = new Map(CATEGORIES.map(c => [c.id, c]));

/* ---------- helpers ---------- */
const $ = sel => document.querySelector(sel);
const normalize = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const escapeHtml = s => s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const thumb = img => `imgs/catering/thumbs/${img}.webp`;
// Cards: phones get the 400px-wide copy, bigger screens / sharp displays the 720px thumb
const cardSrcset = img => `imgs/catering/sm/${img}.webp 400w, ${thumb(img)} 540w`;
const fullPhoto = img => `imgs/catering/full/${img}.webp`;

// Language is kept per browser tab (same key as src/i18n.js), so a new visit
// opens in Spanish while a reload keeps the visitor's choice.
const LANG_KEY = 'blfm-lang';
function sessionLangGet() {
    try { return sessionStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'es'; } catch { return 'es'; }
}
function sessionLangSet(lang) {
    try { sessionStorage.setItem(LANG_KEY, lang); } catch { /* storage blocked */ }
    try { localStorage.removeItem(LANG_KEY); } catch { /* storage blocked */ }
}

function storageGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
}

function storageSet(key, value) {
    try { localStorage.setItem(key, value); } catch { /* storage unavailable: just won't persist */ }
}

// Saved as [{ name, size }] so saved lists survive menu reordering
function loadList() {
    try {
        const saved = (JSON.parse(storageGet(STORAGE_KEY)) || []).map(item => {
            const renamed = item && RENAMED[item.name];
            return renamed ? { name: renamed[0], size: item.size || renamed[1] } : item;
        });
        return new Map(saved
            .filter(item => item && MENU.some(d => d.name === item.name))
            .map(item => [item.name, TRAY_SIZES.includes(item.size) ? item.size : '']));
    } catch {
        return new Map();
    }
}

function saveList() {
    storageSet(STORAGE_KEY, JSON.stringify([...partyList].map(([name, size]) => ({ name, size }))));
}

let toastTimer;
function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------- state ---------- */
const partyList = loadList(); // dish name -> tray size ('' = not chosen)
const state = {
    query: '',
    category: 'all',
    lang: sessionLangGet(), // Spanish on a new visit; keeps EN on reload
    view: storageGet(VIEW_KEY) === 'list' ? 'list' : 'grid',
};
const t = key => STRINGS[state.lang][key];

/* ---------- language ---------- */
function applyStaticText() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('[data-t-html]').forEach(el => { el.innerHTML = t(el.dataset.tHtml); });
    document.querySelectorAll('[data-t-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.tAria)));
    document.querySelectorAll('.lang-btn').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.lang === state.lang));
    $('#search').placeholder = t('searchPlaceholder');
    $('#notes').placeholder = t('notesPlaceholder');
    $('#zone-other').placeholder = t('zonePlaceholder');
    $('#event-address').placeholder = t('addressPlaceholder');
    renderEventTypes();
    renderZones();
    $('#chips').setAttribute('aria-label', t('filterLabel'));
}

function setLanguage(lang) {
    state.lang = lang;
    sessionLangSet(lang);
    applyStaticText();
    renderChips();
    renderEvents();
    renderShorts();
    renderMenu();
    applyFilters();
    refreshListUi();
    if ($('#lightbox').open) showLightboxItem();
}

/* ---------- render menu ---------- */
function addButtonState(dish) {
    const added = partyList.has(dish.name);
    return {
        added,
        className: `add-btn${added ? ' is-added' : ''}`,
        label: added ? t('removeAria')(dish.name) : t('addAria')(dish.name),
        inner: `<svg class="icon" aria-hidden="true"><use href="#i-${added ? 'check' : 'plus'}"/></svg>${added ? t('added') : t('add')}`,
    };
}

function addButtonHtml(dish) {
    const s = addButtonState(dish);
    return `<button class="${s.className}" type="button" data-add="${dish.id}" aria-pressed="${s.added}" aria-label="${escapeHtml(s.label)}">${s.inner}</button>`;
}

// Update in place (not re-render) so keyboard focus stays on the button
function updateAddButton(btn) {
    const s = addButtonState(byId.get(btn.dataset.add));
    if (btn.getAttribute('aria-pressed') === String(s.added) && btn.getAttribute('aria-label') === s.label) return;
    btn.className = s.className;
    btn.setAttribute('aria-pressed', s.added);
    btn.setAttribute('aria-label', s.label);
    btn.innerHTML = s.inner;
}

function dishHtml(dish) {
    const popular = dish.popular ? `<span class="badge badge-popular">${t('favorite')}</span>` : '';
    const media = dish.img
        ? `<button class="dish-media" type="button" data-open="${dish.id}" aria-label="${escapeHtml(t('viewPhoto')(dish.name))}">
                <img src="${thumb(dish.img)}" srcset="${cardSrcset(dish.img)}" sizes="(min-width: 600px) 300px, 50vw" alt="" loading="lazy" decoding="async" width="540" height="720">
                ${dish.imgs.length > 1 ? `<span class="badge badge-photos">${t('photoCount')(dish.imgs.length)}</span>` : ''}
                ${dish.video ? `<span class="badge badge-video"><svg class="icon" aria-hidden="true"><use href="#i-play"/></svg>${t('video')}</span>` : ''}
                ${popular}
                ${dish.isNew ? `<span class="badge badge-new">✨ ${t('newPhoto')}</span>` : ''}
           </button>`
        : `<div class="dish-media is-empty">
                <svg class="placeholder-art" aria-hidden="true"><use href="#i-season"/></svg>
                <span>${t('photoSoon')}</span>
                ${popular}
           </div>`;

    return `<article class="dish" data-id="${dish.id}">
        ${media}
        <div class="dish-body">
            <h3>${escapeHtml(dish.name)}${dish.popular ? ` <span class="badge-inline">${t('favorite')}</span>` : ''}${dish.isNew ? ` <span class="badge-inline badge-inline-new">${t('newPhoto')}</span>` : ''}</h3>
            ${addButtonHtml(dish)}
        </div>
    </article>`;
}

function renderMenu() {
    $('#menu-sections').innerHTML = CATEGORIES.map(cat => `
        <section class="menu-section" data-cat="${cat.id}" aria-labelledby="h-${cat.id}">
            <div class="section-head">
                <h2 id="h-${cat.id}">${cat.name}</h2>
                <p>${cat.en}</p>
            </div>
            <div class="grid">
                ${MENU.filter(d => d.cat === cat.id).map(dishHtml).join('')}
            </div>
        </section>`).join('');
}

// "All" is pinned outside the scroller so it's always one tap away.
function renderChips() {
    const chip = c => `<button class="chip${c.id === 'all' ? ' chip-all' : ''}" type="button" data-cat="${c.id}" aria-pressed="${state.category === c.id}">${c.name}</button>`;
    const arrow = (dir, label, icon) => `<button class="chip-arrow" type="button" data-dir="${dir}" aria-label="${label}"><svg class="icon" aria-hidden="true"><use href="#i-${icon}"/></svg></button>`;
    $('#chips').innerHTML = `
        ${chip({ id: 'all', name: t('all') })}
        ${arrow(-1, t('chipsPrev'), 'chev-left')}
        <div class="chip-scroll" id="chip-scroll">${CATEGORIES.map(chip).join('')}</div>
        ${arrow(1, t('chipsNext'), 'chev-right')}`;

    const scroller = $('#chip-scroll');
    scroller.addEventListener('scroll', updateChipArrows, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(updateChipArrows).observe(scroller);
    updateChipArrows();
}

// Show the arrows only when the categories overflow; dim the one at the end
// and fade the edge that has more chips hidden behind it.
function updateChipArrows() {
    const scroller = $('#chip-scroll');
    if (!scroller) return;
    const max = scroller.scrollWidth - scroller.clientWidth;
    const canLeft = scroller.scrollLeft > 4;
    const canRight = scroller.scrollLeft < max - 4;
    const bar = $('#chips');
    bar.classList.toggle('no-overflow', max <= 4);
    bar.classList.toggle('can-left', canLeft);
    bar.classList.toggle('can-right', canRight);
    bar.querySelector('[data-dir="-1"]').disabled = !canLeft;
    bar.querySelector('[data-dir="1"]').disabled = !canRight;
}

const scrollBehavior = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

// Scrolls only the category bar (never the page) so the chip is centered.
function centerChip(chip) {
    const scroller = $('#chip-scroll');
    if (!scroller || !scroller.contains(chip)) return;
    scroller.scrollTo({ left: chip.offsetLeft - (scroller.clientWidth - chip.offsetWidth) / 2, behavior: scrollBehavior() });
}

function renderEvents() {
    $('#events-strip').innerHTML = EVENTS.map(ev => `
        <button class="event-card" type="button" data-open="${ev.id}" aria-label="${escapeHtml(t('viewPhoto')(ev[state.lang]))}">
            <img src="${thumb(ev.img)}" srcset="${cardSrcset(ev.img)}" sizes="(min-width: 600px) 200px, 42vw" alt="" loading="lazy" decoding="async" width="540" height="720">
        </button>`).join('');
}

/* Real events row (and the videos row): glides one photo to the left every few seconds and
   loops back to the first. It stays the same swipeable row; a touch,
   swipe, hover or keyboard focus pauses it for a while, and it rests
   while off screen, while the tab is hidden, and with reduced motion. */
function autoSlideEvents(stripSel = '#events-strip', cardSel = '.event-card', stopWhen = null) {
    const strip = $(stripSel);
    if (!strip || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const STEP_MS = 3000;
    const REST_MS = 6000; // after the visitor touches it
    let visible = false;
    let hover = false;
    let restUntil = 0;

    function tick() {
        if (!visible || hover || document.hidden || Date.now() < restUntil) return;
        if (stopWhen && stopWhen()) return; // e.g. a video is playing
        const max = strip.scrollWidth - strip.clientWidth;
        const card = strip.querySelector(cardSel);
        const step = card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(strip).columnGap || 10) : strip.clientWidth / 2;
        if (max < step * 0.75) return; // (nearly) every photo already fits: nothing to slide
        if (strip.scrollLeft >= max - 4) strip.scrollTo({ left: 0, behavior: 'smooth' });
        else strip.scrollBy({ left: step, behavior: 'smooth' });
    }

    const rest = () => { restUntil = Date.now() + REST_MS; };
    strip.addEventListener('pointerdown', rest);
    strip.addEventListener('touchstart', rest, { passive: true });
    strip.addEventListener('wheel', rest, { passive: true });
    strip.addEventListener('keydown', rest);
    strip.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
    strip.addEventListener('pointerleave', () => { hover = false; });
    strip.addEventListener('focusin', () => { hover = true; });
    strip.addEventListener('focusout', () => { hover = false; });
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }, { threshold: 0.5 }).observe(strip);
    } else {
        visible = true;
    }
    setInterval(tick, STEP_MS);
}

/* Newest YouTube Shorts: asked from the Vercel function once the page has
   loaded. Each card shows only the video's picture until tapped; then the
   YouTube player (privacy-enhanced, youtube-nocookie) loads in its place. */
const SHORTS_API = 'https://blfm-weekend-orders.vercel.app/api/youtube-shorts';
let shortsList = [];

function renderShorts() {
    const strip = $('#shorts-strip');
    if (!strip || !shortsList.length) return;
    strip.innerHTML = shortsList.map(s => `
        <button class="short-card" type="button" data-short="${s.id}" aria-label="${escapeHtml(t('playShort')(s.title || 'YouTube'))}">
            <img src="https://i.ytimg.com/vi/${s.id}/oardefault.jpg" alt="" loading="lazy" decoding="async" width="270" height="480"
                 onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${s.id}/hqdefault.jpg'">
            <span class="short-play" aria-hidden="true"><svg class="icon"><use href="#i-play"/></svg></span>
            ${s.title ? `<span class="short-title">${escapeHtml(s.title)}</span>` : ''}
        </button>`).join('');
    $('#shorts').hidden = false;
}

function loadShorts() {
    fetch(SHORTS_API)
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
            shortsList = (data && Array.isArray(data.shorts) ? data.shorts : [])
                .filter(s => /^[A-Za-z0-9_-]{11}$/.test(s.id)).slice(0, 12);
            renderShorts();
            // the videos row slides like the photos, and stops once one plays
            if (shortsList.length) autoSlideEvents('#shorts-strip', '.short-card, .short-frame', () => !!$('#shorts-strip .short-frame'));
        })
        .catch(() => { /* no videos row: the rest of the page is unaffected */ });
    $('#shorts-strip').addEventListener('click', e => {
        const card = e.target.closest('[data-short]');
        if (!card) return;
        const frame = document.createElement('iframe');
        frame.className = 'short-frame';
        frame.src = `https://www.youtube-nocookie.com/embed/${card.dataset.short}?autoplay=1&playsinline=1&rel=0`;
        frame.title = card.getAttribute('aria-label');
        frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        frame.allowFullscreen = true;
        card.replaceWith(frame);
    });
}

/* ---------- grid / list view ---------- */
function setView(view) {
    state.view = view;
    storageSet(VIEW_KEY, view);
    $('#menu-sections').classList.toggle('is-list', view === 'list');
    document.querySelectorAll('.view-btn').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.view === view));
}

/* ---------- search + filter ---------- */
function visibleDishes() {
    const q = normalize(state.query.trim());
    return MENU.filter(d => {
        if (state.category !== 'all' && d.cat !== state.category) return false;
        if (!q) return true;
        const cat = catById.get(d.cat);
        return [d.name, cat.name, cat.en].some(text => normalize(text).includes(q));
    });
}

function applyFilters() {
    const visible = new Set(visibleDishes().map(d => d.id));

    document.querySelectorAll('.dish').forEach(el => {
        el.hidden = !visible.has(el.dataset.id);
    });
    document.querySelectorAll('.menu-section').forEach(sec => {
        sec.hidden = !sec.querySelector('.dish:not([hidden])');
    });
    document.querySelectorAll('.chip').forEach(chip => {
        chip.setAttribute('aria-pressed', chip.dataset.cat === state.category);
    });

    const count = visible.size;
    $('#result-count').textContent = t('showing')(count);
    $('#empty').hidden = count > 0;
    $('#empty-text').innerHTML = t('emptyText')(escapeHtml(state.query.trim()));
}

/* ---------- party list ---------- */
function toggleDish(id) {
    const dish = byId.get(id);
    if (partyList.has(dish.name)) {
        partyList.delete(dish.name);
        toast(t('toastRemoved')(dish.name));
    } else {
        partyList.set(dish.name, '');
        toast(t('toastAdded')(dish.name));
        bumpFab();
    }
    saveList();
    refreshListUi();
}

function bumpFab() {
    const fab = $('#fab');
    fab.classList.remove('bump');
    void fab.offsetWidth; // restart the animation
    fab.classList.add('bump');
}

function pickedDishes() {
    return MENU.filter(d => partyList.has(d.name));
}

function pickedItemHtml(d) {
    const size = partyList.get(d.name);
    const options = [`<option value="">${t('sizeAny')}</option>`,
        ...TRAY_SIZES.map(s => `<option value="${s}"${s === size ? ' selected' : ''}>${t('sizes')[s]}</option>`)].join('');
    return `<li data-id="${d.id}">
        ${d.img ? `<img src="${thumb(d.img)}" alt="" loading="lazy">` : '<svg class="picked-art" aria-hidden="true"><use href="#i-season"/></svg>'}
        <span class="picked-name">${escapeHtml(d.name)}</span>
        <select class="size-select" data-size="${d.id}" required${showErrors && !size ? ' aria-invalid="true"' : ''} aria-label="${escapeHtml(`${t('traySize')}: ${d.name}`)}">${options}</select>
        <button class="icon-btn" type="button" data-remove="${d.id}" aria-label="${escapeHtml(t('removeAria')(d.name))}">
            <svg class="icon" aria-hidden="true"><use href="#i-close"/></svg>
        </button>
    </li>`;
}

// Re-render only the rows that changed, so focus in the list is kept
function renderPicked() {
    const list = $('#picked');
    const wanted = pickedDishes();
    const wantedIds = new Set(wanted.map(d => d.id));
    list.querySelectorAll('li').forEach(li => {
        if (!wantedIds.has(li.dataset.id) || li.dataset.lang !== state.lang) li.remove();
    });
    let prev = null;
    wanted.forEach(d => {
        let li = list.querySelector(`li[data-id="${d.id}"]`);
        if (!li) {
            const tpl = document.createElement('template');
            tpl.innerHTML = pickedItemHtml(d).trim();
            li = tpl.content.firstChild;
            li.dataset.lang = state.lang;
        }
        const anchor = prev ? prev.nextElementSibling : list.firstElementChild;
        if (li !== anchor) list.insertBefore(li, anchor);
        prev = li;
    });
}

function refreshListUi() {
    document.querySelectorAll('.dish [data-add]').forEach(updateAddButton);
    syncLightboxAdd();

    const count = partyList.size;
    $('#fab-count').textContent = count;
    $('#fab').classList.toggle('has-items', count > 0);
    $('#fab').setAttribute('aria-label', t('fabAria')(count));

    renderPicked();

    const empty = count === 0;
    $('#drawer-empty').hidden = !empty;
    $('#picked-count').hidden = empty;
    $('#picked-count').textContent = t('pickedCount')(count);
    $('#event-form').hidden = empty;
    $('#drawer').classList.toggle('is-empty', empty);
    if (empty) showErrors = false;
    $('#form-error').hidden = !showErrors;
    updateWhatsappLink();
    updateFormErrors();
}

// Event type: stored by key, shown and sent in the current language
function renderEventTypes() {
    const select = $('#event-type');
    const current = select.value;
    select.innerHTML = `<option value="">${t('eventTypeAny')}</option>` +
        Object.entries(t('eventTypes')).map(([key, label]) => `<option value="${key}">${label}</option>`).join('');
    select.value = current;
}

// Pickup or delivery, and where: zones stored by key, sent in the current language
function renderZones() {
    const select = $('#delivery-zone');
    const current = select.value;
    select.innerHTML = `<option value="">${t('zoneAny')}</option>` +
        Object.entries(t('zones')).map(([key, label]) => `<option value="${key}">${label}</option>`).join('');
    select.value = current;
}

function serviceValue() {
    const checked = document.querySelector('#service-field input:checked');
    return checked ? checked.value : '';
}

function zoneText() {
    const key = $('#delivery-zone').value;
    if (!key) return '';
    if (key === 'otra') return $('#zone-other').value.trim();
    return t('zones')[key];
}

// Shows the zone, "other area" and address fields only when they apply
function syncDeliveryFields() {
    const delivery = serviceValue() === 'delivery';
    $('#zone-field').hidden = !delivery;
    $('#address-field').hidden = !delivery;
    $('#zone-other-field').hidden = !(delivery && $('#delivery-zone').value === 'otra');
}

function eventTypeText() {
    const key = $('#event-type').value;
    if (!key) return '';
    if (key === 'otro') return $('#event-type-other').value.trim();
    return t('eventTypes')[key];
}

function buildMessage() {
    const dishes = pickedDishes().map(d => {
        const size = partyList.get(d.name);
        return `• ${d.name}${size ? ` (${t('msgTray')(t('sizes')[size])})` : ''}`;
    });
    const name = $('#customer-name').value.trim();
    const eventType = eventTypeText();
    const guests = $('#guests').value.trim();
    const date = $('#event-date').value;
    const notes = $('#notes').value.trim();

    const lines = [t('msgIntro'), '', t('msgDishes'), ...dishes];
    if (name || eventType || guests || date) lines.push('');
    if (name) lines.push(`${t('msgName')}: ${name}`);
    if (eventType) lines.push(`${t('msgEventType')}: ${eventType}`);
    if (guests) lines.push(`${t('msgGuests')}: ${guests}`);
    if (date) {
        const pretty = new Date(`${date}T12:00:00`).toLocaleDateString(t('locale'), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
        lines.push(`${t('msgDate')}: ${pretty}`);
    }
    const service = serviceValue();
    if (service === 'pickup') lines.push(t('msgPickup'));
    if (service === 'delivery') {
        const zone = zoneText();
        const address = $('#event-address').value.trim();
        lines.push(`${t('msgDelivery')}${zone ? `: ${zone}` : ''}`);
        if (address) lines.push(`${t('msgAddress')}: ${address}`);
    }
    if (notes) lines.push('', `${t('msgNotes')}: ${notes}`);
    return lines.join('\n');
}

// WhatsApp, text message and email all carry the same message
function updateWhatsappLink() {
    const hasItems = partyList.size > 0;
    const msg = hasItems ? encodeURIComponent(buildMessage()) : '';
    $('#send-whatsapp').href = `https://wa.me/${WHATSAPP_NUMBER}${hasItems ? `?text=${msg}` : ''}`;
    // "?&body=" works on both iPhone and Android
    $('#send-sms').href = `sms:${SMS_NUMBER}${hasItems ? `?&body=${msg}` : ''}`;
    $('#send-email').href = `mailto:${EMAIL}${hasItems ? `?subject=${encodeURIComponent(t('emailSubject'))}&body=${msg}` : ''}`;
    document.querySelectorAll('#send-whatsapp, #send-sms, #send-email').forEach(link => link.setAttribute('aria-disabled', !hasItems));
}

// Tray size for every dish, event type, number of guests and event date are required.
// Problems are only flagged after the first send attempt, then kept current.
let showErrors = false;

function missingFields() {
    const noSize = pickedDishes().filter(d => !partyList.get(d.name)).length;
    const guests = Number($('#guests').value);
    return {
        noSize,
        eventType: !eventTypeText(),
        guests: !(guests >= 1),
        date: !$('#event-date').value || ($('#event-date').min && $('#event-date').value < $('#event-date').min),
        service: !serviceValue(),
        zone: serviceValue() === 'delivery' && !zoneText(),
    };
}

function updateFormErrors() {
    if (!showErrors) return true;
    const m = missingFields();
    $('#picked').querySelectorAll('[data-size]').forEach(sel => {
        sel.toggleAttribute('aria-invalid', !sel.value);
    });
    const type = $('#event-type').value;
    $('#event-type').toggleAttribute('aria-invalid', !type);
    $('#event-type-other').toggleAttribute('aria-invalid', type === 'otro' && m.eventType);
    $('#guests').toggleAttribute('aria-invalid', m.guests);
    $('#event-date').toggleAttribute('aria-invalid', m.date);
    document.querySelectorAll('#service-field input').forEach(r => r.toggleAttribute('aria-invalid', m.service));
    const zoneKey = $('#delivery-zone').value;
    $('#delivery-zone').toggleAttribute('aria-invalid', m.zone && !zoneKey);
    $('#zone-other').toggleAttribute('aria-invalid', m.zone && zoneKey === 'otra');
    const parts = [
        m.noSize ? t('missingSize')(m.noSize) : '',
        m.eventType ? t('missingEventType') : '',
        m.guests ? t('missingGuests') : '',
        m.date ? t('missingDate') : '',
        m.service ? t('missingService') : '',
        m.zone ? t('missingZone') : '',
    ].filter(Boolean);
    const box = $('#form-error');
    box.hidden = parts.length === 0;
    box.textContent = parts.length ? `${t('missingIntro')} ${parts.join(', ')}.` : '';
    return parts.length === 0;
}

// Returns true when the list can be sent; otherwise shows what's missing
function checkForm() {
    showErrors = true;
    if (updateFormErrors()) return true;
    const first = $('#picked [data-size][aria-invalid]') || $('#event-form [aria-invalid]');
    if (first) {
        first.scrollIntoView({ block: 'center', behavior: 'smooth' });
        first.focus({ preventScroll: true });
    }
    toast(t('toastMissing'));
    return false;
}

async function copyList() {
    if (!checkForm()) return;
    try {
        await navigator.clipboard.writeText(buildMessage());
        toast(t('toastCopied'));
    } catch {
        toast(t('toastCopyFail'));
    }
}

/* ---------- keep the page still behind open dialogs ---------- */
let lockedY = 0;

function openDialog(dialog) {
    if (dialog.open) return;
    if (!document.body.classList.contains('scroll-locked')) {
        lockedY = window.scrollY;
        document.body.style.top = `-${lockedY}px`;
        document.body.classList.add('scroll-locked');
    }
    dialog.showModal();
}

function unlockScroll() {
    if (document.querySelector('dialog[open]')) return;
    document.body.classList.remove('scroll-locked');
    document.body.style.top = '';
    window.scrollTo({ top: lockedY, behavior: 'instant' });
}

/* ---------- photo / video viewer ---------- */
let lbItems = []; // one entry per photo: { item, img, n, of }
let lbIndex = -1;

function openLightbox(id) {
    const opened = byId.get(id);
    const items = opened.cat ? visibleDishes().filter(d => d.img) : EVENTS;
    lbItems = items.flatMap(item => {
        const imgs = item.imgs || [item.img];
        return imgs.map((img, i) => ({ item, img, n: i + 1, of: imgs.length }));
    });
    lbIndex = lbItems.findIndex(e => e.item.id === id);
    showLightboxItem();
    openDialog($('#lightbox'));
}

function showLightboxItem() {
    const entry = lbItems[lbIndex];
    const { item, img } = entry;
    const isDish = Boolean(item.cat);
    const title = isDish ? item.name : item[state.lang];
    const media = $('#lb-media');

    media.innerHTML = item.video
        ? `<video src="${item.video}" poster="${thumb(img)}" controls playsinline preload="metadata"></video>`
        : `<img src="${thumb(img)}" alt="${escapeHtml(title)}">`;

    // Start with the thumbnail, swap in the large photo once it has loaded
    if (!item.video) {
        const full = new Image();
        full.onload = () => {
            const img = media.querySelector('img');
            if (img && lbItems[lbIndex] === entry) img.src = full.src;
        };
        full.src = fullPhoto(img);
    }

    const cat = isDish && catById.get(item.cat);
    $('#lb-title').textContent = entry.of > 1 ? `${title} (${entry.n}/${entry.of})` : title;
    $('#lb-cat').textContent = isDish ? `${cat.name} · ${cat.en}` : t('realEvent');
    $('#lb-add').hidden = !isDish;
    $('#lb-prev').hidden = $('#lb-next').hidden = lbItems.length < 2;
    syncLightboxAdd();
}

function syncLightboxAdd() {
    const item = lbItems[lbIndex]?.item;
    if (!item || !item.cat) return;
    const added = partyList.has(item.name);
    const btn = $('#lb-add');
    btn.classList.toggle('is-added', added);
    btn.setAttribute('aria-pressed', added);
    btn.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${added ? 'check' : 'plus'}"/></svg>${added ? t('lbAdded') : t('lbAdd')}`;
}

function stepLightbox(dir) {
    if (lbItems.length < 2) return;
    lbIndex = (lbIndex + dir + lbItems.length) % lbItems.length;
    showLightboxItem();
}

/* ---------- events ---------- */
function bindEvents() {
    $('#search').addEventListener('input', e => {
        state.query = e.target.value;
        applyFilters();
    });

    $('#clear-search').addEventListener('click', () => {
        state.query = '';
        state.category = 'all';
        $('#search').value = '';
        applyFilters();
        $('#search').focus();
    });

    $('#chips').addEventListener('click', e => {
        const arrow = e.target.closest('.chip-arrow');
        if (arrow) {
            const scroller = $('#chip-scroll');
            scroller.scrollBy({ left: Number(arrow.dataset.dir) * scroller.clientWidth * 0.7, behavior: scrollBehavior() });
            return;
        }
        const chip = e.target.closest('.chip');
        if (!chip) return;
        state.category = chip.dataset.cat;
        applyFilters();
        if (chip.dataset.cat === 'all') $('#chip-scroll').scrollTo({ left: 0, behavior: scrollBehavior() });
        else centerChip(chip);
    });

    // Keyboard users tabbing through the chips: keep the focused one in view.
    $('#chips').addEventListener('focusin', e => {
        if (e.target.matches('.chip-scroll .chip')) centerChip(e.target);
    });

    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => setView(btn.dataset.view));
    });

    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
    });

    document.addEventListener('click', e => {
        const add = e.target.closest('[data-add]');
        if (add) return toggleDish(add.dataset.add);

        const open = e.target.closest('[data-open]');
        if (open) return openLightbox(open.dataset.open);

        const remove = e.target.closest('[data-remove]');
        if (remove) {
            // Keep focus inside the drawer when the row disappears
            const li = remove.closest('li');
            const nextFocus = li.nextElementSibling || li.previousElementSibling;
            toggleDish(remove.dataset.remove);
            (nextFocus ? nextFocus.querySelector('[data-remove]') : $('#drawer [data-close]')).focus();
            return;
        }

        const close = e.target.closest('[data-close]');
        if (close) close.closest('dialog').close();
    });

    $('#picked').addEventListener('change', e => {
        const select = e.target.closest('[data-size]');
        if (!select) return;
        partyList.set(byId.get(select.dataset.size).name, select.value);
        saveList();
        updateWhatsappLink();
        updateFormErrors();
    });

    // Close dialogs when clicking the backdrop
    document.querySelectorAll('dialog').forEach(dialog => {
        dialog.addEventListener('click', e => {
            if (e.target === dialog) dialog.close();
        });
    });

    $('#lightbox').addEventListener('close', () => {
        $('#lb-media').innerHTML = ''; // stops any playing video
    });

    $('#lb-add').addEventListener('click', () => toggleDish(lbItems[lbIndex].item.id));
    $('#lb-prev').addEventListener('click', () => stepLightbox(-1));
    $('#lb-next').addEventListener('click', () => stepLightbox(1));
    $('#lightbox').addEventListener('keydown', e => {
        if (e.target.closest('video')) return; // let arrow keys seek the video
        if (e.key === 'ArrowLeft') stepLightbox(-1);
        if (e.key === 'ArrowRight') stepLightbox(1);
    });

    // Swipe left/right in the viewer on touch screens
    let touchX = null;
    $('#lightbox').addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
    $('#lightbox').addEventListener('touchend', e => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 50) stepLightbox(dx < 0 ? 1 : -1);
        touchX = null;
    });

    $('#fab').addEventListener('click', () => openDialog($('#drawer')));
    document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('close', unlockScroll));
    $('#event-form').addEventListener('input', () => { updateWhatsappLink(); updateFormErrors(); });
    $('#service-field').addEventListener('change', () => {
        syncDeliveryFields();
        updateWhatsappLink();
        updateFormErrors();
    });
    $('#delivery-zone').addEventListener('change', () => {
        syncDeliveryFields();
        if ($('#delivery-zone').value === 'otra') $('#zone-other').focus();
        updateWhatsappLink();
        updateFormErrors();
    });
    $('#event-type').addEventListener('change', () => {
        const other = $('#event-type').value === 'otro';
        $('#event-type-other-field').hidden = !other;
        if (other) $('#event-type-other').focus();
        updateWhatsappLink();
        updateFormErrors();
    });
    $('#event-form').addEventListener('submit', e => e.preventDefault());
    $('#copy-list').addEventListener('click', copyList);
    document.querySelectorAll('#send-whatsapp, #send-sms, #send-email').forEach(link => link.addEventListener('click', e => {
        if (partyList.size === 0) {
            e.preventDefault();
            toast(t('toastAddFirst'));
        } else if (!checkForm()) {
            e.preventDefault();
        }
    }));
    $('#clear-list').addEventListener('click', () => {
        if (partyList.size === 0) return;
        partyList.clear();
        saveList();
        refreshListUi();
        toast(t('toastCleared'));
        $('#drawer [data-close]').focus();
    });
}

/* ---------- init ---------- */
const today = new Date();
$('#event-date').min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
$('#year').textContent = today.getFullYear();

applyStaticText();
renderChips();
renderEvents();
autoSlideEvents();
if (document.readyState === 'complete') loadShorts(); else window.addEventListener('load', loadShorts);
renderMenu();
setView(state.view);
applyFilters();
refreshListUi();
bindEvents();
