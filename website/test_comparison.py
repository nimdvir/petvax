"""Unit checks use the review date, so an expired chart doesn't break the build."""
from dataclasses import replace
from datetime import date, timedelta
from unittest import TestCase, main
from unittest.mock import patch
from xml.etree import ElementTree

import comparison


class Comparison(TestCase):
    def setUp(self):
        self.fees = comparison.HOUSE_CALLS + comparison.CLINICS
        self.today = date(2026, 12, 24)
        # Recreate a review independent of future monthly rechecks.
        for name in ("HOUSE_CALLS", "CLINICS"):
            updated = tuple(replace(fee, checked=self.today) for fee in getattr(comparison, name))
            self.enterContext(patch.object(comparison, name, updated))

    def test_service_prices_and_sources(self):
        chart = ElementTree.fromstring(comparison.render(75, today=self.today))
        self.assertEqual(chart.get("data-expires"), "2027-01-24")
        self.assertEqual([row.text for row in chart.findall("dl/div/dd[@class='fee']")],
                         ["$75", "$220+", "$348+"])
        self.assertIn("Vaccines cost extra", "".join(chart.itertext()))
        self.assertIn("Travel costs extra", "".join(chart.itertext()))
        self.assertIn("66% below this $220", "".join(chart.itertext()))
        self.assertIn("78% below this $348", "".join(chart.itertext()))
        text = "".join(chart.itertext())
        self.assertIn("exam for an adult pet ($300) + one vaccine from $48", text)
        self.assertIn("Puppy and kitten wellness visits start at $225 before vaccines and travel", text)
        self.assertIn("not the lowest-cost choice for every pet", text)
        for fee in self.fees:
            section = chart.find("dl") if fee.exam else chart.find(".//details")
            self.assertIn(fee.source, [a.get("href") for a in section.iter("a")])
        clinics = "".join(chart.find(".//details").itertext())
        self.assertIn("$43", clinics)
        self.assertIn("$45", clinics)

    def test_bars_share_a_scale_and_follow_business_price(self):
        for price in (75, 400):
            chart = ElementTree.fromstring(comparison.render(price, today=self.today))
            amounts = [price, 220, 348]
            widths = [span.get("style") for span in chart.findall(".//span[@aria-hidden='true']")]
            self.assertEqual(widths, [f"width:{n / max(amounts):.3%}" for n in amounts])

    def test_no_stale_unverified_or_future_prices(self):
        self.assertFalse(comparison.render(75, today=self.today + timedelta(days=31)))
        for invalid in (None, self.today + timedelta(days=1), self.today - timedelta(days=31)):
            clinic = replace(comparison.CLINICS[0], checked=invalid)
            with patch.object(comparison, "CLINICS", (clinic,)):
                self.assertFalse(comparison.render(75, today=self.today))


if __name__ == "__main__":
    main()
