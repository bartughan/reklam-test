import re

from sqlalchemy import select

from models import Business, _now

PLACES_URL = "https://places.googleapis.com/v1/places:searchText"
FIELD_MASK = ("places.id,places.displayName,places.formattedAddress,"
              "places.nationalPhoneNumber,places.internationalPhoneNumber,"
              "places.websiteUri,nextPageToken")

#regex'i gmail outlook yapınca biri çıkıp custom domain eposta koyuyo zortluyo yapcak bisi yok
EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
JUNK = ("@2x", ".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp",
        "example.com", "domain.com", "sentry", "wixpress")
CONTACT_PATHS = ("", "contact", "iletisim", "contact-us", "iletisim.html")


def search_businesses(query, city, api_key, session, limit=20):
    results, page_token = [], None
    while len(results) < limit:
        body = {
            "textQuery": f"{query} in {city}",
            "languageCode": "tr",
            "regionCode": "TR",
            "pageSize": min(20, limit - len(results)),
        }
        if page_token:
            body["pageToken"] = page_token
        resp = session.post(
            PLACES_URL,
            json=body,
            headers={"X-Goog-Api-Key": api_key, "X-Goog-FieldMask": FIELD_MASK},
            timeout=30,
        )
        resp.raise_for_status()
        data = resp.json()
        for p in data.get("places", []):
            results.append({
                "place_id": p["id"],
                "name": p["displayName"]["text"],
                "address": p.get("formattedAddress"),
                "phone": p.get("nationalPhoneNumber") or p.get("internationalPhoneNumber"),
                "website": p.get("websiteUri"),
            })
        page_token = data.get("nextPageToken")
        if not page_token:
            break
    return results


def _pick(text):
    for m in EMAIL_RE.findall(text):
        if not any(j in m.lower() for j in JUNK):
            return m
    return None


def find_email(website, session):
    if not website:
        return None
    base = website.rstrip("/")
    #selenium da iş yapar ama daha zor api işini çözdükten sonra bak
    for path in CONTACT_PATHS:
        url = base if not path else f"{base}/{path}"
        try:
            resp = session.get(url, timeout=10, headers={"User-Agent": "Mozilla/5.0"})
            resp.raise_for_status()
        except Exception:
            continue
        email = _pick(resp.text)
        if email:
            return email
    return None


def search_and_store(session, query, city, api_key, http, limit=20, scrape_email=True):
    found = search_businesses(query, city, api_key, http, limit=limit)
    new_rows = []
    for b in found:
        existing = session.scalar(select(Business).where(Business.place_id == b["place_id"]))
        if existing:
            existing.name = b["name"] or existing.name
            existing.address = b["address"] or existing.address
            existing.phone = b["phone"] or existing.phone
            existing.website = b["website"] or existing.website
            if not existing.email and scrape_email:
                existing.email = find_email(existing.website, http)
            existing.updated_at = _now()
            continue
        email = find_email(b["website"], http) if scrape_email else None
        row = Business(city=city, query=query, email=email, **b)
        session.add(row)
        new_rows.append(row)
    session.commit()
    return new_rows
