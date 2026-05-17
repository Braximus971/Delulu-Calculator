import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";

export interface SeoReport {
  url: string;
  score: number;
  checks: SeoCheck[];
  summary: { good: number; warning: number; error: number };
}

export interface SeoCheck {
  id: string;
  label: string;
  status: "good" | "warning" | "error";
  value: string;
  tip: string;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const url: string = body?.url ?? "";

  if (!url || !/^https?:\/\//i.test(url)) {
    return NextResponse.json({ error: "URL invalide." }, { status: 400 });
  }

  let html: string;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "SEOBoostBot/1.0 (+https://seo-boost.app)" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    html = await res.text();
  } catch {
    return NextResponse.json({ error: "Impossible de charger ce site. Vérifiez l'URL." }, { status: 422 });
  }

  const $ = cheerio.load(html);
  const checks: SeoCheck[] = [];

  // Title
  const title = $("title").first().text().trim();
  if (!title) {
    checks.push({ id: "title", label: "Balise <title>", status: "error", value: "Absente", tip: "Ajoutez une balise <title> unique et descriptive (50-60 caractères)." });
  } else if (title.length < 30 || title.length > 65) {
    checks.push({ id: "title", label: "Balise <title>", status: "warning", value: `"${title.slice(0, 60)}…" (${title.length} car.)`, tip: `La longueur idéale est entre 50 et 60 caractères. La vôtre fait ${title.length} caractères.` });
  } else {
    checks.push({ id: "title", label: "Balise <title>", status: "good", value: `"${title.slice(0, 60)}" (${title.length} car.)`, tip: "Parfait ! Votre titre est bien optimisé." });
  }

  // Meta description
  const desc = $('meta[name="description"]').attr("content")?.trim() ?? "";
  if (!desc) {
    checks.push({ id: "desc", label: "Meta description", status: "error", value: "Absente", tip: "Ajoutez une meta description entre 120 et 160 caractères pour améliorer le taux de clic." });
  } else if (desc.length < 80 || desc.length > 165) {
    checks.push({ id: "desc", label: "Meta description", status: "warning", value: `${desc.length} caractères`, tip: `Idéalement entre 120 et 160 caractères. La vôtre fait ${desc.length} caractères.` });
  } else {
    checks.push({ id: "desc", label: "Meta description", status: "good", value: `${desc.length} caractères`, tip: "Votre meta description est bien calibrée." });
  }

  // H1
  const h1s = $("h1");
  if (h1s.length === 0) {
    checks.push({ id: "h1", label: "Balise H1", status: "error", value: "Aucun H1 détecté", tip: "Chaque page doit avoir exactement un H1 contenant votre mot clé principal." });
  } else if (h1s.length > 1) {
    checks.push({ id: "h1", label: "Balise H1", status: "warning", value: `${h1s.length} H1 trouvés`, tip: "Vous avez plusieurs H1. Google préfère un seul H1 par page." });
  } else {
    checks.push({ id: "h1", label: "Balise H1", status: "good", value: `"${h1s.first().text().trim().slice(0, 50)}"`, tip: "Parfait, vous avez un seul H1 bien défini." });
  }

  // H2
  const h2Count = $("h2").length;
  if (h2Count === 0) {
    checks.push({ id: "h2", label: "Balises H2", status: "warning", value: "Aucun H2", tip: "Les H2 structurent votre contenu pour Google et les lecteurs. Ajoutez des sous-titres." });
  } else {
    checks.push({ id: "h2", label: "Balises H2", status: "good", value: `${h2Count} H2 trouvé(s)`, tip: "Bonne structure de contenu." });
  }

  // Images without alt
  const allImgs = $("img");
  const missingAlt = allImgs.filter((_, el) => !$(el).attr("alt")).length;
  if (allImgs.length === 0) {
    checks.push({ id: "img", label: "Images & attributs alt", status: "warning", value: "Aucune image", tip: "Les images enrichissent le contenu. Pensez à en ajouter avec des attributs alt." });
  } else if (missingAlt > 0) {
    checks.push({ id: "img", label: "Images & attributs alt", status: "warning", value: `${missingAlt}/${allImgs.length} images sans alt`, tip: `${missingAlt} images n'ont pas d'attribut alt. Google les ignore et les lecteurs d'écran non plus.` });
  } else {
    checks.push({ id: "img", label: "Images & attributs alt", status: "good", value: `${allImgs.length} images toutes documentées`, tip: "Toutes vos images ont un attribut alt. Excellent !" });
  }

  // Canonical
  const canonical = $('link[rel="canonical"]').attr("href") ?? "";
  if (!canonical) {
    checks.push({ id: "canonical", label: "URL canonique", status: "warning", value: "Absente", tip: "Ajoutez une balise canonical pour éviter le duplicate content." });
  } else {
    checks.push({ id: "canonical", label: "URL canonique", status: "good", value: canonical.slice(0, 50), tip: "Canonique correctement définie." });
  }

  // Robots meta
  const robots = $('meta[name="robots"]').attr("content") ?? "";
  if (robots.toLowerCase().includes("noindex")) {
    checks.push({ id: "robots", label: "Indexation Google", status: "error", value: "noindex détecté !", tip: "Votre page est bloquée pour Google. Supprimez noindex si vous voulez être référencé." });
  } else {
    checks.push({ id: "robots", label: "Indexation Google", status: "good", value: robots || "Indexation autorisée", tip: "Google peut indexer votre page." });
  }

  // Open Graph
  const ogTitle = $('meta[property="og:title"]').attr("content") ?? "";
  if (!ogTitle) {
    checks.push({ id: "og", label: "Open Graph (réseaux sociaux)", status: "warning", value: "Absent", tip: "Ajoutez les balises og:title, og:description et og:image pour un meilleur affichage sur les réseaux." });
  } else {
    checks.push({ id: "og", label: "Open Graph (réseaux sociaux)", status: "good", value: ogTitle.slice(0, 50), tip: "Vos balises Open Graph sont présentes." });
  }

  // Viewport
  const viewport = $('meta[name="viewport"]').attr("content") ?? "";
  if (!viewport) {
    checks.push({ id: "viewport", label: "Site mobile-friendly", status: "error", value: "Balise viewport absente", tip: "Sans viewport, votre site n'est pas adapté au mobile. Google pénalise cela." });
  } else {
    checks.push({ id: "viewport", label: "Site mobile-friendly", status: "good", value: "Viewport configuré", tip: "Votre site est optimisé pour le mobile." });
  }

  // HTTPS
  if (url.startsWith("https://")) {
    checks.push({ id: "https", label: "HTTPS / Sécurité", status: "good", value: "HTTPS actif", tip: "Google favorise les sites en HTTPS." });
  } else {
    checks.push({ id: "https", label: "HTTPS / Sécurité", status: "error", value: "HTTP non sécurisé", tip: "Passez en HTTPS. Google pénalise les sites HTTP depuis 2018." });
  }

  const good = checks.filter((c) => c.status === "good").length;
  const warning = checks.filter((c) => c.status === "warning").length;
  const error = checks.filter((c) => c.status === "error").length;
  const score = Math.round((good / checks.length) * 100);

  const report: SeoReport = {
    url,
    score,
    checks,
    summary: { good, warning, error },
  };

  return NextResponse.json(report);
}
