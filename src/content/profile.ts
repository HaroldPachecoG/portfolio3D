/**
 * Single source of truth for portfolio content (PROPOSAL §6.3).
 * Zones and Recruiter Mode both render from this file. Never add a phone number here.
 */

export type Localized = { es: string; en: string };

export type HobbyId = 'music' | 'games' | 'maker' | 'reading';

export interface Experience {
  company: string;
  role: Localized;
  /** ISO-like `YYYY` or `YYYY-MM`; `to: null` means current position. */
  period: { from: string; to: string | null };
  highlights: Localized[];
  stack: string[];
}

export interface Hobby {
  id: HobbyId;
  title: Localized;
  text: Localized;
  /** Favorite names shown as plain text (no logos or copyrighted media). */
  favorites?: string[];
}

export interface Profile {
  name: string;
  title: Localized;
  specialty: Localized;
  experienceLevel: Localized;
  location: Localized;
  summary: Localized[];
  focus: Localized[];
  education: { degree: Localized; school: string; period: string }[];
  languages: { name: Localized; level: Localized }[];
  experience: Experience[];
  skills: { category: Localized; items: string[] }[];
  hobbies: Hobby[];
  contact: { email: string; linkedin: string; github: string };
}

export const profile: Profile = {
  name: 'Harold Pacheco',
  title: { es: 'Desarrollador Fullstack Senior', en: 'Senior Fullstack Developer' },
  specialty: { es: '.NET y Angular', en: '.NET & Angular' },
  experienceLevel: { es: 'Más de 5 años', en: '5+ years' },
  location: { es: 'Bogotá, Colombia', en: 'Bogotá, Colombia' },
  summary: [
    {
      es: 'Desarrollador Fullstack Senior con más de 5 años construyendo aplicaciones web y servicios con .NET y Angular, desde soporte de alta disponibilidad hasta microservicios y portales de alto tráfico.',
      en: 'Senior Fullstack Developer with 5+ years building web applications and services with .NET and Angular, from high-availability support to microservices and high-traffic portals.',
    },
    {
      es: 'Me enfoco en código mantenible, arquitectura limpia y flujos de desarrollo modernos asistidos por IA.',
      en: 'I focus on maintainable code, clean architecture and modern AI-assisted development workflows.',
    },
  ],
  focus: [
    { es: 'Arquitectura limpia', en: 'Clean Architecture' },
    { es: 'Principios SOLID', en: 'SOLID principles' },
    { es: 'Pruebas automatizadas', en: 'Automated testing' },
    { es: 'Nube y DevOps', en: 'Cloud & DevOps' },
  ],
  education: [
    {
      degree: { es: 'Ingeniería Electrónica', en: 'Electronic Engineering' },
      school: 'Universidad San Buenaventura',
      period: '2014 – 2022',
    },
  ],
  languages: [
    { name: { es: 'Español', en: 'Spanish' }, level: { es: 'Nativo', en: 'Native' } },
    { name: { es: 'Inglés', en: 'English' }, level: { es: 'B2', en: 'B2' } },
  ],
  experience: [
    {
      company: 'Axity',
      role: { es: 'Desarrollador de Software', en: 'Software Developer' },
      period: { from: '2020', to: '2021' },
      highlights: [
        {
          es: 'Soporte L3 para un ecosistema de chatbots de alta disponibilidad en Angular y .NET.',
          en: 'L3 support for a high-availability Angular + .NET chatbot ecosystem.',
        },
        {
          es: 'Resolución de incidentes en producción.',
          en: 'Production incident resolution.',
        },
        { es: 'Mejoras en la telemetría.', en: 'Improved telemetry.' },
      ],
      stack: ['Angular', '.NET', 'C#'],
    },
    {
      company: 'THT Editorial S.A.S',
      role: { es: 'Desarrollador Fullstack', en: 'Fullstack Developer' },
      period: { from: '2021', to: '2023' },
      highlights: [
        {
          es: 'Construí desde cero un motor de selección de candidatos (.NET + React).',
          en: 'Built a candidate-selection engine from scratch (.NET + React).',
        },
        {
          es: 'Integraciones con CRM (Salesforce, Zoho).',
          en: 'CRM integrations (Salesforce, Zoho).',
        },
        {
          es: 'Respuesta del servidor un 30% más rápida en aplicaciones legadas PHP/Angular.',
          en: '30% faster server response on legacy PHP/Angular apps.',
        },
      ],
      stack: ['.NET', 'React', 'PHP', 'Angular', 'Salesforce', 'Zoho'],
    },
    {
      company: 'PRAXIS',
      role: { es: 'Desarrollador Senior', en: 'Senior Developer' },
      period: { from: '2023', to: '2024' },
      highlights: [
        { es: 'Microservicios con .NET Core.', en: 'Microservices with .NET Core.' },
        {
          es: 'Módulos front-end complejos en Angular y React.',
          en: 'Complex Angular/React front-end modules.',
        },
        {
          es: 'Integraciones con Microsoft Dynamics y HubSpot.',
          en: 'Integrations with Microsoft Dynamics and HubSpot.',
        },
      ],
      stack: ['.NET Core', 'Angular', 'React', 'Microsoft Dynamics', 'HubSpot'],
    },
    {
      company: 'LiliPink & Yoi',
      role: { es: 'Desarrollador .NET Senior', en: 'Senior .NET Developer' },
      period: { from: '2025-01', to: '2026-01' },
      highlights: [
        {
          es: 'Aplicaciones .NET 8 de alto rendimiento para retail.',
          en: 'High-performance .NET 8 apps for retail.',
        },
        {
          es: 'Despliegues en AWS y GCP con Docker.',
          en: 'Deployments on AWS and GCP with Docker.',
        },
        { es: 'Integraciones REST con sistemas POS.', en: 'POS REST integrations.' },
      ],
      stack: ['.NET 8', 'C#', 'Docker', 'AWS', 'GCP', 'REST'],
    },
    {
      company: 'RedArbor',
      role: { es: 'Desarrollador Senior', en: 'Senior Developer' },
      period: { from: '2026-03', to: null },
      highlights: [
        {
          es: 'Funcionalidades de ATS/HR-CRM (Pandapé, Catho).',
          en: 'ATS/HR-CRM features (Pandapé, Catho).',
        },
        {
          es: 'Portales de empleo de alto tráfico (Computrabajo, Infojobs).',
          en: 'High-traffic job portals (Computrabajo, Infojobs).',
        },
        {
          es: 'Migración de .NET legado a .NET moderno.',
          en: 'Legacy-to-modern .NET migration.',
        },
        {
          es: 'Pionero en flujos de trabajo con IA (agentes de IA, MCP, GitHub Copilot, OpenCode).',
          en: 'Pioneered AI-driven workflows (AI agents, MCP, GitHub Copilot, OpenCode).',
        },
      ],
      stack: ['.NET', 'C#', 'AI agents', 'MCP', 'GitHub Copilot', 'OpenCode'],
    },
  ],
  skills: [
    {
      category: { es: 'Lenguajes y frameworks', en: 'Languages & Frameworks' },
      items: [
        'C#',
        '.NET 8 / Core',
        '.NET Framework',
        'ASP.NET Web API',
        'Angular (Signals/RxJS)',
        'React',
        'PHP',
      ],
    },
    {
      category: { es: 'Bases de datos', en: 'Databases' },
      items: ['SQL Server', 'MySQL', 'PostgreSQL', 'Redis'],
    },
    {
      category: { es: 'DevOps y nube', en: 'DevOps & Cloud' },
      items: ['Docker', 'Kubernetes', 'Git (GitHub/Bitbucket)', 'CI/CD pipelines', 'AWS', 'GCP'],
    },
    {
      category: { es: 'IA y flujos de desarrollo', en: 'AI & Dev Workflows' },
      items: ['GitHub Copilot', 'OpenCode', 'Model Context Protocol (MCP)', 'AI agents'],
    },
    {
      category: { es: 'Arquitectura y pruebas', en: 'Architecture & Testing' },
      items: [
        'Microservices',
        'Clean Architecture',
        'RESTful APIs',
        'xUnit',
        'NUnit',
        'Postman',
        'Swagger',
      ],
    },
  ],
  hobbies: [
    {
      id: 'games',
      title: { es: 'Videojuegos', en: 'Video games' },
      text: {
        es: 'Crecí con los videojuegos y siguen siendo mi forma favorita de desconectarme. Estas son algunas de las sagas que más he disfrutado.',
        en: 'I grew up with video games and they are still my favorite way to unwind. These are some of the sagas I have enjoyed the most.',
      },
      favorites: ['Pokémon', 'The Legend of Zelda', 'Burnout', 'GTA', 'Guitar Hero', 'Halo'],
    },
    {
      id: 'music',
      title: { es: 'Música', en: 'Music' },
      text: {
        es: 'La música me acompaña mientras programo: de la electrónica al metal, pasando por el pop y el rap.',
        en: 'Music keeps me company while I code: from electronic to metal, through pop and rap.',
      },
      favorites: ['Daft Punk', 'David Guetta', 'Michael Jackson', 'Iron Maiden', 'Eminem'],
    },
    {
      id: 'reading',
      title: { es: 'Lectura', en: 'Reading' },
      text: {
        es: 'Disfruto las historias de terror, suspenso y la literatura latinoamericana.',
        en: 'I enjoy horror and suspense stories as well as Latin American literature.',
      },
      favorites: ['Stephen King', 'Mario Mendoza', 'Mario Benedetti'],
    },
    {
      id: 'maker',
      title: { es: 'Electrónica / Maker', en: 'Electronics / Maker' },
      text: {
        es: 'Mi formación en Ingeniería Electrónica me dejó el gusto por cacharrear con circuitos, microcontroladores y proyectos hechos a mano.',
        en: 'My Electronic Engineering background left me with a love for tinkering with circuits, microcontrollers and hands-on projects.',
      },
    },
  ],
  contact: {
    email: 'haroldypachecog@gmail.com',
    linkedin: 'https://www.linkedin.com/in/haroldypachecog/',
    github: 'https://github.com/H4P0',
  },
};
