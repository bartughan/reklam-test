import os
import smtplib
from email.message import EmailMessage

# yer tutucular -  sunum yaparken burayı önemli tut
PLACEHOLDERS = ["name", "city", "address", "phone", "website", "email"]


def _ai_template(blurb, subject):
    # özgürden api key alınca yazılcak claude mı openai mi tbd şu an
    return None


def _fallback_template(blurb, subject):
    return {
        "subject": subject or "Merhaba [name]",
        "body": f"Merhaba [name],\n\n{blurb}\n\nİyi çalışmalar,",
    }


def generate_template(blurb, subject=None):
    return _ai_template(blurb, subject) or _fallback_template(blurb, subject)


def render_template(template, business):
    def fill(text):
        for key in PLACEHOLDERS:
            text = text.replace(f"[{key}]", getattr(business, key) or "")
        return text
    return {"subject": fill(template["subject"]), "body": fill(template["body"])}


def _connect():
    smtp = smtplib.SMTP(os.getenv("SMTP_HOST"), int(os.getenv("SMTP_PORT", "587")), timeout=30)
    smtp.starttls()
    smtp.login(os.getenv("SMTP_USER"), os.getenv("SMTP_PASS"))
    return smtp


def send_bulk(businesses, template, dry_run=False):
    from_addr = os.getenv("FROM_EMAIL", "outreach@example.com")
    smtp = None if dry_run else _connect()
    sent = []
    for b in businesses:
        if not b.email:
            continue
        r = render_template(template, b)
        msg = EmailMessage()
        msg["From"] = from_addr
        msg["To"] = b.email
        msg["Subject"] = r["subject"]
        msg.set_content(r["body"])
        if dry_run:
            print(f"[dry-run] -> {b.email} | {r['subject']}")
        else:
            smtp.send_message(msg)
            print(f"sent -> {b.email} | {b.name}")
        sent.append((b, b.email, r))
    if smtp:
        smtp.quit()
    return sent
