// Tarjetas del carrusel de «Sistemas», en el orden en que salen:
// lo vigente primero, luego logros, luego casos cerrados.
// Para agregar un proyecto: copia una ficha completa y cambia sus textos (es y en).
// «etiqueta» es una clave de textos.ts (lbl_reto, lbl_que_es, lbl_hago, lbl_rol…).
// «html: true» solo en textos con ligas fijas escritas aquí.
// «id» es su link directo (…/portafolio/#erp): sin espacios ni acentos, y no se cambia una vez compartido.
// Un apartado puede ser una «lista» en vez de un texto (por ejemplo, los sitios web).

type Texto = { es: string; en: string };
type Apartado =
  | { etiqueta: string; texto: Texto; html?: boolean }
  | { etiqueta: string; lista: { nombre: string; url?: string }[] };
export type Proyecto = {
  id: string;
  num: string;
  titulo: Texto;
  apartados: Apartado[];
  cifra: Texto;
  detalle: Texto;
  enlace?: { url: string; aria: Texto };
};

// Sitios web hechos para negocios (tarjeta «Sitios web para negocios»).
// Para agregar uno, súmalo aquí: la lista y la cifra de la tarjeta se actualizan solas.
const sitios = [
  { nombre: 'Maquinados Industriales Herrera', url: 'https://maquinadosherrera.com' },
  { nombre: 'Kuroi Branding Studio', url: 'https://kuroi-design-web.angel-herr-808.workers.dev' },
  { nombre: 'ITAMA', url: 'https://itama.mx' },
];

export const proyectos: Proyecto[] = [
  {
    "id": "erp",
    "num": "EN_CURSO_01",
    "titulo": {
      "es": "ERP a la medida · mi trabajo actual",
      "en": "Custom ERP · my current job"
    },
    "apartados": [
      {
        "etiqueta": "lbl_reto",
        "texto": {
          "es": "Construir desde cero el sistema que usará toda la empresa, en un equipo de dos desarrolladores y cubriendo el ciclo completo.",
          "en": "Build from scratch the system the whole company will run on, in a two-developer team covering the full cycle."
        }
      },
      {
        "etiqueta": "lbl_hice_yo",
        "texto": {
          "es": "Levanté los requerimientos con todas las áreas de la empresa, un área por módulo; diseñé la base de datos relacional y la arquitectura funcional, y colaboré en el desarrollo de los módulos (C# / Razor) apoyado en herramientas de IA.",
          "en": "I gathered requirements with every area of the company, one area per module; designed the relational database and the functional architecture, and collaborated on module development (C# / Razor), supported by AI tools."
        }
      }
    ],
    "cifra": {
      "es": "11 módulos",
      "en": "11 modules"
    },
    "detalle": {
      "es": "funcionando · previsto para ~160 usuarios y ~100 contratistas externos",
      "en": "live · planned for ~160 users and ~100 external contractors"
    }
  },
  {
    "id": "sitios-web",
    "num": "EN_CURSO_02",
    "titulo": {
      "es": "Sitios web para negocios",
      "en": "Websites for businesses"
    },
    "apartados": [
      {
        "etiqueta": "lbl_que_es",
        "texto": {
          "es": "Sitios y landing pages que terminan en una conversación por WhatsApp. Por WingFit, hechos con Astro y GSAP.",
          "en": "Websites and landing pages that end in a WhatsApp conversation. Under WingFit, built with Astro and GSAP."
        }
      },
      {
        "etiqueta": "lbl_sitios",
        "lista": sitios
      },
      {
        "etiqueta": "lbl_hago",
        "texto": {
          "es": "Levanto el contenido y la retroalimentación con cada cliente, tomo las decisiones de diseño y pruebo en distintos navegadores, medidas y celulares; los construyo apoyado en herramientas de IA.",
          "en": "I gather content and feedback with each client, make the design decisions and test across browsers, screen sizes and phones; I build them with the help of AI tools."
        }
      }
    ],
    "cifra": {
      "es": `${sitios.length} sitios`,
      "en": `${sitios.length} sites`
    },
    "detalle": {
      "es": "con publicación automática desde GitHub",
      "en": "deployed automatically from GitHub"
    }
  },
  {
    "id": "cute-catalog",
    "num": "EN_CURSO_03",
    "titulo": {
      "es": "Cute Catalog · catálogos para emprendedoras",
      "en": "Cute Catalog · catalogs for small sellers"
    },
    "apartados": [
      {
        "etiqueta": "lbl_que_es",
        "texto": {
          "es": "Plataforma de catálogos en línea: cada vendedora arma su tienda y la clienta pide por WhatsApp, sin crear cuenta. Un proyecto de WingFit, hecho con Astro y Cloudflare.",
          "en": "Online catalog platform: each seller builds her store and customers order through WhatsApp, no account needed. A WingFit project, built with Astro and Cloudflare."
        }
      },
      {
        "etiqueta": "lbl_hago",
        "texto": {
          "es": "Diseño el producto y el modelo de negocio (planes de suscripción, prueba gratis y referidos) y lo desarrollo apoyado en herramientas de IA.",
          "en": "I design the product and the business model (subscription plans, free trial and referrals) and build it with the help of AI tools."
        }
      }
    ],
    "cifra": {
      "es": "En línea",
      "en": "Live"
    },
    "detalle": {
      "es": "publicada en cutecatalog.com",
      "en": "at cutecatalog.com"
    },
    "enlace": {
      "url": "https://cutecatalog.com",
      "aria": {
        "es": "Abrir Cute Catalog",
        "en": "Open Cute Catalog"
      }
    }
  },
  {
    "id": "bissman",
    "num": "EN_CURSO_04",
    "titulo": {
      "es": "BissMan · app para administrar negocios",
      "en": "BissMan · business management app"
    },
    "apartados": [
      {
        "etiqueta": "lbl_que_es",
        "texto": {
          "es": "App de administración marca blanca para negocios pequeños y medianos: venta, inventario, deudas, consignación y reportes. Un proyecto de WingFit, hecho con Flutter y Firebase.",
          "en": "White-label management app for small and medium businesses: sales, inventory, debts, consignment and reports. A WingFit project, built with Flutter and Firebase."
        }
      },
      {
        "etiqueta": "lbl_hago",
        "texto": {
          "es": "Diseño el producto, levanto los requerimientos con cada negocio, defino los flujos de usuario y coordino el desarrollo, apoyado en herramientas de IA.",
          "en": "I design the product, gather requirements with each business, define the user flows and coordinate development, supported by AI tools."
        }
      }
    ],
    "cifra": {
      "es": "2 negocios",
      "en": "2 businesses"
    },
    "detalle": {
      "es": "piloto ya la usan, cada uno con su marca, catálogo y base de datos",
      "en": "already piloting it, each with its own branding, catalog and database"
    }
  },
  {
    "id": "innovation-2026",
    "num": "LOGRO_★",
    "titulo": {
      "es": "Innovation Meetup 2026 - Cancún",
      "en": "Innovation Meetup 2026 - Cancún"
    },
    "apartados": [
      {
        "etiqueta": "lbl_reto",
        "texto": {
          "es": "Para HPE: convertir datos públicos de empresas en oportunidades comerciales priorizadas, sin el costo de un CRM tradicional.",
          "en": "For HPE: turn companies' public data into prioritized sales opportunities, without the cost of a traditional CRM."
        }
      },
      {
        "etiqueta": "lbl_rol",
        "texto": {
          "es": "Dirección general y visión de producto de ALICE (Account-Level Intelligence & Customer Evaluation), una plataforma de inteligencia comercial con IA. Conceptualicé el producto, coordiné al equipo y el reparto de tareas, y colaboré en el diseño de la interfaz.",
          "en": "Overall direction and product vision of ALICE (Account-Level Intelligence & Customer Evaluation), an AI commercial-intelligence platform. I shaped the product concept, coordinated the team and task distribution, and collaborated on interface design."
        }
      }
    ],
    "cifra": {
      "es": "Top 5 de 20",
      "en": "Top 5 of 20"
    },
    "detalle": {
      "es": "equipos · finalista nacional, 2.º año consecutivo",
      "en": "teams · national finalist, 2nd year in a row"
    },
    "enlace": {
      "url": "https://drive.google.com/drive/folders/1xKZj3upuC2Xn-6wI0CAh6GogbrTbxf9z?usp=sharing",
      "aria": {
        "es": "Ver documentación del Innovation Meetup 2026",
        "en": "See the Innovation Meetup 2026 documentation"
      }
    }
  },
  {
    "id": "innovation-2025",
    "num": "LOGRO_★",
    "titulo": {
      "es": "Innovation Meetup 2025 - Cancún",
      "en": "Innovation Meetup 2025 - Cancún"
    },
    "apartados": [
      {
        "etiqueta": "lbl_reto",
        "texto": {
          "es": "Innovation Meetup junta equipos de todos los campus del país a resolver un reto real en pocos días. El nuestro: un prototipo de web para venta a colaboradores de la empresa.",
          "en": "Innovation Meetup brings teams from every campus in the country to solve a real challenge in a few days. Ours: a web prototype for selling to company employees."
        }
      },
      {
        "etiqueta": "lbl_hice",
        "texto": {
          "es": "Construimos el prototipo funcional, la documentación técnica y el BPM del proceso, y lo presentamos en inglés ante el jurado.",
          "en": "We built the working prototype, the technical and BPM documentation, and pitched it in English to the judges."
        }
      }
    ],
    "cifra": {
      "es": "Top 5 de 20",
      "en": "Top 5 of 20"
    },
    "detalle": {
      "es": "equipos · finalista nacional",
      "en": "teams · national finalist"
    },
    "enlace": {
      "url": "https://drive.google.com/drive/folders/1Sv5PJGqzNkJRxQjqNZtbJatmzR_8EgCA?usp=sharing",
      "aria": {
        "es": "Ver documentación del Innovation Meetup 2025",
        "en": "See the Innovation Meetup 2025 documentation"
      }
    }
  },
  {
    // Datos de su reconocimiento en LinkedIn (expedido por la Universidad Tecmilenio, oct 2026)
    "id": "hpe-day",
    "num": "LOGRO_★",
    "titulo": {
      "es": "HPE Day 2026 - Guadalajara",
      "en": "HPE Day 2026 - Guadalajara"
    },
    "apartados": [
      {
        "etiqueta": "lbl_que_es",
        "texto": {
          "es": "Tras quedar finalistas en el reto AI for Account Intelligence de HPE (Innovation Meetup 2026, Cancún), HPE nos invitó a sus instalaciones en Guadalajara en agosto.",
          "en": "After reaching the finals of HPE's AI for Account Intelligence challenge (Innovation Meetup 2026, Cancún), HPE invited us to its Guadalajara facilities in August."
        }
      },
      {
        "etiqueta": "lbl_hice",
        "texto": {
          "es": "Volvimos a presentar el proyecto, esta vez ante directivos de HPE; tomamos un taller de Scrum y participamos en otras actividades dentro de la empresa, conociéndola por dentro y conectando con profesionales de HPE y de la industria tecnológica.",
          "en": "We presented the project again, this time to HPE executives; took a Scrum workshop and joined other activities inside the company, getting to know it from the inside and connecting with professionals from HPE and the tech industry."
        }
      }
    ],
    "cifra": {
      "es": "Finalista",
      "en": "Finalist"
    },
    "detalle": {
      "es": "reconocimiento de la Universidad Tecmilenio · oct 2026",
      "en": "recognition from Universidad Tecmilenio · Oct 2026"
    }
  },
  {
    "id": "ford",
    "num": "LOGRO_★",
    "titulo": {
      "es": "Ford Ingenious Minds Academy 2026",
      "en": "Ford Ingenious Minds Academy 2026"
    },
    "apartados": [
      {
        "etiqueta": "lbl_reto",
        "texto": {
          "es": "Simulación corporativa de 2 días en el GTBC de Ford: propuesta integrada de un accesorio para SUV eléctrico, con ingeniería, abastecimiento, manufactura y finanzas.",
          "en": "2-day corporate simulation at Ford’s GTBC: an integrated proposal for an electric SUV accessory, covering engineering, sourcing, manufacturing and finance."
        }
      },
      {
        "etiqueta": "lbl_rol",
        "texto": {
          "es": "PD Engineering, Super Team Pistones: reimaginación del producto para superar los requerimientos del reto y diseño de la presentación final con motion graphics, integrando los cuatro pilares.",
          "en": "PD Engineering, Super Team Pistones: reimagined the product to exceed the challenge requirements and designed the final motion-graphics presentation with data from all four pillars."
        }
      }
    ],
    "cifra": {
      "es": "2.º lugar",
      "en": "2nd place"
    },
    "detalle": {
      "es": "de 6 Super Teams de ~20 integrantes · IPN, UNAM, Tec y más",
      "en": "of 6 Super Teams of ~20 people · IPN, UNAM, Tec and more"
    }
  },
  {
    "id": "pruebas-rrhh",
    "num": "CASO_01",
    "titulo": {
      "es": "Automatización de pruebas de RRHH",
      "en": "HR test automation"
    },
    "apartados": [
      {
        "etiqueta": "lbl_problema",
        "texto": {
          "es": "En RRHH calificaban las pruebas psicométricas Terman-Merrill y Cleaver a mano: ~20 min por prueba, con margen de error y horas perdidas en algo repetitivo.",
          "en": "HR graded the Terman-Merrill and Cleaver psychometric tests by hand: ~20 min each, error-prone and hours lost on something repetitive."
        }
      },
      {
        "etiqueta": "lbl_hice_yo",
        "texto": {
          "es": "Programé en Python la calificación de ambas pruebas: Terman como aplicación de escritorio (.exe) y Cleaver como web-app. Las dos exportan en PDF sus resultados y gráficas, al instante y sin errores de cálculo.",
          "en": "I coded both tests' grading in Python: Terman as a desktop app (.exe) and Cleaver as a web app. Both export their results and charts to PDF — instantly and with no math errors."
        }
      }
    ],
    "cifra": {
      "es": "20 → 4 min",
      "en": "20 → 4 min"
    },
    "detalle": {
      "es": "por prueba · −80% del tiempo",
      "en": "per test · −80% of the time"
    }
  },
  {
    "id": "digitalizacion",
    "num": "CASO_02",
    "titulo": {
      "es": "Digitalización de documentos",
      "en": "Document digitization"
    },
    "apartados": [
      {
        "etiqueta": "lbl_problema",
        "texto": {
          "es": "Trámites en papel: lentos, fáciles de traspapelar y difíciles de rastrear cuando alguien preguntaba en qué iba su proceso.",
          "en": "Paper-based procedures: slow, easy to misplace and hard to track when someone asked where their process stood."
        }
      },
      {
        "etiqueta": "lbl_hice_yo",
        "texto": {
          "es": "Digitalicé ~20 documentos operativos clave y armé flujos vinculados a Google Workspace, con todo centralizado, rastreable y accesible desde cualquier lugar.",
          "en": "I digitized ~20 key operational documents and built flows linked to Google Workspace — everything centralized, traceable and accessible from anywhere."
        }
      }
    ],
    "cifra": {
      "es": "−60%",
      "en": "−60%"
    },
    "detalle": {
      "es": "menos tiempo de proceso",
      "en": "less processing time"
    }
  },
  {
    "id": "ventas-stock",
    "num": "CASO_03",
    "titulo": {
      "es": "Análisis de ventas y stock",
      "en": "Sales & stock analysis"
    },
    "apartados": [
      {
        "etiqueta": "lbl_problema",
        "texto": {
          "es": "Inventario sin niveles claros: unos productos se agotaban y otros se quedaban estancados, amarrando dinero en stock que no rotaba.",
          "en": "Inventory with no clear levels: some products ran out while others piled up, tying money into stock that wasn't moving."
        }
      },
      {
        "etiqueta": "lbl_hice_yo",
        "texto": {
          "es": "Analicé más de 100,000 registros de venta del año anterior, ya sin duplicados, y definí máximos y mínimos por producto para todo el catálogo. Los niveles quedaron cargados en el ERP de la empresa.",
          "en": "I analyzed over 100,000 sales records from the previous year, deduplicated, and set max and min levels per product across the whole catalog. The levels were loaded into the company ERP."
        }
      }
    ],
    "cifra": {
      "es": "+100,000",
      "en": "100,000+"
    },
    "detalle": {
      "es": "registros de venta analizados para fijar los niveles de todo el catálogo",
      "en": "sales records analyzed to set stock levels for the whole catalog"
    }
  }
];
