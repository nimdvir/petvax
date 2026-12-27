"""Published fees for one adult pet. Recheck each linked source before dating it."""
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from html import escape


@dataclass(frozen=True)
class Fee:
    provider: str
    source: str
    service: str
    exam: int | None
    vaccine: int | None
    extra: str
    checked: date | None

    @property
    def minimum(self):
        """Only total the published components. Unknown fees are extra."""
        return sum(n for n in (self.exam, self.vaccine) if n is not None)


# Dates of manual review in New York. Never advance them from the build date.
HOUSE_CALLS = (
    Fee("Visiting Vet NYC", "https://www.visitingvetnyc.com/faq.html",
        "House call and exam for annual vaccinations", 220, None,
        "Vaccines cost extra.", date(2026, 12, 26)),
    Fee("Village House Call Vet", "https://www.villagehousecallvet.com/faq-s/",
        "Standard house-call exam for an adult pet", 300, 48,
        "Travel costs extra. Vaccines range from $48 to $95. Puppy and kitten wellness visits start at $225 before vaccines and travel.", date(2026, 12, 26)),
)
CLINICS = (
    Fee("Upper West Side", "https://stores.petco.com/ny/new-york/vaccinations-newyork-ny-1750.html",
        "Vetco in-clinic rabies vaccine", None, 43,
        "License fees and taxes may apply.", date(2026, 12, 26)),
    Fee("Turtle Bay", "https://stores.petco.com/ny/new-york/vaccinations-newyork-ny-3746.html",
        "Vetco in-clinic rabies vaccine", None, 45,
        "License fees and taxes may apply.", date(2026, 12, 26)),
)
REVIEW_INTERVAL = timedelta(days=31)


def render(price: int, *, today: date | None = None) -> str:
    """Omit the whole comparison if any source is unverified, future or stale."""
    today = today or datetime.now(timezone.utc).date()
    dates = {fee.checked for fee in HOUSE_CALLS + CLINICS}
    if not dates or None in dates or max(dates) > today:
        return ""
    expires = min(dates) + REVIEW_INTERVAL
    if today >= expires:
        return ""

    checked = ' to '.join(
        f'<time datetime="{d}">{d:%B %d, %Y}</time>'
        for d in sorted({min(dates), max(dates)})
    )
    scale = max(price, *(fee.minimum for fee in HOUSE_CALLS))

    def row(name, url, amount, description, suffix=""):
        return f"""<div>
          <dt><a href="{escape(url)}">{escape(name)}</a></dt>
          <dd class="fee">${amount}{suffix}</dd>
          <dd class="fee-detail"><span aria-hidden="true" style="width:{amount / scale:.3%}"></span>{escape(description)}</dd>
        </div>"""

    rows = row("PetVax NYC", "/pricing/", price,
               "House call, pre-vaccination assessment and one vaccine for one pet.")
    for fee in HOUSE_CALLS:
        vaccine = f' + one vaccine from ${fee.vaccine}' if fee.vaccine is not None else ''
        details = f'{fee.service} (${fee.exam}){vaccine}. {fee.extra}'
        if fee.minimum > price:
            difference = (fee.minimum - price) / fee.minimum
            component = "exam and minimum vaccine total" if fee.vaccine else "house call and exam fee"
            details += f" The ${price} PetVax visit is about {difference:.0%} below this ${fee.minimum} {component}."
        rows += row(fee.provider, fee.source, fee.minimum, details, "+")
    locations = ' and '.join(
        f'<a href="{escape(fee.source)}">${fee.vaccine} ({escape(fee.provider)})</a>'
        for fee in CLINICS
    )

    return f"""<section id="comparison" data-expires="{expires}" aria-labelledby="comparison-heading">
      <div class="comparison-intro">
        <h2 id="comparison-heading">How PetVax Compares to Manhattan House-Call Veterinary Services</h2>
        <p>Compare charges for one adult pet. A plus sign (+) means additional fees apply. Follow each provider’s link for details.</p>
        <p class="fine">Prices checked {checked}.</p>
      </div>
      <dl class="fee-chart">{rows}</dl>
      <div class="comparison-notes">
        <p class="fine">These services are not equivalent. The two veterinary practices charge for a veterinarian’s exam and also offer testing and treatment. A PetVax visit is limited to a pre-vaccination assessment and vaccination. It does not replace a comprehensive exam, and PetVax is not the lowest-cost choice for every pet. Vaccine selection, travel and other services may affect total costs. Verify current pricing directly with each provider.</p>
        <details><summary>Can a clinic visit cost less?</summary>
          <p>Yes. If you can travel, Vetco lists in-clinic rabies vaccines for {locations}. These prices cover the vaccine alone. {escape(CLINICS[0].extra)}</p>
        </details>
      </div>
    </section>"""
