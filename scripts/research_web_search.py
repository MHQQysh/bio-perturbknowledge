"""Search OpenAlex and resolve publication locations, saving provenance locally."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
import re
import xml.etree.ElementTree as ET


REVIEW_RE = re.compile(r"\b(review|perspective|commentary|editorial|primer|erratum|correction|corrigendum|retraction|book chapter|mini-review)\b", re.I)
CRISPRI_RE = re.compile(r"\b(crispri|crispr interference|dcas9|krab|zim3|transcriptional repression|gene repression|multiplexed repression)\b", re.I)
SC_RE = re.compile(r"\b(single[- ]cell|scrna[- ]?seq|perturb[- ]?seq|crop[- ]?seq|eccite[- ]?seq|direct[- ]capture|transcriptom(?:e|ic) profiling|10x genomics)\b", re.I)
DATA_RE = re.compile(r"\b(gse\d+|gsm\d+|geo|figshare|zenodo|h5ad|github|publicly available|accession|sc-rna-seq|single-cell rna)\b", re.I)


def screen_candidate(item, work_type=None):
    title = (item.get("title") or "").strip()
    abstract = (item.get("abstract") or "").strip()
    hay = f"{title}\n{abstract}"
    signals = []
    wtype = (work_type or "").lower()
    is_review = bool(REVIEW_RE.search(title)) or wtype in {"review", "editorial", "letter", "erratum", "paratext"}
    has_crispri = bool(CRISPRI_RE.search(hay))
    has_sc = bool(SC_RE.search(hay))
    has_oa = any(loc.get("is_oa") or loc.get("pdf_url") for loc in (item.get("locations") or []))
    has_data_clue = bool(DATA_RE.search(hay))

    if has_crispri:
        signals.append("命中 CRISPRi / dCas9")
    if has_sc:
        signals.append("命中单细胞 / Perturb-seq")
    if has_oa:
        signals.append("有开放获取/PDF线索")
    if has_data_clue:
        signals.append("提及表达谱/数据线索")

    if is_review:
        signals.insert(0, "综述/非原始实验")
        return {
            "decision": "exclude",
            "label": "自动排除",
            "score": 15,
            "signals": signals,
            "reason": "标题或文献类型显示为综述/评论/勘误，非原始单细胞 CRISPRi 实验研究。",
        }
    if has_crispri and has_sc:
        score = 86 + (8 if has_oa else 0) + (6 if has_data_clue else 0)
        return {
            "decision": "include",
            "label": "建议入选",
            "score": min(100, score),
            "signals": signals,
            "reason": "同时命中 CRISPRi 抑制机制与单细胞转录组/Perturb-seq 实验特征，可进入全文与 GEO 数据核验。",
        }
    if has_crispri or has_sc:
        score = 52 + (10 if has_oa else 0) + (8 if abstract else 0)
        missing = "单细胞转录组测序" if has_crispri else "CRISPRi/dCas9 干扰"
        return {
            "decision": "review",
            "label": "待复核",
            "score": min(79, score),
            "signals": signals or ["部分主题命中"],
            "reason": f"标题/摘要仅明确提及部分条件，缺少明确的「{missing}」描述，需进一步读正文与补充材料确认。",
        }
    return {
        "decision": "exclude",
        "label": "自动排除",
        "score": 25,
        "signals": signals or ["未命中核心实验特征"],
        "reason": "标题与摘要中均未检测到单细胞 CRISPRi 或 Perturb-seq 原始实验证据。",
    }


def reconstruct_abstract(inverted_index):
    if not isinstance(inverted_index, dict) or not inverted_index:
        return None
    positions = []
    for word, idxs in inverted_index.items():
        if isinstance(idxs, list):
            for pos in idxs:
                positions.append((pos, word))
    if not positions:
        return None
    positions.sort(key=lambda item: item[0])
    return " ".join(word for _, word in positions)


def extract_authors(work):
    authorships = work.get("authorships") or []
    names = []
    for item in authorships[:4]:
        author = item.get("author") or {}
        name = author.get("display_name")
        if name:
            names.append(name)
    if len(authorships) > 4:
        names.append("et al.")
    return names


def fetch(url):
    request = Request(url, headers={"User-Agent": "CRISPRi-course-project/1.0"})
    with urlopen(request, timeout=40) as response:
        return json.load(response)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    search = parser.add_mutually_exclusive_group(required=True)
    search.add_argument("--query", help="Search paper title, topic, authors, or DOI")
    search.add_argument("--doi", help="Resolve one work by DOI")
    parser.add_argument("--limit", type=int, default=10)
    parser.add_argument("--output", type=Path, help="JSON file; default is a timestamped local search")
    args = parser.parse_args()
    if not 1 <= args.limit <= 50:
        parser.error("--limit must be 1–50")
    provider = "OpenAlex public API"
    if args.doi:
        doi = args.doi.removeprefix("https://doi.org/")
        if not doi.startswith("10.") or any(c.isspace() for c in doi):
            parser.error("Expected a DOI such as 10.1101/gr.262295.120")
        url = "https://api.openalex.org/works/https://doi.org/" + doi
        works = [fetch(url)]
    else:
        url = "https://api.openalex.org/works?" + urlencode({"search": args.query, "per-page": args.limit})
        try:
            works = fetch(url).get("results", [])
        except (HTTPError, URLError, TimeoutError, OSError):
            provider = "NCBI PubMed E-utilities fallback"
            base = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
            url = base + "esearch.fcgi?" + urlencode({"db": "pubmed", "term": args.query, "retmax": args.limit, "retmode": "json"})
            ids = fetch(url)["esearchresult"]["idlist"]
            works = []
            if ids:
                request = Request(base + "efetch.fcgi?" + urlencode({"db": "pubmed", "id": ",".join(ids), "retmode": "xml"}),
                                  headers={"User-Agent": "CRISPRi-course-project/1.0"})
                with urlopen(request, timeout=40) as response:
                    root = ET.fromstring(response.read())
                for article in root.findall("PubmedArticle"):
                    pmid = article.findtext(".//PMID")
                    title = article.find(".//ArticleTitle")
                    doi_node = article.find(".//ArticleId[@IdType='doi']")
                    abstract_parts = ["".join(n.itertext()).strip() for n in article.findall(".//Abstract/AbstractText")]
                    abstract_text = " ".join(p for p in abstract_parts if p) or None
                    authors = []
                    for au in article.findall(".//AuthorList/Author")[:4]:
                        last = au.findtext("LastName") or ""
                        fore = au.findtext("ForeName") or au.findtext("Initials") or ""
                        full = f"{fore} {last}".strip()
                        if full:
                            authors.append(full)
                    venue = article.findtext(".//Journal/Title")
                    works.append({"title": "".join(title.itertext()) if title is not None else None,
                                  "doi": "https://doi.org/" + doi_node.text if doi_node is not None and doi_node.text else None,
                                  "id": "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/",
                                  "publication_year": article.findtext(".//PubDate/Year"),
                                  "abstract": abstract_text,
                                  "authors": authors,
                                  "venue": venue,
                                  "locations": [{"source": {"display_name": "PubMed"},
                                                 "landing_page_url": "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/"}]})
    results = []
    for work in works:
        locations = []
        for location in work.get("locations") or []:
            source = location.get("source") or {}
            locations.append({"source_name": source.get("display_name"),
                              "landing_page_url": location.get("landing_page_url"),
                              "pdf_url": location.get("pdf_url"),
                              "is_oa": location.get("is_oa"),
                              "version": location.get("version")})
        primary = work.get("primary_location") or {}
        primary_source = primary.get("source") or {}
        abstract = work.get("abstract") or reconstruct_abstract(work.get("abstract_inverted_index"))
        authors = work.get("authors") if isinstance(work.get("authors"), list) else extract_authors(work)
        venue = work.get("venue") or primary_source.get("display_name")
        entry = {"title": work.get("title"), "doi": work.get("doi"), "id": work.get("id"),
                 "publication_year": work.get("publication_year"),
                 "authors": authors,
                 "venue": venue,
                 "cited_by_count": work.get("cited_by_count"),
                 "abstract": abstract,
                 "locations": locations}
        entry["screening"] = screen_candidate(entry, work_type=work.get("type"))
        results.append(entry)
    summary = {
        "total": len(results),
        "include": sum(1 for r in results if r["screening"]["decision"] == "include"),
        "review": sum(1 for r in results if r["screening"]["decision"] == "review"),
        "exclude": sum(1 for r in results if r["screening"]["decision"] == "exclude"),
    }
    output = args.output
    if output is None:
        output = Path(__file__).resolve().parents[1] / "downloads/web-search" / (datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ") + ".json")
    output = output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists():
        parser.error("Output already exists; specify a new file")
    payload = {"searched_at": datetime.now(timezone.utc).isoformat(), "provider": provider,
               "query": args.query or args.doi,
               "request_url": url, "summary": summary, "results": results,
               "scope": "Bibliographic search, automated initial screening, and source locations; final inclusion requires full-text and public dataset verification."}
    output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(output), "results": len(results)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
