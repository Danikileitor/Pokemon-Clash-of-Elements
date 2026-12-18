import { LEGAL } from '@/legal/config';

export type Lang = 'es' | 'en';
export type DocKind = 'privacy' | 'terms';

export interface Section {
  heading: string;
  paragraphs?: string[];
  list?: string[];
  /** Párrafos que van después de la lista. */
  after?: string[];
}

export interface LegalDoc {
  title: string;
  updatedLabel: string;
  intro: string;
  sections: Section[];
}

const { siteName, ownerName, contactEmail, minAge } = LEGAL;

// ---------------------------------------------------------------------------------------------
// Política de privacidad
// ---------------------------------------------------------------------------------------------

const privacyEs: LegalDoc = {
  title: 'Política de privacidad',
  updatedLabel: 'Última actualización',
  intro:
    `Esta política explica qué datos personales trata ${siteName} (en adelante, «el juego»), para qué los usa y qué derechos tienes. ` +
    'El juego es un proyecto de fans, gratuito y sin ánimo de lucro.',
  sections: [
    {
      heading: '1. Responsable del tratamiento',
      paragraphs: [
        `${ownerName}. Contacto para cualquier asunto de privacidad: ${contactEmail}.`,
      ],
    },
    {
      heading: '2. Datos que tratamos',
      list: [
        'Cuenta: correo electrónico, contraseña y nombre de usuario. La contraseña se guarda cifrada (con hash) por el sistema de autenticación; nosotros no podemos verla.',
        'Si inicias sesión con Google: tu correo electrónico y los datos básicos de perfil que Google comparta (nombre y foto). Se guardan en el sistema de autenticación; el juego no los muestra.',
        'Datos de juego: tu nombre de entrenador, el Pokémon inicial que elijas, tu equipo y tu progreso.',
        'Estadísticas de juego: contadores asociados a tu cuenta (tiempo jugado, sesiones, combates ganados y perdidos, Pokémon derrotados, objetos usados, esquirlas ganadas y gastadas, capítulos completados y similares). Solo las consulta la persona que administra el juego.',
        'Datos técnicos: dirección IP, tipo de navegador y registros del servidor, que generan los proveedores de alojamiento y base de datos al servir la web y al conectarse a ella, y los tokens de sesión necesarios para mantenerte conectado.',
      ],
      after: [
        'No pedimos datos sensibles, ubicación, contactos ni acceso a ningún otro dato de tu cuenta de Google.',
      ],
    },
    {
      heading: '3. Para qué los usamos y base jurídica',
      list: [
        'Crear y gestionar tu cuenta, comprobar que tu nombre de usuario es único, guardar tu partida y permitirte retomarla: es necesario para prestarte el servicio (art. 6.1.b del RGPD).',
        'Mantener la seguridad del juego y prevenir abusos o fraudes: interés legítimo (art. 6.1.f del RGPD).',
        'Conocer cómo se juega (estadísticas de juego) para equilibrar y mejorar el juego: interés legítimo (art. 6.1.f del RGPD). No se usan para publicidad ni para decidir nada sobre ti.',
        'Cumplir las obligaciones legales que nos sean aplicables (art. 6.1.c del RGPD).',
      ],
      after: [
        'No usamos tus datos para publicidad, no elaboramos perfiles comerciales, no tomamos decisiones automatizadas sobre ti y no vendemos tus datos.',
      ],
    },
    {
      heading: '4. Datos obtenidos de Google',
      paragraphs: [
        'Si eliges «Continuar con Google», solicitamos únicamente los permisos básicos de identidad (OpenID, correo electrónico y perfil básico). Los usamos solo para crear tu cuenta e iniciar tu sesión. No accedemos a tu Gmail, Drive, contactos, calendario ni a ningún otro servicio de Google.',
        'El uso y la transferencia a cualquier otra aplicación de la información recibida de las API de Google se ajustará a la Política de datos de usuario de los servicios de API de Google (Google API Services User Data Policy), incluidos los requisitos de uso limitado (Limited Use).',
        'No transferimos esos datos a terceros salvo que sea necesario para prestar el servicio (por ejemplo, al proveedor que aloja la base de datos), para cumplir la ley o como parte de una fusión o venta del proyecto con previo aviso. No los usamos para publicidad ni los vendemos, y ninguna persona los lee salvo que lo autorices, sea necesario por seguridad o lo exija la ley.',
      ],
    },
    {
      heading: '5. Con quién compartimos los datos (encargados del tratamiento)',
      list: [
        'Supabase: autenticación y base de datos (el proyecto está alojado en la Unión Europea, Irlanda).',
        'Netlify: alojamiento de la web.',
        'Google: solo si eliges iniciar sesión con Google.',
        'GitHub: las imágenes y animaciones de los Pokémon se descargan desde el repositorio público de SpriteCollab alojado en GitHub; al hacerlo, GitHub puede recibir tu dirección IP como en cualquier descarga web.',
      ],
      after: [
        'Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo; en ese caso se apoyan en garantías adecuadas, como las cláusulas contractuales tipo de la Comisión Europea. No cedemos tus datos a nadie más.',
      ],
    },
    {
      heading: '6. Cookies y almacenamiento local',
      paragraphs: [
        'El juego solo usa almacenamiento técnico imprescindible en tu navegador: la sesión (para que no tengas que identificarte en cada visita) y una marca temporal que recuerda que querías jugar al volver de Google. No usamos cookies ni herramientas de analítica, publicidad o seguimiento, por lo que no mostramos un banner de cookies.',
      ],
    },
    {
      heading: '7. Cuánto tiempo conservamos los datos',
      paragraphs: [
        'Conservamos los datos de tu cuenta y de tu partida mientras mantengas tu cuenta. Si nos pides que la eliminemos, borraremos tu cuenta, tu perfil, tus partidas y tus estadísticas de juego, salvo lo que debamos conservar por obligación legal. Los registros técnicos los conservan los proveedores según sus propias políticas.',
      ],
    },
    {
      heading: '8. Tus derechos',
      paragraphs: [
        `Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad escribiendo a ${contactEmail}. Para pedir el borrado de tu cuenta, escribe desde el correo con el que te registraste e indica tu nombre de usuario. Responderemos en el plazo legal (un mes como máximo).`,
        'Si consideras que tus datos no se tratan correctamente, puedes presentar una reclamación ante la Agencia Española de Protección de Datos (www.aepd.es) o ante la autoridad de control de tu país.',
      ],
    },
    {
      heading: '9. Seguridad',
      paragraphs: [
        'Usamos conexiones cifradas (HTTPS), guardamos las contraseñas cifradas con hash y aplicamos reglas de seguridad por filas en la base de datos para que cada jugador solo pueda acceder a sus propios datos. Ningún sistema es completamente infalible, pero trabajamos para proteger tu información.',
      ],
    },
    {
      heading: '10. Menores',
      paragraphs: [
        `El juego no está dirigido a menores de ${minAge} años y no deben crear una cuenta sin la autorización de sus padres o tutores. Si descubrimos que se ha creado una cuenta incumpliendo este requisito, la eliminaremos.`,
      ],
    },
    {
      heading: '11. Cambios en esta política',
      paragraphs: [
        'Podemos actualizar esta política, por ejemplo si el juego incorpora nuevas funciones. Publicaremos aquí la versión vigente con su fecha de actualización; si el cambio es importante, te lo comunicaremos en el propio juego.',
      ],
    },
  ],
};

const privacyEn: LegalDoc = {
  title: 'Privacy Policy',
  updatedLabel: 'Last updated',
  intro:
    `This policy explains what personal data ${siteName} (the “game”) processes, what it is used for, and what rights you have. ` +
    'The game is a free, non-profit fan project.',
  sections: [
    {
      heading: '1. Data controller',
      paragraphs: [`${ownerName}. Contact for any privacy matter: ${contactEmail}.`],
    },
    {
      heading: '2. Data we process',
      list: [
        'Account: email address, password and username. The password is stored hashed by the authentication system; we cannot see it.',
        'If you sign in with Google: your email address and the basic profile information Google shares (name and picture). It is stored in the authentication system; the game does not display it.',
        'Game data: your trainer name, the starter Pokémon you choose, your team and your progress.',
        'Gameplay statistics: counters tied to your account (time played, sessions, battles won and lost, Pokémon defeated, items used, shards earned and spent, chapters completed and similar). Only the person who administers the game can view them.',
        'Technical data: IP address, browser type and server logs generated by our hosting and database providers when serving the website and connecting to it, plus the session tokens needed to keep you signed in.',
      ],
      after: [
        'We do not ask for sensitive data, location, contacts, or access to any other data in your Google account.',
      ],
    },
    {
      heading: '3. Purposes and legal basis',
      list: [
        'Creating and managing your account, checking that your username is unique, saving your game and letting you resume it: necessary to provide the service (Art. 6(1)(b) GDPR).',
        'Keeping the game secure and preventing abuse or fraud: legitimate interest (Art. 6(1)(f) GDPR).',
        'Understanding how the game is played (gameplay statistics) to balance and improve it: legitimate interest (Art. 6(1)(f) GDPR). They are not used for advertising or to decide anything about you.',
        'Complying with legal obligations that apply to us (Art. 6(1)(c) GDPR).',
      ],
      after: [
        'We do not use your data for advertising, build commercial profiles, make automated decisions about you, or sell your data.',
      ],
    },
    {
      heading: '4. Data obtained from Google',
      paragraphs: [
        'If you choose “Continue with Google”, we request only basic identity scopes (OpenID, email and basic profile). We use them solely to create your account and sign you in. We do not access your Gmail, Drive, contacts, calendar or any other Google service.',
        'The use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements.',
        'We do not transfer this data to third parties except as necessary to provide the service (for example, to the provider hosting the database), to comply with the law, or as part of a merger or sale of the project with prior notice. We do not use it for advertising or sell it, and no human reads it unless you give consent, it is necessary for security purposes, or the law requires it.',
      ],
    },
    {
      heading: '5. Who we share data with (processors)',
      list: [
        'Supabase: authentication and database (the project is hosted in the European Union, Ireland).',
        'Netlify: website hosting.',
        'Google: only if you choose to sign in with Google.',
        'GitHub: Pokémon images and animations are downloaded from the public SpriteCollab repository hosted on GitHub; as with any web download, GitHub may receive your IP address.',
      ],
      after: [
        'Some of these providers may process data outside the European Economic Area; in that case they rely on appropriate safeguards, such as the European Commission’s standard contractual clauses. We do not share your data with anyone else.',
      ],
    },
    {
      heading: '6. Cookies and local storage',
      paragraphs: [
        'The game only uses strictly necessary technical storage in your browser: your session (so you do not have to sign in on every visit) and a temporary flag that remembers you wanted to play when you return from Google. We do not use cookies or analytics, advertising or tracking tools, so we do not show a cookie banner.',
      ],
    },
    {
      heading: '7. Retention',
      paragraphs: [
        'We keep your account and game data for as long as your account exists. If you ask us to delete it, we will delete your account, profile, saved games and gameplay statistics, except for what we must keep to comply with the law. Technical logs are kept by our providers under their own policies.',
      ],
    },
    {
      heading: '8. Your rights',
      paragraphs: [
        `You can exercise your rights of access, rectification, erasure, objection, restriction and portability by writing to ${contactEmail}. To request deletion of your account, write from the email address you registered with and include your username. We will reply within the legal deadline (one month at most).`,
        'If you believe your data is not being handled properly, you may lodge a complaint with the Spanish Data Protection Agency (www.aepd.es) or with the supervisory authority of your country.',
      ],
    },
    {
      heading: '9. Security',
      paragraphs: [
        'We use encrypted connections (HTTPS), store passwords hashed, and apply row-level security rules in the database so each player can only access their own data. No system is completely infallible, but we work to protect your information.',
      ],
    },
    {
      heading: '10. Children',
      paragraphs: [
        `The game is not directed at children under ${minAge} and they must not create an account without the authorisation of a parent or guardian. If we find that an account was created in breach of this requirement, we will delete it.`,
      ],
    },
    {
      heading: '11. Changes to this policy',
      paragraphs: [
        'We may update this policy, for example if the game adds new features. The current version, with its update date, will be published here; for important changes we will also notify you in the game.',
      ],
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Condiciones del servicio
// ---------------------------------------------------------------------------------------------

const termsEs: LegalDoc = {
  title: 'Condiciones del servicio',
  updatedLabel: 'Última actualización',
  intro: `Estas condiciones regulan el uso de ${siteName} (en adelante, «el juego»). Al crear una cuenta o jugar, aceptas estas condiciones y la Política de privacidad.`,
  sections: [
    {
      heading: '1. Qué es el juego',
      paragraphs: [
        'El juego es un proyecto de fans, gratuito y sin ánimo de lucro, que se ofrece en fase de desarrollo. Funciones, contenidos y datos pueden cambiar, interrumpirse o eliminarse en cualquier momento.',
      ],
    },
    {
      heading: '2. Sin relación con los titulares de Pokémon',
      paragraphs: [
        'Pokémon y los nombres de Pokémon son marcas registradas de Nintendo, Creatures Inc. y GAME FREAK Inc. Este proyecto no está afiliado, patrocinado ni respaldado por ellos ni por The Pokémon Company. Los sprites y retratos proceden del proyecto comunitario SpriteCollab de PMD Collab, a cuyos autores pertenecen. Si un titular de derechos solicita la retirada de algún contenido, lo retiraremos.',
      ],
    },
    {
      heading: '3. Tu cuenta',
      list: [
        `Debes tener al menos ${minAge} años (o la autorización de tus padres o tutores).`,
        'Debes facilitar datos veraces y mantener la confidencialidad de tu contraseña. Eres responsable de lo que ocurra con tu cuenta.',
        'Tu nombre de usuario debe ser único y no puede suplantar a otras personas ni contener contenido ofensivo, ilegal o que infrinja derechos de terceros. Podemos pedirte que lo cambies.',
        'Puedes pedir el borrado de tu cuenta en cualquier momento escribiendo a ' + contactEmail + '.',
      ],
    },
    {
      heading: '4. Uso aceptable',
      paragraphs: ['Te comprometes a no:'],
      list: [
        'Intentar acceder a cuentas o datos de otras personas, ni a partes del sistema que no estén destinadas a ti.',
        'Interferir con el funcionamiento del juego, sobrecargarlo o atacarlo (por ejemplo, con automatizaciones abusivas).',
        'Aprovechar fallos para dañar el servicio o la experiencia de otras personas; si encuentras uno, te agradecemos que nos lo comuniques.',
        'Usar el juego para fines ilegales o para acosar, suplantar o engañar a otras personas.',
      ],
    },
    {
      heading: '5. Disponibilidad y partidas guardadas',
      paragraphs: [
        'Ofrecemos el juego «tal cual» y «según disponibilidad». Hacemos lo posible por conservar tus partidas, pero al ser un proyecto en desarrollo no podemos garantizar que no se pierdan o deban reiniciarse.',
      ],
    },
    {
      heading: '6. Propiedad intelectual',
      paragraphs: [
        'El código del proyecto se publica bajo la licencia GNU GPL v3 indicada en su repositorio público. Los textos, la historia y los diálogos originales del juego pertenecen a su autor. Los elementos de terceros (marcas de Pokémon, sprites, retratos, fuentes) pertenecen a sus respectivos titulares y se usan según se indica en el proyecto.',
      ],
    },
    {
      heading: '7. Suspensión y terminación',
      paragraphs: [
        'Podemos suspender o eliminar cuentas que incumplan estas condiciones, o dejar de ofrecer el juego, con o sin aviso previo cuando sea razonable hacerlo. Tú puedes dejar de usar el juego y pedir el borrado de tu cuenta cuando quieras.',
      ],
    },
    {
      heading: '8. Responsabilidad',
      paragraphs: [
        'En la medida permitida por la ley, no respondemos de daños indirectos ni de la pérdida de datos o de progreso derivados del uso del juego o de su falta de disponibilidad. Esto no limita los derechos que la ley te reconozca como consumidor ni la responsabilidad que no pueda excluirse legalmente.',
      ],
    },
    {
      heading: '9. Privacidad',
      paragraphs: ['El tratamiento de tus datos personales se describe en la Política de privacidad.'],
    },
    {
      heading: '10. Cambios en las condiciones',
      paragraphs: [
        'Podemos modificar estas condiciones. Publicaremos aquí la versión vigente con su fecha; si los cambios son importantes, te avisaremos en el juego. Si sigues usando el juego tras el cambio, lo aceptas.',
      ],
    },
    {
      heading: '11. Ley aplicable y contacto',
      paragraphs: [
        `Estas condiciones se rigen por la legislación española. Si eres consumidor, serán competentes los tribunales de tu domicilio. Para cualquier duda, escribe a ${contactEmail}.`,
      ],
    },
  ],
};

const termsEn: LegalDoc = {
  title: 'Terms of Service',
  updatedLabel: 'Last updated',
  intro: `These terms govern your use of ${siteName} (the “game”). By creating an account or playing, you accept these terms and the Privacy Policy.`,
  sections: [
    {
      heading: '1. What the game is',
      paragraphs: [
        'The game is a free, non-profit fan project offered while in development. Features, content and data may change, be interrupted or be removed at any time.',
      ],
    },
    {
      heading: '2. No affiliation with the Pokémon rights holders',
      paragraphs: [
        'Pokémon and Pokémon character names are trademarks of Nintendo, Creatures Inc. and GAME FREAK Inc. This project is not affiliated with, sponsored or endorsed by them or by The Pokémon Company. Sprites and portraits come from the community SpriteCollab project by PMD Collab and belong to their authors. If a rights holder asks us to remove any content, we will do so.',
      ],
    },
    {
      heading: '3. Your account',
      list: [
        `You must be at least ${minAge} years old (or have the authorisation of a parent or guardian).`,
        'You must provide truthful information and keep your password confidential. You are responsible for what happens under your account.',
        'Your username must be unique and must not impersonate others or contain offensive or unlawful content, or content that infringes third-party rights. We may ask you to change it.',
        'You can ask for your account to be deleted at any time by writing to ' + contactEmail + '.',
      ],
    },
    {
      heading: '4. Acceptable use',
      paragraphs: ['You agree not to:'],
      list: [
        'Try to access other people’s accounts or data, or parts of the system not intended for you.',
        'Interfere with, overload or attack the game (for example, through abusive automation).',
        'Exploit bugs to harm the service or other players’ experience; if you find one, please report it to us.',
        'Use the game for unlawful purposes or to harass, impersonate or deceive others.',
      ],
    },
    {
      heading: '5. Availability and saved games',
      paragraphs: [
        'The game is provided “as is” and “as available”. We do our best to keep your saved games, but as a project in development we cannot guarantee they will not be lost or have to be reset.',
      ],
    },
    {
      heading: '6. Intellectual property',
      paragraphs: [
        'The project’s source code is published under the GNU GPL v3 licence stated in its public repository. The game’s original text, story and dialogue belong to their author. Third-party elements (Pokémon trademarks, sprites, portraits, fonts) belong to their respective owners and are used as indicated in the project.',
      ],
    },
    {
      heading: '7. Suspension and termination',
      paragraphs: [
        'We may suspend or delete accounts that breach these terms, or stop offering the game, with or without prior notice where reasonable. You may stop using the game and ask for your account to be deleted whenever you wish.',
      ],
    },
    {
      heading: '8. Liability',
      paragraphs: [
        'To the extent permitted by law, we are not liable for indirect damages or for loss of data or progress arising from use of the game or its unavailability. This does not limit any rights you have as a consumer under the law, nor any liability that cannot legally be excluded.',
      ],
    },
    {
      heading: '9. Privacy',
      paragraphs: ['How we process your personal data is described in the Privacy Policy.'],
    },
    {
      heading: '10. Changes to the terms',
      paragraphs: [
        'We may modify these terms. The current version, with its date, will be published here; for important changes we will also notify you in the game. If you keep using the game after a change, you accept it.',
      ],
    },
    {
      heading: '11. Governing law and contact',
      paragraphs: [
        `These terms are governed by Spanish law. If you are a consumer, the courts of your place of residence will have jurisdiction. For any question, write to ${contactEmail}.`,
      ],
    },
  ],
};

const DOCS: Record<Lang, Record<DocKind, LegalDoc>> = {
  es: { privacy: privacyEs, terms: termsEs },
  en: { privacy: privacyEn, terms: termsEn },
};

export const getLegalDoc = (kind: DocKind, lang: Lang): LegalDoc => DOCS[lang][kind];
