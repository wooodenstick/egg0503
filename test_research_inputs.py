import unittest
from datetime import datetime, timezone
from research_inputs import income, news_summary


class ProviderChecks(unittest.TestCase):
    def test_quarterly_scope(self):
        raw = dict(
            type="consolidated",
            time_period="yearly",
            units_in="crore",
            income_statement=[],
        )
        with self.assertRaisesRegex(ValueError, "scope"):
            income(raw)

    def test_duplicate_news_links(self):
        entry = dict(article_link="https://example.org/news", published_time=10000)
        body = dict(status="success", data={"TEST": [entry, entry]})
        packet = news_summary(body, "TEST", datetime.now(timezone.utc))
        self.assertEqual(packet["count"], 1)
        self.assertTrue(packet["more"])

    def test_future_news(self):
        body = dict(
            status="success",
            data={
                "TEST": [
                    dict(article_link="https://example.org", published_time=240000)
                ]
            },
        )
        with self.assertRaises(ValueError):
            news_summary(body, "TEST", datetime.fromtimestamp(1, timezone.utc))

    def test_mismatched_key(self):
        with self.assertRaises(ValueError):
            news_summary(
                dict(status="success", data={"OTHER": []}),
                "TEST",
                datetime.now(timezone.utc),
            )
