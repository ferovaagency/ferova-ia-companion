import { describe, expect, it } from "vitest";
import { applyReview, collectOptions, parseExcluded } from "../src/lib/oracle-options";
import { historyPrompt, suggestionOutcomes } from "../src/lib/oracle-history";
import { finishedInYear, shouldAskGoal, suggestGoal } from "../src/lib/reading-goal";
import { genreLeanings, monthlyCounts, yearComparison } from "../src/lib/reading-stats";
import { SAGAS, sagaViews, sameAuthor, sameWork, type ShelfBook } from "../src/lib/sagas";
import { feelingPrompt } from "../src/lib/reader-discoveries";
import type { RecommendationOption } from "../src/types";

const shelfBook = (o: Partial<ShelfBook>): ShelfBook => ({ id: o.title ?? "x", title: "T", author: "A", status: "READ", series_name: null, series_index: null, cover_url: null, ...o });
const ext = (title: string, author: string, extra = {}) => ({ external: { title, author, ...extra }, reasoning: "Porque sí" });

describe("misma obra", () => {
  it("reconoce la edición en inglés de un libro leído en español", () => {
    expect(sameWork({ title: "The Hobbit", author: "J.R.R. Tolkien" }, { title: "El hobbit", author: "J. R. R. Tolkien" })).toBe(true);
    expect(sameWork({ title: "Fourth Wing (The Empyrean, #1)", author: "Rebecca Yarros" }, { title: "Alas de sangre", author: "Rebecca Yarros" })).toBe(true);
    expect(sameWork({ title: "Harry Potter and the Sorcerer's Stone", author: "J.K. Rowling" }, { title: "Harry Potter y la piedra filosofal", author: "Joanne K. Rowling" })).toBe(true);
    // Fuera del catálogo, por el título original que aporta el modelo.
    expect(sameWork({ title: "Cementerio de animales", author: "Stephen King", aliases: ["Pet Sematary"] }, { title: "Pet Sematary", author: "Stephen King" })).toBe(true);
  });
  it("un título con el nombre de la saga delante apunta al tomo", () => {
    expect(sameWork({ title: "La Torre Oscura: El pistolero", author: "Stephen King" }, { title: "The Gunslinger", author: "Stephen King" })).toBe(true);
    expect(sameWork({ title: "La Torre Oscura: El pistolero", author: "Stephen King" }, { title: "La Torre Oscura", author: "Stephen King" })).toBe(false);
  });
  it("no confunde libros distintos del mismo autor o de la misma saga", () => {
    const pairs: [string, string, string][] = [
      ["Dune", "Dune Messiah", "Frank Herbert"], ["Harry Potter y la cámara secreta", "Harry Potter y el cáliz de fuego", "J. K. Rowling"],
      ["Naruto (Vol. 1)", "Naruto (Vol. 2)", "Masashi Kishimoto"], ["La Torre Oscura: El pistolero", "La Torre Oscura: Mago y cristal", "Stephen King"],
      ["It", "Misery", "Stephen King"], ["Percy Jackson: El ladrón del rayo", "Percy Jackson: El mar de los monstruos", "Rick Riordan"],
    ];
    for (const [a, b, author] of pairs) expect(sameWork({ title: a, author }, { title: b, author }), `${a} / ${b}`).toBe(false);
    expect(sameWork({ title: "Eclipse", author: "Stephenie Meyer" }, { title: "Eclipse", author: "Otra Persona" })).toBe(false);
  });
  it("compara autores con iniciales, orden invertido y coautorías", () => {
    expect(sameAuthor("King, Stephen", "Stephen King")).toBe(true);
    expect(sameAuthor("Good Omens Terry Pratchett & Neil Gaiman".slice(11), "Neil Gaiman")).toBe(true);
    expect(sameAuthor("Joe Hill", "Stephen King")).toBe(false);
    expect(sameAuthor("", "Stephen King")).toBe(false);
  });
  it("cada tomo del catálogo se reconoce solo a sí mismo", () => {
    for (const saga of SAGAS) saga.books.forEach((a, i) => saga.books.forEach((b, j) => {
      if (i !== j) expect(sameWork({ title: a.title, author: saga.author }, { title: b.original ?? b.title, author: saga.author }), `${a.title} / ${b.title}`).toBe(false);
    }));
  });
});

describe("opciones del Oráculo", () => {
  const read = [shelfBook({ title: "Alas de sangre", author: "Rebecca Yarros" })];
  it("descarta lo leído en otro idioma y lo ya propuesto", () => {
    const selected: RecommendationOption[] = [];
    const repeated = collectOptions([ext("Fourth Wing", "Rebecca Yarros"), ext("Circe", "Madeline Miller"), ext("Circe", "Madeline Miller"), ext("Piranesi", "Susanna Clarke")], read, selected, parseExcluded(["Piranesi · Susanna Clarke"]));
    expect(selected.map((o) => o.external?.title)).toEqual(["Circe"]);
    expect(repeated).toHaveLength(3);
  });
  it("tampoco ofrece un pendiente si ya leyó esa obra en otra edición", () => {
    const shelf = [...read, shelfBook({ id: "8a6f5f0a-7b1c-4a53-9d7f-000000000001", title: "Fourth Wing", author: "Rebecca Yarros", status: "TBR" })];
    const selected: RecommendationOption[] = [];
    collectOptions([{ bookId: shelf[1].id, reasoning: "x" }], shelf, selected);
    expect(selected).toHaveLength(0);
  });
  it("acepta el tomo siguiente aunque la saga esté escrita en otro idioma", () => {
    const shelf = [shelfBook({ title: "Alas de sangre", author: "Rebecca Yarros", series_name: "Empíreo", series_index: 1 })];
    const selected: RecommendationOption[] = [];
    collectOptions([ext("Alas de hierro", "Rebecca Yarros", { series_name: "The Empyrean", series_index: 2 })], shelf, selected);
    expect(selected).toHaveLength(1);
  });
  it("la revisión quita la opción insensible y una respuesta rota no quita nada", () => {
    const selected = [ext("Cementerio de animales", "Stephen King"), ext("Circe", "Madeline Miller")] as RecommendationOption[];
    expect(applyReview({ nada: true }, selected, [])).toEqual([]);
    expect(selected).toHaveLength(2);
    const out = applyReview({ reject: [{ index: 0, reason: "muerte de mascotas" }] }, selected, []);
    expect(out[0].work.title).toBe("Cementerio de animales");
    expect(selected.map((o) => o.external?.title)).toEqual(["Circe"]);
  });
  it("sin elegir sensación no inventa una preferencia", () => {
    expect(feelingPrompt({})).not.toContain("Hoy quiere");
    expect(feelingPrompt({}, "different")).toContain("algo emocionalmente diferente");
  });
});

describe("qué pasó con cada sugerencia", () => {
  const at = (day: number, h = 10) => new Date(Date.UTC(2026, 10, day, h)).toISOString();
  const s = (created_at: string, title: string, author: string) => ({ created_at, options: [{ title, author }] });
  const book = (title: string, author: string, started: string | null) => ({ title, author, genre: "Fantasía", started_reading_at: started });
  it("distingue seguirla, guardarla, elegir por su cuenta y pedir otras", () => {
    const rows = suggestionOutcomes(
      [s(at(1), "The Hobbit", "J. R. R. Tolkien"), s(at(5), "Circe", "Madeline Miller"), s(at(10), "Dune", "Frank Herbert"), s(at(20), "It", "Stephen King"), s(at(20, 10.1), "Emma", "Jane Austen")],
      [book("El hobbit", "J. R. R. Tolkien", at(2)), book("Alas de sangre", "Rebecca Yarros", at(11)), book("Antes", "Nadie", at(0))],
      [{ title: "Circe", author: "Madeline Miller", created_at: at(5, 11) }],
    );
    expect(rows.map((r) => r.outcome.kind)).toEqual(["followed", "saved", "own", "retried", "undecided"]);
    const text = historyPrompt(rows);
    expect(text).toContain("SIGUIÓ la sugerencia y empezó «El hobbit»");
    expect(text).toContain("empezó por su cuenta «Alas de sangre»");
    expect(text.split("\n")[0]).toContain("Emma");
  });
});

describe("meta y estadísticas", () => {
  const done = (y: number, m: number, d = 15) => ({ book_id: `${y}-${m}-${d}`, finished_at: new Date(y, m - 1, d, 12).toISOString() });
  it("sugiere según el año anterior", () => {
    expect(suggestGoal(30, 24)).toBe(33);
    expect(suggestGoal(24, 24)).toBe(26);
    expect(suggestGoal(10, 24)).toBe(17);
    expect(suggestGoal(0, 24)).toBe(24);
    expect(suggestGoal(0, null)).toBe(12);
    expect(suggestGoal(3, 3)).toBe(4);
  });
  it("pregunta una vez por año y no a quien acaba de llegar", () => {
    expect(shouldAskGoal({ year: 2027, goals: [{ year: 2026, goal: 24 }], since: null })).toBe(true);
    expect(shouldAskGoal({ year: 2027, goals: [{ year: 2026, goal: 24 }, { year: 2027, goal: 30 }], since: null })).toBe(false);
    expect(shouldAskGoal({ year: 2027, goals: [], since: "2027-03-01T12:00:00Z" })).toBe(false);
  });
  it("cuenta por mes y compara el mismo tramo del año", () => {
    const list = [done(2026, 1), done(2026, 1, 20), done(2026, 3), done(2025, 1), done(2025, 11), { book_id: "x", finished_at: null }];
    expect(monthlyCounts(list, 2026).slice(0, 3)).toEqual([2, 0, 1]);
    expect(finishedInYear(list, 2025)).toBe(2);
    expect(yearComparison(list, 2026, "2026-03-31")).toEqual({ current: 3, previous: 1, partial: true });
    expect(yearComparison(list, 2025, "2026-03-31")).toEqual({ current: 2, previous: 0, partial: false });
  });
  it("agrupa géneros escritos de formas distintas", () => {
    const b = (id: string, genre: string, user_rating: number | null = null) => ({ id, genre, user_rating, status: "READ" as const });
    const out = genreLeanings([b("1", "Fantasy", 5), b("2", "Fantasía épica", 4), b("3", "Science Fiction"), b("4", "General"), b("5", "Ciencia ficción")], [], null);
    expect(out.rows.map((r) => [r.genre, r.count])).toEqual([["Ciencia ficción", 2], ["Fantasía", 2]]);
    expect(out.rows[1].stars).toBe(4.5);
    expect(out.unknown).toBe(1);
  });
});

describe("sagas", () => {
  it("coloca los libros guardados y señala el siguiente", () => {
    const { mine: groups, popular, loose } = sagaViews([
      shelfBook({ title: "The Final Empire", author: "Brandon Sanderson", series_name: "Mistborn", series_index: 1 }),
      shelfBook({ title: "Bajo la misma estrella", author: "John Green", series_name: "Saga rara", series_index: 1, status: "TBR" }),
    ], []);
    const mine = groups.flatMap((g) => g.sagas);
    // La otra saga del Cosmere se muestra al lado; un tomo suelto sin confirmar no crea una saga.
    expect(mine.map((s) => s.name)).toEqual(["Nacidos de la Bruma", "El archivo de las tormentas"]);
    expect(groups).toHaveLength(1);
    expect(groups[0].name).toBe("Cosmere");
    expect(loose.map((b) => b.title)).toEqual(["Bajo la misma estrella"]);
    expect(mine[0]).toMatchObject({ read: 1, total: 7, next: { n: 2 } });
    expect(popular.flatMap((g) => g.sagas).some((s) => s.id === "nacidos-bruma")).toBe(false);
  });
  it("una saga buscada reemplaza al grupo incompleto de la estantería", () => {
    const { mine } = sagaViews([shelfBook({ title: "Rito", author: "T. Pratchett", series_name: "Mundodisco", series_index: 3 })],
      [{ id: "s", name: "Mundodisco", author: "Terry Pratchett", books: [{ n: 1, title: "El color de la magia" }, { n: 3, title: "Ritos iguales" }] }]);
    expect(mine).toHaveLength(1);
    expect(mine[0].sagas[0].volumes[1].shelf?.title).toBe("Rito");
  });
  it("un libro independiente no aparece y dos ediciones no forman una saga", () => {
    const { mine, loose } = sagaViews([
      shelfBook({ id: "a", title: "Rayuela", author: "Julio Cortázar" }),
      shelfBook({ id: "b", title: "Cree en ti", author: "Rut Nieves", series_name: "Cree en ti", series_index: 1 }),
      shelfBook({ id: "c", title: "Cree en ti (Bolsillo)", author: "Rut Nieves", series_name: "Cree en ti", series_index: 1 }),
    ], []);
    expect(mine).toEqual([]);
    expect(loose).toHaveLength(1);
  });
  it("une nombres escritos distinto y relaciona las sagas de un mismo universo", () => {
    const clare = (id: string, title: string, series_name: string, series_index: number) => shelfBook({ id, title, author: "Cassandra Clare", series_name, series_index });
    const { mine, loose } = sagaViews([
      clare("1", "Cazadores de sombras: Ciudad de hueso", "Cazadores de sombras", 1),
      clare("6", "Cazadores de sombras: Ciudad del fuego celestial", "Cazadores de sombras (The Mortal Instruments)", 6),
      clare("o", "Ángel mecánico", "Cazadores de sombras: Los orígenes", 1),
    ], []);
    expect(loose).toEqual([]);
    expect(mine).toHaveLength(1);
    expect(mine[0].sagas.map((s) => s.owned)).toEqual([2, 1, 0, 0]);
    const other = sagaViews([
      shelfBook({ id: "1", title: "Uno", author: "Ana Ruiz", series_name: "Mareas", series_index: 1 }), shelfBook({ id: "2", title: "Dos", author: "Ana Ruiz", series_name: "Saga Mareas", series_index: 2 }),
      shelfBook({ id: "3", title: "Tres", author: "Ana Ruiz", series_name: "Mareas: El origen", series_index: 1 }), shelfBook({ id: "4", title: "Cuatro", author: "Ana Ruiz", series_name: "Mareas: El origen", series_index: 2 }),
      shelfBook({ id: "5", title: "Cinco", author: "Luis Paz", series_name: "Mareas", series_index: 3 }),
    ], []);
    expect(other.mine).toHaveLength(1);
    expect(other.mine[0].sagas).toHaveLength(2);
    expect(other.loose.map((b) => b.title)).toEqual(["Cinco"]);
  });
  it("el título manda sobre un número de tomo equivocado", () => {
    const { mine } = sagaViews([
      shelfBook({ id: "p", title: "El precio a pagar", author: "Rachel Reid", series_name: "Game Changers", series_index: 1 }),
    ], []);
    expect(mine[0].sagas[0].volumes.filter((v) => v.shelf).map((v) => v.n)).toEqual([3]);
  });
});
