// Copia de src/lib/sagas.ts. No editar aquí: cambia el original y ejecuta «npm run compartido».
import type { Book } from "./types";

/** Tomo de una saga. `n` es el número del tomo; sin número es precuela, relato o novela corta. */
export type SagaBook = { n?: number; title: string; original?: string; alt?: string; note?: string; verified?: boolean };
export type Saga = { id: string; name: string; aliases: string[]; author: string; universe?: string; note?: string; books: SagaBook[] };

const v = (n: number, title: string, original?: string): SagaBook => ({ n, title, original });
const extra = (title: string, original: string, note: string): SagaBook => ({ title, original, note });

// Orden recomendado para una primera lectura (casi siempre, el de publicación).
export const SAGAS: Saga[] = [
  { id: "harry-potter", name: "Harry Potter", aliases: [], author: "J. K. Rowling", universe: "Mundo mágico", books: [
    { ...v(1, "Harry Potter y la piedra filosofal", "Harry Potter and the Philosopher's Stone"), alt: "Harry Potter and the Sorcerer's Stone" }, v(2, "Harry Potter y la cámara secreta", "Harry Potter and the Chamber of Secrets"),
    v(3, "Harry Potter y el prisionero de Azkaban", "Harry Potter and the Prisoner of Azkaban"), v(4, "Harry Potter y el cáliz de fuego", "Harry Potter and the Goblet of Fire"),
    v(5, "Harry Potter y la Orden del Fénix", "Harry Potter and the Order of the Phoenix"), v(6, "Harry Potter y el misterio del príncipe", "Harry Potter and the Half-Blood Prince"),
    v(7, "Harry Potter y las Reliquias de la Muerte", "Harry Potter and the Deathly Hallows")] },
  { id: "tierra-media", name: "El Señor de los Anillos", aliases: ["The Lord of the Rings"], author: "J. R. R. Tolkien", universe: "Tierra Media", note: "El hobbit ocurre antes y es una buena puerta de entrada.", books: [
    extra("El hobbit", "The Hobbit", "Antes de la trilogía"), v(1, "La Comunidad del Anillo", "The Fellowship of the Ring"), v(2, "Las dos torres", "The Two Towers"), v(3, "El retorno del Rey", "The Return of the King")] },
  { id: "hielo-fuego", name: "Canción de hielo y fuego", aliases: ["A Song of Ice and Fire", "Juego de tronos"], author: "George R. R. Martin", universe: "Poniente", note: "La saga sigue abierta: faltan tomos por publicar.", books: [
    v(1, "Juego de tronos", "A Game of Thrones"), v(2, "Choque de reyes", "A Clash of Kings"), v(3, "Tormenta de espadas", "A Storm of Swords"), v(4, "Festín de cuervos", "A Feast for Crows"), v(5, "Danza de dragones", "A Dance with Dragons")] },
  { id: "juegos-hambre", name: "Los juegos del hambre", aliases: ["The Hunger Games"], author: "Suzanne Collins", universe: "Panem", note: "Las precuelas se disfrutan más después de la trilogía.", books: [
    v(1, "Los juegos del hambre", "The Hunger Games"), v(2, "En llamas", "Catching Fire"), v(3, "Sinsajo", "Mockingjay"),
    extra("Balada de pájaros cantores y serpientes", "The Ballad of Songbirds and Snakes", "Precuela"), extra("Amanecer en la cosecha", "Sunrise on the Reaping", "Precuela")] },
  { id: "asesino-reyes", name: "Crónica del asesino de reyes", aliases: ["The Kingkiller Chronicle"], author: "Patrick Rothfuss", note: "El tercer tomo no se ha publicado.", books: [
    v(1, "El nombre del viento", "The Name of the Wind"), v(2, "El temor de un hombre sabio", "The Wise Man's Fear"), extra("La música del silencio", "The Slow Regard of Silent Things", "Novela corta")] },
  { id: "nacidos-bruma", name: "Nacidos de la Bruma", aliases: ["Mistborn"], author: "Brandon Sanderson", universe: "Cosmere", note: "Los tres primeros forman la primera era; desde Aleación de ley empieza la segunda.", books: [
    v(1, "El imperio final", "The Final Empire"), v(2, "El pozo de la ascensión", "The Well of Ascension"), v(3, "El héroe de las eras", "The Hero of Ages"),
    v(4, "Aleación de ley", "The Alloy of Law"), v(5, "Sombras de identidad", "Shadows of Self"), v(6, "Brazales de duelo", "The Bands of Mourning"), v(7, "El metal perdido", "The Lost Metal")] },
  { id: "archivo-tormentas", name: "El archivo de las tormentas", aliases: ["The Stormlight Archive"], author: "Brandon Sanderson", universe: "Cosmere", books: [
    v(1, "El camino de los reyes", "The Way of Kings"), v(2, "Palabras radiantes", "Words of Radiance"), v(3, "Juramentada", "Oathbringer"), v(4, "El ritmo de la guerra", "Rhythm of War"), v(5, "Viento y verdad", "Wind and Truth")] },
  { id: "acotar", name: "Una corte de rosas y espinas", aliases: ["A Court of Thorns and Roses", "ACOTAR"], author: "Sarah J. Maas", books: [
    v(1, "Una corte de rosas y espinas", "A Court of Thorns and Roses"), v(2, "Una corte de niebla y furia", "A Court of Mist and Fury"), v(3, "Una corte de alas y ruina", "A Court of Wings and Ruin"),
    extra("Una corte de hielo y estrellas", "A Court of Frost and Starlight", "Novela corta, entre el 3 y el 4"), v(4, "Una corte de llamas plateadas", "A Court of Silver Flames")] },
  { id: "trono-cristal", name: "Trono de cristal", aliases: ["Throne of Glass"], author: "Sarah J. Maas", note: "La espada de la asesina reúne las precuelas; hay quien la lee primero.", books: [
    extra("La espada de la asesina", "The Assassin's Blade", "Precuela"), v(1, "Trono de cristal", "Throne of Glass"), v(2, "Corona de medianoche", "Crown of Midnight"), v(3, "Heredera de fuego", "Heir of Fire"),
    v(4, "Reina de sombras", "Queen of Shadows"), v(5, "Imperio de tormentas", "Empire of Storms"), v(6, "Torre del alba", "Tower of Dawn"), v(7, "Reino de cenizas", "Kingdom of Ash")] },
  { id: "empireo", name: "Empíreo", aliases: ["The Empyrean", "Empyrean"], author: "Rebecca Yarros", note: "La saga sigue abierta: faltan tomos por publicar.", books: [
    v(1, "Alas de sangre", "Fourth Wing"), v(2, "Alas de hierro", "Iron Flame"), v(3, "Alas de ónix", "Onyx Storm")] },
  { id: "percy-jackson", name: "Percy Jackson y los dioses del Olimpo", aliases: ["Percy Jackson and the Olympians", "Percy Jackson"], author: "Rick Riordan", universe: "Campamento Mestizo", books: [
    v(1, "El ladrón del rayo", "The Lightning Thief"), v(2, "El mar de los monstruos", "The Sea of Monsters"), v(3, "La maldición del titán", "The Titan's Curse"), v(4, "La batalla del laberinto", "The Battle of the Labyrinth"), v(5, "El último héroe del Olimpo", "The Last Olympian")] },
  { id: "heroes-olimpo", name: "Los héroes del Olimpo", aliases: ["The Heroes of Olympus"], author: "Rick Riordan", universe: "Campamento Mestizo", note: "Continúa después de Percy Jackson y los dioses del Olimpo.", books: [
    v(1, "El héroe perdido", "The Lost Hero"), v(2, "El hijo de Neptuno", "The Son of Neptune"), v(3, "La marca de Atenea", "The Mark of Athena"), v(4, "La casa de Hades", "The House of Hades"), v(5, "La sangre del Olimpo", "The Blood of Olympus")] },
  { id: "crepusculo", name: "Crepúsculo", aliases: ["Twilight", "The Twilight Saga"], author: "Stephenie Meyer", books: [
    v(1, "Crepúsculo", "Twilight"), v(2, "Luna nueva", "New Moon"), v(3, "Eclipse", "Eclipse"), v(4, "Amanecer", "Breaking Dawn"), extra("Sol de medianoche", "Midnight Sun", "Crepúsculo contado por Edward")] },
  { id: "narnia", name: "Las crónicas de Narnia", aliases: ["The Chronicles of Narnia"], author: "C. S. Lewis", note: "Orden de publicación. Por cronología interna, El sobrino del mago va primero.", books: [
    v(1, "El león, la bruja y el armario", "The Lion, the Witch and the Wardrobe"), v(2, "El príncipe Caspian", "Prince Caspian"), v(3, "La travesía del Viajero del Alba", "The Voyage of the Dawn Treader"), v(4, "La silla de plata", "The Silver Chair"),
    v(5, "El caballo y el muchacho", "The Horse and His Boy"), v(6, "El sobrino del mago", "The Magician's Nephew"), v(7, "La última batalla", "The Last Battle")] },
  { id: "dune", name: "Dune", aliases: ["Las crónicas de Dune", "Dune Chronicles"], author: "Frank Herbert", note: "Los seis libros escritos por Frank Herbert.", books: [
    v(1, "Dune", "Dune"), v(2, "El mesías de Dune", "Dune Messiah"), v(3, "Hijos de Dune", "Children of Dune"), v(4, "Dios emperador de Dune", "God Emperor of Dune"), v(5, "Herejes de Dune", "Heretics of Dune"), v(6, "Casa capitular Dune", "Chapterhouse: Dune")] },
  { id: "fundacion", name: "Fundación", aliases: ["Foundation"], author: "Isaac Asimov", note: "Orden de publicación. Las precuelas cuentan lo anterior y desvelan parte de la trama.", books: [
    v(1, "Fundación", "Foundation"), v(2, "Fundación e Imperio", "Foundation and Empire"), v(3, "Segunda Fundación", "Second Foundation"), v(4, "Los límites de la Fundación", "Foundation's Edge"), v(5, "Fundación y Tierra", "Foundation and Earth"),
    extra("Preludio a la Fundación", "Prelude to Foundation", "Precuela"), extra("Hacia la Fundación", "Forward the Foundation", "Precuela")] },
  { id: "geralt", name: "Geralt de Rivia", aliases: ["The Witcher", "La saga de Geralt de Rivia", "Wiedźmin"], author: "Andrzej Sapkowski", note: "Empieza por los dos libros de relatos.", books: [
    v(1, "El último deseo", "The Last Wish"), v(2, "La espada del destino", "Sword of Destiny"), v(3, "La sangre de los elfos", "Blood of Elves"), v(4, "Tiempo de odio", "Time of Contempt"),
    v(5, "Bautismo de fuego", "Baptism of Fire"), v(6, "La torre de la golondrina", "The Tower of the Swallow"), v(7, "La dama del lago", "The Lady of the Lake"), extra("Estación de tormentas", "Season of Storms", "Novela independiente")] },
  { id: "tres-cuerpos", name: "El recuerdo del pasado de la Tierra", aliases: ["El problema de los tres cuerpos", "Remembrance of Earth's Past", "Trilogía de los Tres Cuerpos"], author: "Cixin Liu", books: [
    v(1, "El problema de los tres cuerpos", "The Three-Body Problem"), v(2, "El bosque oscuro", "The Dark Forest"), v(3, "El fin de la muerte", "Death's End")] },
  { id: "torre-oscura", name: "La Torre Oscura", aliases: ["The Dark Tower"], author: "Stephen King", books: [
    v(1, "El pistolero", "The Gunslinger"), v(2, "La llegada de los tres", "The Drawing of the Three"), v(3, "Las tierras baldías", "The Waste Lands"), v(4, "Mago y cristal", "Wizard and Glass"),
    v(5, "Lobos del Calla", "Wolves of the Calla"), v(6, "Canción de Susannah", "Song of Susannah"), v(7, "La Torre Oscura", "The Dark Tower")] },
  { id: "millennium", name: "Millennium", aliases: ["Millenium"], author: "Stieg Larsson", note: "La trilogía original. Otros autores continuaron la serie después.", books: [
    v(1, "Los hombres que no amaban a las mujeres", "The Girl with the Dragon Tattoo"), v(2, "La chica que soñaba con una cerilla y un bidón de gasolina", "The Girl Who Played with Fire"), v(3, "La reina en el palacio de las corrientes de aire", "The Girl Who Kicked the Hornet's Nest")] },
  { id: "libros-olvidados", name: "El cementerio de los libros olvidados", aliases: ["The Cemetery of Forgotten Books"], author: "Carlos Ruiz Zafón", books: [
    v(1, "La sombra del viento", "The Shadow of the Wind"), v(2, "El juego del ángel", "The Angel's Game"), v(3, "El prisionero del cielo", "The Prisoner of Heaven"), v(4, "El laberinto de los espíritus", "The Labyrinth of the Spirits")] },
  { id: "baztan", name: "Trilogía del Baztán", aliases: ["Baztán", "The Baztan Trilogy"], author: "Dolores Redondo", books: [
    v(1, "El guardián invisible", "The Invisible Guardian"), v(2, "Legado en los huesos", "The Legacy of the Bones"), v(3, "Ofrenda a la tormenta", "Offering to the Storm")] },
  { id: "dos-amigas", name: "Dos amigas", aliases: ["Neapolitan Novels", "Saga napolitana"], author: "Elena Ferrante", books: [
    v(1, "La amiga estupenda", "My Brilliant Friend"), v(2, "Un mal nombre", "The Story of a New Name"), v(3, "Las deudas del cuerpo", "Those Who Leave and Those Who Stay"), v(4, "La niña perdida", "The Story of the Lost Child")] },
  { id: "pilares-tierra", name: "Los pilares de la Tierra", aliases: ["Kingsbridge"], author: "Ken Follett", universe: "Kingsbridge", books: [
    v(1, "Los pilares de la Tierra", "The Pillars of the Earth"), v(2, "Un mundo sin fin", "World Without End"), v(3, "Una columna de fuego", "A Column of Fire"), extra("Las tinieblas y el alba", "The Evening and the Morning", "Precuela")] },
  { id: "idhun", name: "Memorias de Idhún", aliases: ["The Idhun's Memories"], author: "Laura Gallego", books: [v(1, "La Resistencia"), v(2, "Tríada"), v(3, "Panteón")] },
  { id: "sombra-hueso", name: "Sombra y hueso", aliases: ["Shadow and Bone", "Grisha", "The Shadow and Bone Trilogy"], author: "Leigh Bardugo", universe: "Grishaverso", books: [
    v(1, "Sombra y hueso", "Shadow and Bone"), v(2, "Asedio y tormenta", "Siege and Storm"), v(3, "Ruina y ascenso", "Ruin and Rising")] },
  { id: "seis-cuervos", name: "Seis de cuervos", aliases: ["Six of Crows"], author: "Leigh Bardugo", universe: "Grishaverso", note: "Ocurre después de Sombra y hueso.", books: [v(1, "Seis de cuervos", "Six of Crows"), v(2, "Reino de ladrones", "Crooked Kingdom")] },
  { id: "bridgerton", name: "Los Bridgerton", aliases: ["Bridgerton", "Bridgertons"], author: "Julia Quinn", note: "Cada libro sigue a un hermano; se pueden leer sueltos.", books: [
    v(1, "El duque y yo", "The Duke and I"), v(2, "El vizconde que me amó", "The Viscount Who Loved Me"), v(3, "Te doy mi corazón", "An Offer from a Gentleman"), v(4, "Seduciendo a Mr. Bridgerton", "Romancing Mister Bridgerton"),
    v(5, "A sir Phillip, con amor", "To Sir Phillip, With Love"), v(6, "El corazón de una Bridgerton", "When He Was Wicked"), v(7, "Por un beso", "It's in His Kiss"), v(8, "Buscando esposa", "On the Way to the Wedding")] },
  { id: "culpables", name: "Culpables", aliases: ["Culpa mía"], author: "Mercedes Ron", books: [v(1, "Culpa mía"), v(2, "Culpa tuya"), v(3, "Culpa nuestra")] },
  { id: "cazadores-sombras", name: "Cazadores de sombras", aliases: ["The Mortal Instruments", "Los instrumentos mortales"], author: "Cassandra Clare", universe: "Cazadores de sombras", note: "La primera saga del universo. Planeta sugiere leer Los orígenes después del tercer tomo.", books: [
    v(1, "Ciudad de hueso", "City of Bones"), v(2, "Ciudad de ceniza", "City of Ashes"), v(3, "Ciudad de cristal", "City of Glass"), v(4, "Ciudad de los ángeles caídos", "City of Fallen Angels"), v(5, "Ciudad de las almas perdidas", "City of Lost Souls"), v(6, "Ciudad del fuego celestial", "City of Heavenly Fire")] },
  { id: "cazadores-origenes", name: "Cazadores de sombras: Los orígenes", aliases: ["The Infernal Devices", "Los orígenes"], author: "Cassandra Clare", universe: "Cazadores de sombras", note: "Precuela: ocurre en el Londres victoriano.", books: [
    v(1, "Ángel mecánico", "Clockwork Angel"), v(2, "Príncipe mecánico", "Clockwork Prince"), v(3, "Princesa mecánica", "Clockwork Princess")] },
  { id: "cazadores-renacimiento", name: "Cazadores de sombras: Renacimiento", aliases: ["The Dark Artifices", "Renacimiento"], author: "Cassandra Clare", universe: "Cazadores de sombras", note: "Ocurre después de Ciudad del fuego celestial.", books: [
    v(1, "Lady Midnight", "Lady Midnight"), v(2, "El señor de las sombras", "Lord of Shadows"), v(3, "La reina del aire y la oscuridad", "Queen of Air and Darkness")] },
  { id: "cazadores-ultimas-horas", name: "Cazadores de sombras: Las últimas horas", aliases: ["The Last Hours", "Las últimas horas"], author: "Cassandra Clare", universe: "Cazadores de sombras", note: "Sigue a la generación posterior a Los orígenes.", books: [
    v(1, "La cadena de oro", "Chain of Gold"), v(2, "La cadena de hierro", "Chain of Iron"), v(3, "La cadena de espinas", "Chain of Thorns")] },
  { id: "caraval", name: "Caraval", aliases: [], author: "Stephanie Garber", universe: "Mundo de Caraval", books: [
    v(1, "Caraval", "Caraval"), v(2, "Legendary", "Legendary"), v(3, "Finale", "Finale"), extra("Spectacular", "Spectacular", "Novela corta navideña")] },
  { id: "corazon-roto", name: "Érase una vez un corazón roto", aliases: ["Once Upon a Broken Heart"], author: "Stephanie Garber", universe: "Mundo de Caraval", note: "Se entiende sola, pero desvela partes de Caraval.", books: [
    v(1, "Érase una vez un corazón roto", "Once Upon a Broken Heart"), v(2, "La balada de nunca jamás", "The Ballad of Never After"), v(3, "Una maldición de amor verdadero", "A Curse for True Love")] },
  { id: "humo-hueso", name: "Hija de humo y hueso", aliases: ["Daughter of Smoke and Bone"], author: "Laini Taylor", books: [
    v(1, "Hija de humo y hueso", "Daughter of Smoke & Bone"), v(2, "Días de sangre y resplandor", "Days of Blood & Starlight"), v(3, "Sueños de dioses y monstruos", "Dreams of Gods & Monsters")] },
  { id: "cronicas-lunares", name: "Crónicas lunares", aliases: ["The Lunar Chronicles", "Las crónicas lunares"], author: "Marissa Meyer", books: [
    v(1, "Cinder", "Cinder"), v(2, "Scarlet", "Scarlet"), v(3, "Cress", "Cress"), v(4, "Winter", "Winter")] },
  { id: "langdon", name: "Robert Langdon", aliases: [], author: "Dan Brown", note: "Cada caso se entiende por separado.", books: [
    v(1, "Ángeles y demonios", "Angels & Demons"), v(2, "El código Da Vinci", "The Da Vinci Code"), v(3, "El símbolo perdido", "The Lost Symbol"), v(4, "Inferno", "Inferno"), v(5, "Origen", "Origin"), v(6, "El último secreto", "The Secret of Secrets")] },
  { id: "todo-por-el-juego", name: "Todo por el juego", aliases: ["All for the Game"], author: "Nora Sakavic", note: "La trilogía original.", books: [
    v(1, "La madriguera del zorro", "The Foxhole Court"), v(2, "El rey cuervo", "The Raven King"), v(3, "La guardia del rey", "The King's Men")] },
  { id: "game-changers", name: "Game Changers", aliases: [], author: "Rachel Reid", note: "Heated Rivalry y The Long Game siguen a la misma pareja.", books: [
    v(1, "Cambiar el juego", "Game Changer"), v(2, "Más que rivales", "Heated Rivalry"), v(3, "El precio a pagar", "Tough Guy"), v(4, "Common Goal", "Common Goal"), v(5, "Modelo a seguir", "Role Model"), v(6, "The Long Game", "The Long Game")] },
  { id: "empleada", name: "La empleada", aliases: ["La asistenta", "The Housemaid"], author: "Freida McFadden", note: "En España se publica como La asistenta.", books: [
    { ...v(1, "La empleada", "The Housemaid"), alt: "La asistenta" }, { ...v(2, "El secreto de la empleada", "The Housemaid's Secret"), alt: "El secreto de la asistenta" }, extra("La boda de la empleada", "The Housemaid's Wedding", "Relato, entre el segundo y el tercero"), { ...v(3, "La empleada te vigila", "The Housemaid Is Watching"), alt: "La asistenta te vigila" }] },
  { id: "virtudes-estoicas", name: "Las cuatro virtudes estoicas", aliases: ["Las 4 virtudes estoicas", "Las cuatro virtudes cardinales", "Virtudes cardinales", "The Stoic Virtues"], author: "Ryan Holiday", note: "Ensayos independientes; se pueden leer sueltos.", books: [
    v(1, "La llamada del coraje", "Courage Is Calling"), v(2, "La disciplina marcará tu destino", "Discipline Is Destiny"), v(3, "Ser justo en un mundo injusto", "Right Thing, Right Now"), v(4, "La sabiduría es la recompensa", "Wisdom Takes Work")] },
  { id: "windy-city", name: "Windy City", aliases: ["Mile High"], author: "Liz Tomforde", note: "Cada libro sigue a una pareja distinta.", books: [
    v(1, "Rozando el cielo", "Mile High"), v(2, "Jugando fuerte", "The Right Move"), v(3, "Perdiendo el control", "Caught Up"), v(4, "Siguiendo el juego", "Play Along"), v(5, "Volviendo a empezar", "Rewind It Back")] },
  { id: "goldman", name: "Marcus Goldman", aliases: [], author: "Joël Dicker", note: "Orden de publicación.", books: [
    v(1, "La verdad sobre el caso Harry Quebert", "La Vérité sur l'affaire Harry Quebert"), v(2, "El libro de los Baltimore", "Le Livre des Baltimore"), v(3, "El caso Alaska Sanders", "L'Affaire Alaska Sanders")] },
  { id: "aristoteles-dante", name: "Aristóteles y Dante", aliases: ["Aristotle and Dante"], author: "Benjamin Alire Sáenz", books: [
    v(1, "Aristóteles y Dante descubren los secretos del universo", "Aristotle and Dante Discover the Secrets of the Universe"), v(2, "Aristóteles y Dante se sumergen en las aguas del mundo", "Aristotle and Dante Dive into the Waters of the World")] },
  { id: "lupin", name: "Arsenio Lupin", aliases: ["Arsène Lupin"], author: "Maurice Leblanc", note: "Las cinco primeras; hay más aventuras después.", books: [
    v(1, "Arsenio Lupin, caballero ladrón", "Arsène Lupin, gentleman-cambrioleur"), v(2, "Arsenio Lupin contra Herlock Sholmes", "Arsène Lupin contre Herlock Sholmès"), v(3, "La aguja hueca", "L'Aiguille creuse"), v(4, "813", "813"), v(5, "El tapón de cristal", "Le Bouchon de cristal")] },
  { id: "deja-que-ocurra", name: "Deja que ocurra", aliases: [], author: "Alice Kellen", books: [v(1, "Todo lo que nunca fuimos"), v(2, "Todo lo que somos juntos")] },
  { id: "enfrentados", name: "Enfrentados", aliases: [], author: "Mercedes Ron", books: [v(1, "Marfil"), v(2, "Ébano")] },
];

export const key = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

type TitleKeys = { full: string[]; loose: string[] };
/**
 * Claves para comparar títulos. `full` es el título; `loose`, sus partes («Título: subtítulo», «Título (edición)»).
 * Dos partes sueltas no bastan para decir que son el mismo libro: «Naruto (1)» no es «Naruto (2)».
 */
export function titleKeys(title: string): TitleKeys {
  const plain = title.replace(/\s*[([][^)\]]*[)\]]\s*$/, "");
  const number = title.slice(plain.length).match(/\d+/)?.[0];
  const variants = (parts: string[]) => [...new Set(parts.map(key).filter(Boolean).flatMap((k) => [k, k.replace(/^(?:the|an?|el|la|los|las|una?) (?=\S)/, "")]))];
  const parts = plain.split(/\s*:\s+|\s+[–—-]\s+/);
  return {
    full: variants([title, ...(number ? [`${plain} ${number}`] : [])]),
    loose: variants([...(plain !== title ? [plain] : []), ...(parts.length > 1 ? parts : [])]).filter((k) => k.length > 3),
  };
}
const sameTitle = (a: TitleKeys, b: TitleKeys) =>
  a.full.some((k) => b.full.includes(k) || b.loose.includes(k)) || a.loose.some((k) => b.full.includes(k));

/** Mismo autor aunque una edición abrevie el nombre: «J.K. Rowling» y «Joanne K. Rowling». */
export function sameAuthor(a: string, b: string): boolean {
  const people = (s: string) => s.split(/\s*(?:,(?!\s*(?:jr|sr)\b)|;|&|\by\b|\band\b)\s*/i).map(key).filter(Boolean);
  const one = (x: string, y: string) => {
    if (x === y) return true;
    const X = x.split(" "), Y = y.split(" ");
    if (X[0][0] !== Y[0][0]) return X.length > 1 && X.length === Y.length && [...X].sort().join() === [...Y].sort().join();
    return X.at(-1) === Y.at(-1) && (X.length === 1) === (Y.length === 1);
  };
  // «King, Stephen» llega como dos trozos: se compara también el nombre completo reordenado.
  const flip = (s: string) => { const m = s.match(/^([^,]+),\s*([^,]+)$/); return m ? key(`${m[2]} ${m[1]}`) : ""; };
  const A = [...people(a), flip(a)].filter(Boolean), B = [...people(b), flip(b)].filter(Boolean);
  return A.some((x) => B.some((y) => one(x, y)));
}

export type Work = { title: string; author: string; aliases?: (string | null | undefined)[] };
const names = (w: Work) => [w.title, ...(w.aliases ?? [])].filter((t): t is string => Boolean(t));

const bookNames = (b: SagaBook) => [b.title, b.original, b.alt].filter((t): t is string => Boolean(t)).map(titleKeys);

/** Obra del catálogo de sagas, en español o en su idioma original. */
export function catalogVolume(work: Work): { saga: Saga; book: SagaBook; index: number } | null {
  const keys = names(work).map(titleKeys);
  let loose: { saga: Saga; book: SagaBook; index: number } | null = null;
  for (const saga of SAGAS) {
    if (!sameAuthor(work.author, saga.author)) continue;
    const sagaNames = [saga.name, ...saga.aliases].map(key);
    for (const [index, book] of saga.books.entries()) {
      const own = bookNames(book);
      if (own.some((n) => keys.some((k) => k.full.some((f) => n.full.includes(f))))) return { saga, book, index };
      // «La Torre Oscura: El pistolero» nombra la saga y el tomo: manda el tomo.
      const named = own.some((n) => n.full.some((f) => sagaNames.includes(f)));
      if (own.some((n) => keys.some((k) => sameTitle(k, n))) && (!loose || !named)) loose = { saga, book, index };
    }
  }
  return loose;
}

/** La misma obra, aunque sea otra edición o esté traducida. */
export function sameWork(a: Work, b: Work): boolean {
  if (!sameAuthor(a.author, b.author)) return false;
  // Si el catálogo conoce las dos, decide él: «Casa capitular Dune» no es «Dune».
  const x = catalogVolume(a), y = x && catalogVolume(b);
  if (x && y) return x.saga.id === y.saga.id && x.index === y.index;
  const B = names(b).map(titleKeys);
  return names(a).map(titleKeys).some((k) => B.some((n) => sameTitle(k, n)));
}

/** «Cazadores de sombras (The Mortal Instruments)», «Saga Cazadores de sombras»: el mismo nombre. */
const seriesName = (name: string) => key(name.replace(/\s*[([][^)\]]*[)\]]/g, " ") || name)
  .replace(/^(?:(?:la|the) )?(?:saga|serie|series|trilogia|bilogia) (?:de |del )?(?=\S)/, "").replace(/^(?:el|la|los|las|the) (?=\S)/, "");

/** Nombre único de la saga en cualquier idioma, para comparar volúmenes. */
export function seriesKey(name: string, author?: string): string {
  const k = seriesName(name);
  const saga = SAGAS.find((s) => [s.name, ...s.aliases].some((n) => seriesName(n) === k) && (!author || sameAuthor(author, s.author)));
  return saga ? `#${saga.id}` : k;
}

export type ShelfBook = Pick<Book, "id" | "title" | "author" | "status" | "series_name" | "series_index" | "cover_url">;
export type SagaView = Saga & { volumes: (SagaBook & { shelf?: ShelfBook })[]; source: "catalog" | "shelf" | "search"; shelfIds: string[]; read: number; owned: number; total: number; next?: SagaBook & { shelf?: ShelfBook } };

const byRead = (x: ShelfBook, y: ShelfBook) => Number(y.status === "READ") - Number(x.status === "READ");
function view(saga: Saga, source: SagaView["source"], shelf: ShelfBook[], linked: ShelfBook[] = []): SagaView {
  const used = new Set<string>();
  // Primero mandan los títulos; el número guardado solo ayuda con lo que quede sin colocar.
  const byTitle = saga.books.map((b) => {
    const match = shelf.filter((s) => !used.has(s.id) && sameWork(s, { title: b.title, author: saga.author || s.author, aliases: [b.original, b.alt] })).sort(byRead);
    // Otra edición del mismo tomo no cuenta dos veces.
    for (const s of match) used.add(s.id);
    return match;
  });
  const volumes = saga.books.map((b, i) => {
    const found = byTitle[i][0] ?? linked.filter((s) => !used.has(s.id) && b.n !== undefined && s.series_index === b.n).sort(byRead)[0];
    if (found) used.add(found.id);
    return { ...b, shelf: found };
  });
  const main = volumes.filter((b) => b.n !== undefined);
  const counted = main.length ? main : volumes;
  return { ...saga, source, volumes, shelfIds: [...used], total: counted.length, read: counted.filter((b) => b.shelf?.status === "READ").length, owned: volumes.filter((b) => b.shelf).length, next: counted.find((b) => b.shelf?.status !== "READ") };
}

export type FoundSaga = { id: string; name: string; author: string; books: SagaBook[] };

/** Sagas emparentadas, en su orden de lectura. `name` falta cuando la saga va sola. */
export type SagaGroup = { id: string; name?: string; sagas: SagaView[] };

function related(sagas: SagaView[]): SagaGroup[] {
  const groups = new Map<string, SagaGroup>();
  for (const s of sagas) {
    // Fuera del catálogo, «Nombre: Subtítulo» del mismo autor pertenece a «Nombre».
    const base = s.name.split(/\s*:\s+|\.\s+/)[0];
    const parent = s.universe ? undefined : sagas.find((o) => sameAuthor(o.author, s.author) && seriesName(o.universe ?? o.name.split(/\s*:\s+|\.\s+/)[0]) === seriesName(base));
    const name = s.universe ?? parent?.universe ?? base;
    const id = s.universe || parent ? `${key(name)}|${key((parent ?? s).author)}` : s.id;
    const group = groups.get(id) ?? { id, name, sagas: [] };
    group.sagas.push(s);
    groups.set(id, group);
  }
  return [...groups.values()].map((g) => (g.sagas.length > 1 ? g : { ...g, name: undefined }))
    .sort((a, b) => (a.name ?? a.sagas[0].name).localeCompare(b.name ?? b.sagas[0].name, "es"));
}

/**
 * Sagas de la persona, agrupadas por universo. Un solo libro con nombre de saga que nadie ha confirmado
 * no es una saga: va a `loose` para que la persona la busque o la descarte.
 */
export function sagaViews(shelf: ShelfBook[], found: FoundSaga[]): { mine: SagaGroup[]; popular: SagaGroup[]; loose: ShelfBook[] } {
  const catalog = SAGAS.map((saga) => view(saga, "catalog", shelf, shelf.filter((b) => b.series_name && seriesKey(b.series_name, b.author) === `#${saga.id}`)));
  const searched = found.filter((f) => !seriesKey(f.name, f.author).startsWith("#")).map((f) =>
    view({ ...f, aliases: [] }, "search", shelf, shelf.filter((b) => b.series_name && seriesKey(b.series_name) === seriesKey(f.name) && (!f.author || sameAuthor(b.author, f.author)))));
  const covered = new Set([...catalog, ...searched].flatMap((s) => s.shelfIds));
  const known = new Set(searched.map((s) => seriesKey(s.name)));
  const groups: { k: string; books: ShelfBook[] }[] = [];
  for (const b of shelf) {
    if (!b.series_name || covered.has(b.id)) continue;
    const k = seriesKey(b.series_name, b.author);
    if (k.startsWith("#") || known.has(k)) continue;
    const group = groups.find((g) => g.k === k && sameAuthor(g.books[0].author, b.author));
    if (group) group.books.push(b); else groups.push({ k, books: [b] });
  }
  const own: SagaView[] = [], loose: ShelfBook[] = [];
  for (const { k, books } of groups) {
    const works = [...books].sort(byRead).filter((b, i, all) => all.findIndex((o) => sameWork(o, b)) === i);
    if (works.length < 2) { loose.push(works[0]); continue; }
    const volumes = works.sort((a, b) => (a.series_index ?? 999) - (b.series_index ?? 999)).map((b) => ({ n: b.series_index || undefined, title: b.title, shelf: b }));
    own.push({ id: `shelf-${k}-${key(works[0].author)}`, name: works[0].series_name!, aliases: [], author: works[0].author, books: volumes, volumes, source: "shelf", shelfIds: books.map((b) => b.id), total: volumes.length, owned: volumes.length, read: volumes.filter((b) => b.shelf.status === "READ").length, next: volumes.find((b) => b.shelf.status !== "READ") });
  }
  // Si tienes una saga de un universo, sus hermanas se ven a su lado aunque no las hayas empezado.
  const universes = new Set(catalog.filter((s) => s.owned && s.universe).map((s) => s.universe));
  const isMine = (s: SagaView) => s.owned > 0 || universes.has(s.universe);
  return {
    mine: related([...catalog.filter(isMine), ...searched, ...own]),
    popular: related(catalog.filter((s) => !isMine(s))),
    loose: loose.sort((a, b) => a.title.localeCompare(b.title, "es")),
  };
}

export function matchesSaga(saga: SagaView, query: string) {
  const q = key(query);
  return !q || [saga.name, saga.author, saga.universe ?? "", ...saga.aliases, ...saga.books.flatMap((b) => [b.title, b.original ?? ""])].some((t) => key(t).includes(q));
}
