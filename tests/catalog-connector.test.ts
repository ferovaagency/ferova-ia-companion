import { describe, it, expect } from "vitest";
import {
  isPrivateIp,
  mergeByIsbn,
  parseJsonLd,
  parseOnix,
  parseShopify,
  parseWooStore,
  robotsAllows,
  shortExcerpt,
} from "../src/lib/catalog-connector";

const ONIX = `<ONIXMessage><Product>
<ProductIdentifier><ProductIDType>15</ProductIDType><IDValue>978-958-8307-01-5</IDValue></ProductIdentifier>
<DescriptiveDetail><TitleDetail><TitleElement><TitleText>Cien años</TitleText></TitleElement></TitleDetail>
<Contributor><ContributorRole>A01</ContributorRole><PersonName>Gabo</PersonName></Contributor>
<Contributor><ContributorRole>B06</ContributorRole><PersonName>Traductor</PersonName></Contributor></DescriptiveDetail>
<CollateralDetail><TextContent><TextType>03</TextType><Text>&lt;p&gt;Larga reseña&lt;/p&gt;</Text></TextContent></CollateralDetail>
<ProductSupply><SupplyDetail><Price><PriceAmount>49900</PriceAmount></Price></SupplyDetail></ProductSupply>
</Product></ONIXMessage>`;

describe("catalog connector", () => {
  it("parses ONIX with ISBN-13, authors only and no price", () => {
    const [r] = parseOnix(ONIX);
    expect(r.isbns).toEqual(["9789588307015"]);
    expect(r.authors).toEqual(["Gabo"]);
    expect(r.excerpt).toBe("Larga reseña");
    expect(JSON.stringify(r)).not.toMatch(/49900|price/i);
  });
  it("parses short-tag ONIX", () => {
    const xml = `<product><productidentifier><b221>15</b221><b244>9789588307015</b244></productidentifier><titledetail><titleelement><b203>Corto</b203></titleelement></titledetail></product>`;
    expect(parseOnix(xml)[0].title).toBe("Corto");
  });
  it("parses WooCommerce Store API and ignores prices and invalid ISBN", () => {
    const r = parseWooStore([
      {
        name: "Libro",
        sku: "9789588307015",
        permalink: "https://t.co/l",
        short_description: "<p>Hola</p>",
        prices: { price: "100" },
        images: [{ src: "https://t.co/c.jpg" }],
      },
      { name: "Sin ISBN", sku: "ABC" },
    ]);
    expect(r).toHaveLength(1);
    expect(JSON.stringify(r)).not.toContain("100");
  });
  it("parses Shopify products.json by barcode", () => {
    const [r] = parseShopify(
      {
        products: [
          {
            title: "X",
            handle: "x",
            body_html: "<b>d</b>",
            variants: [{ barcode: "9789588307015", price: "9" }],
          },
        ],
      },
      "https://s.co",
    );
    expect(r.url).toBe("https://s.co/products/x");
    expect(r.excerpt).toBe("d");
  });
  it("parses JSON-LD Book inside @graph", () => {
    const html = `<script type="application/ld+json">{"@graph":[{"@type":"Book","name":"B","isbn":"958-8307-01-5","author":{"name":"A"},"offers":{"price":"5"}}]}</script>`;
    const [r] = parseJsonLd(html, "https://t.co/b");
    expect(r.isbns).toEqual(["9789588307015"]);
    expect(r.authors).toEqual(["A"]);
  });
  it("merges editions sharing any ISBN and never duplicates", () => {
    const merged = mergeByIsbn([
      { isbns: ["9789588307015"], title: "A", authors: [], excerpt: "", url: "https://a" },
      { isbns: ["9780306406157"], title: "B", authors: [], excerpt: "" },
      { isbns: ["9789588307015", "9780306406157"], title: "C", authors: ["Z"], excerpt: "e" },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0].title).toBe("A");
    expect(merged[0].isbns.sort()).toEqual(["9780306406157", "9789588307015"]);
    expect(merged[0].authors).toEqual(["Z"]);
  });
  it("cuts excerpts at 280 chars on a word", () => {
    const text = shortExcerpt("palabra ".repeat(100));
    expect(text.length).toBeLessThanOrEqual(280);
    expect(text.endsWith("…")).toBe(true);
  });
  it("respects robots.txt", () => {
    const robots =
      "User-agent: *\nDisallow: /private\nAllow: /private/ok\n\nUser-agent: KoaCatalogBot\nDisallow: /wp-json/\n";
    expect(robotsAllows(robots, "/wp-json/wc/store/v1/products")).toBe(false);
    expect(robotsAllows(robots, "/private")).toBe(true); // el grupo específico gana
    expect(
      robotsAllows("User-agent: *\nDisallow: /private\nAllow: /private/ok", "/private/ok"),
    ).toBe(true);
    expect(robotsAllows("User-agent: *\nDisallow: /", "/x")).toBe(false);
    expect(robotsAllows("", "/x")).toBe(true);
  });
});

describe("isPrivateIp (SSRF)", () => {
  it("blocks private, loopback, link-local, metadata and mapped addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1"]) expect(isPrivateIp(ip), ip).toBe(true);
  });
  it("allows public addresses", () => {
    for (const ip of ["8.8.8.8", "172.32.0.1", "1.1.1.1", "2606:4700:4700::1111"]) expect(isPrivateIp(ip), ip).toBe(false);
  });
});
