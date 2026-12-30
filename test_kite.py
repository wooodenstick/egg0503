import unittest
from urllib.parse import parse_qs, urlparse
from unittest.mock import patch
from fastapi.testclient import TestClient
import app
import kite_personal as k


class KiteTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(
            app.app, base_url="http://" + app.HOST, follow_redirects=False
        )
        self.headers = {"origin": "http://" + app.HOST, "x-lab-token": app.TOKEN}
        self.addCleanup(k.session.clear)
        self.addCleanup(self.client.close)

    def post(self, path, **data):
        return self.client.post("/api/kite/" + path, headers=self.headers, json=data)

    def begin(self):
        address = self.post("start", key="fixture", secret="sample").json()["url"]
        self.assertEqual(urlparse(address).hostname, "kite.zerodha.com")
        self.assertNotIn("sample", address)
        return parse_qs(parse_qs(urlparse(address).query)["redirect_params"][0])[
            "state"
        ][0]

    def callback(self, state):
        return self.client.get(
            k.CALLBACK,
            params=dict(state=state, status="success", request_token="one"),
            headers={"sec-fetch-site": "cross-site"},
        )

    @patch.object(k, "request")
    def test_private_view(self, call):
        row = dict(
            quantity=4,
            tradingsymbol="TEST",
            exchange="NSE",
            product="CNC",
            t1_quantity=1,
            average_price=125,
            private_field="excluded",
        )
        call.side_effect = [
            dict(api_key="fixture", access_token="temporary"),
            [row],
            dict(net=[dict(row, quantity=0), dict(row, quantity=-2)]),
        ]
        state = self.begin()
        self.assertEqual(self.callback("wrong").headers["location"], "/#kite-error")
        call.assert_not_called()
        self.assertEqual(self.callback(state).headers["location"], "/#kite")
        self.assertEqual(
            [x.args[0] for x in call.call_args_list],
            ["/session/token", "/portfolio/holdings", "/portfolio/positions"],
        )
        result = self.post("view").json()
        self.assertEqual(result["holdings"][0]["pending"], 1)
        self.assertEqual(len(result["positions"]), 1)
        for x in ("temporary", "excluded", "sample"):
            self.assertNotIn(x, str(k.session))
        self.assertEqual(self.callback(state).headers["location"], "/#kite-error")
        self.post("clear")
        self.assertIsNone(self.post("view").json())

    def test_denied(self):
        self.assertEqual(self.client.post("/api/kite/start").status_code, 403)
        self.assertEqual(self.post("start", secret="abc").status_code, 400)
        for path in ("/orders", "/quote", "/instruments/historical"):
            with self.assertRaises(ValueError):
                k.request(path, "key", token="fixture")
        self.assertEqual(
            self.client.post("/api/evidence", headers=self.headers).status_code, 404
        )

    @patch.object(k, "request", side_effect=ValueError("private"))
    def test_failed(self, call):
        res = self.callback(self.begin())
        self.assertEqual(res.headers["location"], "/#kite-error")
        self.assertFalse(k.session)
