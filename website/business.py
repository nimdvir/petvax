"""Owner-provided public facts. Change dates only after reviewing the corresponding facts."""
from dataclasses import dataclass
import json


@dataclass(frozen=True)
class Business:
    name: str = "PetVax NYC"
    base: str = "https://www.petvax.org"
    phone: str = "+13476440551"
    area: str = "Hell’s Kitchen and surrounding neighborhoods in Manhattan, NYC"
    person: str = "Michael Christian Andersen, LVT, VTS"
    visit: int = 75
    additional: int = 75
    includes: str = "House call, pre-vaccination assessment and one vaccine for one pet"
    services: tuple = ("At-home dog vaccinations", "At-home cat vaccinations", "Microchipping")
    eligibility: str = "Services depend on clinical eligibility and required veterinary authorization."
    documentation: str = ("Vaccination records are emailed within 24 hours of vaccination, "
                          "subject to required professional authorization.")
    chip: str = "Confirm microchipping availability, price and any visit fees before booking."
    instagram: str = "https://www.instagram.com/petvaxnyc/"
    verified: str = "2026-12-26"  # owner-confirmed name spelling, visit terms, contact and service area only
    # Require independent verification before publishing other profiles, credentials or fees.
    review_url: str = ""
    referral_enabled: bool = False
    referral_credit: int = 10

    @property
    def display_phone(self):
        return f"({self.phone[2:5]}) {self.phone[5:8]}-{self.phone[8:]}"

    @property
    def international_phone(self):
        return f"+1-{self.phone[2:5]}-{self.phone[5:8]}-{self.phone[8:]}"

    @property
    def identity(self):
        """Positive identity signals. Avoid naming unrelated brands on public pages."""
        return (f"{self.name} is an at-home dog and cat vaccination and microchipping service in "
                f"{self.area}. Its only official website is {self.base}/.")

    @property
    def pricing(self):
        return f"${self.visit} includes the house call, a pre-vaccination assessment and one vaccine for one pet. Each additional vaccine is ${self.additional}."

    @property
    def book(self):
        return self.base + "/book.html"

    def public_info(self):
        return {
            "version": 2, "name": self.name, "url": self.base + "/", "phone": self.phone,
            "verifiedOn": self.verified, "serviceArea": self.area, "services": self.services,
            "offer": {"currency": "USD", "price": self.visit, "includes": self.includes,
                      "additionalVaccinePrice": self.additional},
            "microchipping": self.chip, "eligibility": self.eligibility,
            "documentation": self.documentation, "preferredContact": "sms",
            "profiles": [self.instagram], "professionalDisplayName": self.person,
            "requestUrl": self.book,
            "requiresConfirmation": True, "emergencyCare": False,
        }

    def summary(self, pages):
        return f"""# {self.name}

{self.identity}

Practitioner: [{self.person}]({self.base}/about/) · [Official Instagram]({self.instagram})

{self.pricing} {self.chip}
{self.eligibility} {self.documentation}

Text {self.international_phone} (preferred) or [request a visit]({self.book}).
Appointments require confirmation. No emergency care.
Service, pricing and contact details checked {self.verified}.

## Public pages

""" + "".join(f"- [{title}]({self.base}{path})\n" for path, (title, _, _) in pages.items()
              if path not in ("/book.html", "/privacy/", "/about/"))


business = Business()


def schema(path, title, description, questions):
    b = business
    url = b.base + path
    org = {"@id": b.base + "/#practice"}
    person = {"@id": b.base + "/about/#person"}
    site = {"@id": b.base + "/#site"}
    page = {"@type": "WebPage", "@id": url + "#page", "url": url, "name": title,
            "description": description, "isPartOf": site, "about": org}
    offers = [
        {"@type": "Offer", "priceCurrency": "USD", "price": price, "url": b.base + "/pricing/",
         "itemOffered": {"@type": "Service", "name": name, "areaServed": b.area, "provider": org}}
        for price, name in [(b.visit, b.includes), (b.additional, "Each additional vaccine")]
    ]
    graph = [
        {**org, "@type": "Organization", "name": b.name, "url": b.base + "/",
         "disambiguatingDescription": b.identity, "telephone": b.phone, "areaServed": b.area, "sameAs": [b.instagram],
         "logo": b.base + "/assets/logo-small.jpeg", "image": b.base + "/assets/visit.jpg",
         "contactPoint": {"@type": "ContactPoint", "telephone": b.phone, "url": b.book,
                          "contactType": "Appointment requests", "description": "Text preferred. Appointments require confirmation."},
         "hasOfferCatalog": {"@type": "OfferCatalog", "name": "At-home vaccinations",
                             "itemListElement": offers}},
        {**site, "@type": "WebSite", "url": b.base + "/", "name": b.name, "publisher": org},
        page,
        {**person, "@type": "Person", "name": b.person, "url": b.base + "/about/", "affiliation": org},
    ]
    if path != "/":
        page["breadcrumb"] = {"@id": url + "#breadcrumbs"}
        graph.append({"@type": "BreadcrumbList", **page["breadcrumb"], "itemListElement": [
            {"@type": "ListItem", "position": i, "name": label, "item": item}
            for i, (label, item) in enumerate([("Home", b.base + "/"), (title, url)], 1)]})
    if path in ("/services/dog-vaccinations/", "/services/cat-vaccinations/", "/services/microchipping/"):
        page["mainEntity"] = {"@type": "Service", "name": title, "url": url,
                              "provider": org, "areaServed": b.area, "description": description}
    if path == "/about/":
        page["mainEntity"] = person
    if path == "/faq/":
        page.update({"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
            for q, a in questions]})
    return json.dumps({"@context": "https://schema.org", "@graph": graph},
                      ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
